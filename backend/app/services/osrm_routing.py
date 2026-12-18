import time
import logging
import math
from typing import Any

import httpx

logger = logging.getLogger(__name__)

OSRM_BASE_URL = "https://router.project-osrm.org"
OSRM_PROFILE = "driving"
OSRM_TIMEOUT = 30.0

# Three alternatives plus the primary route = up to four routes.
OSRM_ALTERNATIVES = 3


class OSRMRoutingError(Exception):
    """Raised when OSRM routing fails."""


def validate_geometry(geometry: Any) -> bool:
    if not isinstance(geometry, dict):
        return False

    if geometry.get("type") != "LineString":
        return False

    coordinates = geometry.get("coordinates")

    if not isinstance(coordinates, list) or len(coordinates) < 2:
        return False

    for point in coordinates:
        if not isinstance(point, (list, tuple)) or len(point) < 2:
            return False

        lon, lat = point[0], point[1]

        if (
            not isinstance(lon, (int, float))
            or isinstance(lon, bool)
            or not isinstance(lat, (int, float))
            or isinstance(lat, bool)
            or not math.isfinite(lon)
            or not math.isfinite(lat)
            or not -180 <= lon <= 180
            or not -90 <= lat <= 90
        ):
            return False

    return True


async def get_routes(
    start_lat: float,
    start_lon: float,
    end_lat: float,
    end_lon: float,
) -> list[dict]:

    coordinates = (
        f"{start_lon},{start_lat};"
        f"{end_lon},{end_lat}"
    )

    url = (
        f"{OSRM_BASE_URL}/route/v1/"
        f"{OSRM_PROFILE}/{coordinates}"
    )

    params = {
        "alternatives": OSRM_ALTERNATIVES,
        "steps": "true",
        "geometries": "geojson",
        "overview": "full",
    }

    headers = {
        "Accept": "application/json",
        "User-Agent": "Sankat-Mitra/1.0",
    }

    try:
        async with httpx.AsyncClient(
            timeout=OSRM_TIMEOUT,
            follow_redirects=True,
        ) as client:
            response = await client.get(
                url,
                params=params,
                headers=headers,
            )
            response.raise_for_status()

    except httpx.TimeoutException as exc:
        raise OSRMRoutingError(
            "OSRM routing service timed out."
        ) from exc

    except httpx.HTTPStatusError as exc:
        raise OSRMRoutingError(
            f"OSRM returned HTTP {exc.response.status_code}."
        ) from exc

    except httpx.RequestError as exc:
        raise OSRMRoutingError(
            "Unable to connect to OSRM."
        ) from exc

    try:
        data = response.json()

        print("\n========== OSRM ROUTE DIAGNOSTIC ==========")
        print("OSRM code:", data.get("code"))
        print("Requested alternatives:", OSRM_ALTERNATIVES)
        print("Routes returned:", len(data.get("routes", [])))

        for i, route in enumerate(data.get("routes", [])):
            print(
                f"Route {i + 1}: "
                f"Distance={route.get('distance', 0) / 1000:.2f} km | "
                f"Duration={route.get('duration', 0) / 60:.1f} min"
            )

        print("===========================================\n")
    except ValueError as exc:
        raise OSRMRoutingError(
            "OSRM returned invalid JSON."
        ) from exc

    if not isinstance(data, dict) or data.get("code") != "Ok":
        code = data.get("code", "Unknown") if isinstance(data, dict) else "Unknown"
        message = data.get("message", "No route found.") if isinstance(data, dict) else "Unexpected response."
        raise OSRMRoutingError(
            f"OSRM routing failed ({code}): {message}"
        )

    raw_routes = data.get("routes")

    if not isinstance(raw_routes, list) or not raw_routes:
        raise OSRMRoutingError("No road routes found.")

    routes = []

    for item in raw_routes[:4]:
        if not isinstance(item, dict):
            continue

        geometry = item.get("geometry")
        distance = item.get("distance")
        duration = item.get("duration")

        if not validate_geometry(geometry):
            continue

        if (
            not isinstance(distance, (int, float))
            or isinstance(distance, bool)
            or not math.isfinite(distance)
            or distance <= 0
        ):
            continue

        if (
            not isinstance(duration, (int, float))
            or isinstance(duration, bool)
            or not math.isfinite(duration)
            or duration <= 0
        ):
            continue

        route_index = len(routes)

        routes.append({
            "type": "Feature",
            "properties": {
                "route_index": route_index,
                "distance_m": round(distance, 2),
                "duration_s": round(duration, 2),
                "distance_km": round(distance / 1000, 2),
                "duration_min": round(duration / 60, 1),
                "source": "OpenStreetMap / OSRM",
            },
            "geometry": geometry,
        })

    if not routes:
        raise OSRMRoutingError(
            "OSRM returned no valid route geometries."
        )

    logger.info("OSRM returned %s valid routes", len(routes))

    return routes
