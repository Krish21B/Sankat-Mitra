
import logging

from backend.app.services.graphhopper_routing import (
    GraphHopperRoutingError,
    get_graphhopper_routes,
)

from backend.app.services.osrm_routing import (
    OSRMRoutingError,
    get_routes as get_osrm_routes,
)

logger = logging.getLogger(__name__)


async def get_alternative_routes(
    start_lat: float,
    start_lon: float,
    end_lat: float,
    end_lon: float,
) -> tuple[list[dict], str]:

    try:
        routes = await get_graphhopper_routes(
            start_lat=start_lat,
            start_lon=start_lon,
            end_lat=end_lat,
            end_lon=end_lon,
        )

        if routes:
            return routes, "GraphHopper"

    except GraphHopperRoutingError as exc:
        logger.warning(
            "GraphHopper failed; trying OSRM fallback: %s",
            exc,
        )

    try:
        routes = await get_osrm_routes(
            start_lat=start_lat,
            start_lon=start_lon,
            end_lat=end_lat,
            end_lon=end_lon,
        )

        if routes:
            return routes, "OSRM"

    except OSRMRoutingError as exc:
        logger.exception("OSRM fallback failed")
        raise RuntimeError(
            f"GraphHopper and OSRM both failed. OSRM error: {exc}"
        ) from exc

    raise RuntimeError("Neither provider returned a valid route.")
