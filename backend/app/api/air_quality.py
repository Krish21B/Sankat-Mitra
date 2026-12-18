import asyncio
import math
import time

import httpx
from fastapi import APIRouter, HTTPException, Query

router = APIRouter(
    prefix="/api/air-quality",
    tags=["Air Quality"],
)

AIR_QUALITY_URL = (
    "https://air-quality-api.open-meteo.com/v1/air-quality"
)

CACHE_TTL_SECONDS = 30 * 60
MAX_GRID_CELLS = 100
BATCH_SIZE = 20

# Cache format: {coordinate_key: (cached_at, cell_data)}
_grid_cache = {}
_cache_lock = asyncio.Lock()


def _cache_key(latitude: float, longitude: float) -> str:
    return f"{latitude:.4f},{longitude:.4f}"


def _aqi_category(aqi):
    if aqi is None:
        return "Unavailable"
    if aqi <= 20:
        return "Good"
    if aqi <= 40:
        return "Fair"
    if aqi <= 60:
        return "Moderate"
    if aqi <= 80:
        return "Poor"
    if aqi <= 100:
        return "Very poor"
    return "Extremely poor"


def _grid_spacing(zoom: int) -> float:
    # Coarser cells at country level, finer cells when zoomed in.
    if zoom <= 5:
        return 1.5
    if zoom <= 7:
        return 0.8
    if zoom <= 9:
        return 0.4
    if zoom <= 11:
        return 0.2
    return 0.1


def _make_grid(west, south, east, north, spacing):
    cells = []

    # Keep grid alignment consistent so nearby requests can
    # reuse cached coordinate results.
    start_lon = math.floor(west / spacing) * spacing
    start_lat = math.floor(south / spacing) * spacing

    latitude = start_lat

    while latitude < north:
        longitude = start_lon

        while longitude < east:
            # Clip each cell to the actual viewport and valid
            # latitude/longitude limits.
            cell_west = max(longitude, west, -180.0)
            cell_south = max(latitude, south, -90.0)
            cell_east = min(longitude + spacing, east, 180.0)
            cell_north = min(latitude + spacing, north, 90.0)

            if cell_east > cell_west and cell_north > cell_south:
                center_lat = (cell_south + cell_north) / 2
                center_lon = (cell_west + cell_east) / 2

                cells.append({
                    "latitude": center_lat,
                    "longitude": center_lon,
                    "west": cell_west,
                    "south": cell_south,
                    "east": cell_east,
                    "north": cell_north,
                })

            longitude += spacing

        latitude += spacing

    return cells


async def _fetch_missing_cells(cells):
    now = time.monotonic()
    missing = []

    async with _cache_lock:
        for cell in cells:
            key = _cache_key(
                cell["latitude"],
                cell["longitude"],
            )
            cached = _grid_cache.get(key)

            if cached and now - cached[0] < CACHE_TTL_SECONDS:
                continue

            missing.append(cell)

    if not missing:
        return

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            for offset in range(0, len(missing), BATCH_SIZE):
                batch = missing[offset:offset + BATCH_SIZE]

                params = {
                    "latitude": ",".join(
                        str(cell["latitude"]) for cell in batch
                    ),
                    "longitude": ",".join(
                        str(cell["longitude"]) for cell in batch
                    ),
                    "current": "european_aqi,pm2_5,pm10",
                    "timezone": "GMT",
                    "domains": "cams_global",
                }


                response = await client.get(
                    AIR_QUALITY_URL,
                    params=params,
                )
                response.raise_for_status()
                payload = response.json()

                # Open-Meteo returns a list for multiple locations.
                results = (
                    payload
                    if isinstance(payload, list)
                    else [payload]
                )

                if len(results) != len(batch):
                    raise ValueError(
                        "Unexpected number of locations returned."
                    )

                fetched_at = time.monotonic()

                async with _cache_lock:
                    for cell, result in zip(batch, results):
                        current = result.get("current") or {}
                        aqi = current.get("european_aqi")

                        data = {
                            "latitude": cell["latitude"],
                            "longitude": cell["longitude"],
                            "west": cell["west"],
                            "south": cell["south"],
                            "east": cell["east"],
                            "north": cell["north"],
                            "european_aqi": aqi,
                            "category": _aqi_category(aqi),
                            "pm2_5": current.get("pm2_5"),
                            "pm10": current.get("pm10"),
                            "time": current.get("time"),
                        }

                        key = _cache_key(
                            cell["latitude"],
                            cell["longitude"],
                        )
                        _grid_cache[key] = (fetched_at, data)

    except httpx.HTTPStatusError as exc:
        print(
            "Open-Meteo air-quality API error:",
            exc.response.status_code,
            exc.response.text,
        )
        raise HTTPException(
            status_code=502,
            detail="Open-Meteo rejected the air-quality grid request.",
        ) from exc

    except (httpx.HTTPError, ValueError) as exc:
        print(
            "Air-quality grid request failed:",
            repr(exc),
        )
        raise HTTPException(
            status_code=502,
            detail="Unable to retrieve air-quality grid data.",
        ) from exc



@router.get("/current")
async def get_air_quality(
    latitude: float = Query(..., ge=-90, le=90),
    longitude: float = Query(..., ge=-180, le=180),
):
    params = {
        "latitude": latitude,
        "longitude": longitude,
        "current": (
            "european_aqi,"
            "pm2_5,"
            "pm10,"
            "nitrogen_dioxide,"
            "ozone"
        ),
        "timezone": "auto",
        "domains": "auto",
    }

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.get(
                AIR_QUALITY_URL,
                params=params,
            )
            response.raise_for_status()
            return response.json()

    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=502,
            detail="Unable to retrieve air quality data.",
        ) from exc


@router.get("/grid")
async def get_air_quality_grid(
    west: float = Query(..., ge=-180, le=180),
    south: float = Query(..., ge=-90, le=90),
    east: float = Query(..., ge=-180, le=180),
    north: float = Query(..., ge=-90, le=90),
    zoom: int = Query(5, ge=1, le=21),
):
    if east <= west or north <= south:
        raise HTTPException(
            status_code=400,
            detail="Invalid map bounds.",
        )

    # Restrict the latitude range to valid geographic coordinates.
    south = max(south, -90.0)
    north = min(north, 90.0)

    spacing = _grid_spacing(zoom)
    cells = _make_grid(west, south, east, north, spacing)

    # Increase spacing if a large viewport would create too many cells.
    while len(cells) > MAX_GRID_CELLS:
        spacing *= 1.5
        cells = _make_grid(west, south, east, north, spacing)

    await _fetch_missing_cells(cells)

    now = time.monotonic()
    results = []

    async with _cache_lock:
        for cell in cells:
            key = _cache_key(
                cell["latitude"],
                cell["longitude"],
            )
            cached = _grid_cache.get(key)

            if not cached:
                continue

            cached_at, data = cached

            if now - cached_at < CACHE_TTL_SECONDS:
                results.append(data)

        # Remove expired entries to prevent unlimited cache growth.
        expired_keys = [
            key
            for key, (cached_at, _) in _grid_cache.items()
            if now - cached_at >= CACHE_TTL_SECONDS
        ]

        for key in expired_keys:
            del _grid_cache[key]

    return {
        "cells": results,
        "count": len(results),
        "spacing_degrees": round(spacing, 4),
        "cached_for_seconds": CACHE_TTL_SECONDS,
        "source": "Open-Meteo CAMS Global",
        "index": "European AQI",
    }
