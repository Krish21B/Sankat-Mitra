
import logging
import math
import os
from typing import Any
import time
import httpx
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

GRAPHHOPPER_API_KEY = os.getenv("GRAPHHOPPER_API_KEY")
GRAPHHOPPER_BASE_URL = os.getenv(
    "GRAPHHOPPER_BASE_URL",
    "https://graphhopper.com/api/1/route",
)
GRAPHHOPPER_TIMEOUT = float(
    os.getenv("GRAPHHOPPER_TIMEOUT", "45")
)

# Maximum includes the primary route.
GRAPHHOPPER_MAX_PATHS = 4

# Alternatives should remain reasonably close to the best route.
GRAPHHOPPER_MAX_WEIGHT_FACTOR = 1.4
GRAPHHOPPER_MAX_SHARE_FACTOR = 0.6


class GraphHopperRoutingError(Exception):
    """Raised when GraphHopper routing fails."""


def _valid_geometry(geometry: Any) -> bool:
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
            isinstance(lon, bool)
            or isinstance(lat, bool)
            or not isinstance(lon, (int, float))
            or not isinstance(lat, (int, float))
            or not math.isfinite(lon)
            or not math.isfinite(lat)
            or not -180 <= lon <= 180
            or not -90 <= lat <= 90
        ):
            return False

    return True


async def get_graphhopper_routes(
    start_lat: float,
    start_lon: float,
    end_lat: float,
    end_lon: float,
) -> list[dict]:

    if not GRAPHHOPPER_API_KEY:
        raise GraphHopperRoutingError(
            "GRAPHHOPPER_API_KEY is not configured."
        )

    params = {
        "key": GRAPHHOPPER_API_KEY,
    }

    payload = {
        "profile": "car",
        "points": [
            [start_lon, start_lat],
            [end_lon, end_lat],
        ],
        "points_encoded": False,
        "instructions": False,
        "calc_points": True,
        "algorithm": "alternative_route",
        "alternative_route.max_paths": GRAPHHOPPER_MAX_PATHS,
        "alternative_route.max_weight_factor": (
            GRAPHHOPPER_MAX_WEIGHT_FACTOR
        ),
        "alternative_route.max_share_factor": (
            GRAPHHOPPER_MAX_SHARE_FACTOR
        ),
    }
    request_started = time.perf_counter()
    try:
        async with httpx.AsyncClient(
            timeout=GRAPHHOPPER_TIMEOUT,
            follow_redirects=True,
        ) as client:
            response = await client.post(
                GRAPHHOPPER_BASE_URL,
                params=params,
                json=payload,
                headers={"Accept": "application/json"},
            )
            response.raise_for_status()
            logger.info(
                "GraphHopper API response received in %.2f seconds",
                time.perf_counter() - request_started,
            )
    except httpx.TimeoutException as exc:
        raise GraphHopperRoutingError(
            "GraphHopper request timed out."
        ) from exc

    except httpx.HTTPStatusError as exc:
        try:
            detail = exc.response.json()
        except ValueError:
            detail = exc.response.text[:500]

        raise GraphHopperRoutingError(
            f"GraphHopper HTTP {exc.response.status_code}: {detail}"
        ) from exc

    except httpx.RequestError as exc:
        raise GraphHopperRoutingError(
            "Unable to connect to GraphHopper."
        ) from exc

    try:
        data = response.json()
    except ValueError as exc:
        raise GraphHopperRoutingError(
            "GraphHopper returned invalid JSON."
        ) from exc

    if not isinstance(data, dict):
        raise GraphHopperRoutingError(
            "GraphHopper returned an unexpected response."
        )

    raw_paths = data.get("paths")

    if not isinstance(raw_paths, list) or not raw_paths:
        message = data.get("message", "No routes were returned.")
        raise GraphHopperRoutingError(str(message))

    routes = []

    for item in raw_paths[:GRAPHHOPPER_MAX_PATHS]:
        if not isinstance(item, dict):
            continue

        geometry = item.get("points")
        distance = item.get("distance")
        duration_ms = item.get("time")

        if not _valid_geometry(geometry):
            logger.warning("Skipping invalid GraphHopper geometry")
            continue

        if (
            isinstance(distance, bool)
            or not isinstance(distance, (int, float))
            or not math.isfinite(distance)
            or distance <= 0
        ):
            continue

        if (
            isinstance(duration_ms, bool)
            or not isinstance(duration_ms, (int, float))
            or not math.isfinite(duration_ms)
            or duration_ms <= 0
        ):
            continue

        routes.append({
            "type": "Feature",
            "properties": {
                "route_index": len(routes),
                "distance_m": round(distance, 2),
                "duration_s": round(duration_ms / 1000, 2),
                "distance_km": round(distance / 1000, 2),
                "duration_min": round(duration_ms / 60000, 1),
                "source": "GraphHopper / OpenStreetMap",
            },
            "geometry": geometry,
        })

    if not routes:
        raise GraphHopperRoutingError(
            "GraphHopper returned no valid route geometries."
        )

    logger.info(
        "GraphHopper returned %s valid route(s)",
        len(routes),
    )

    return routes
