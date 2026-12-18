
import logging
from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, Field, field_validator

from backend.app.services.multi_routing import (
    get_alternative_routes,
)

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/routing",
    tags=["Routing"],
)


class Coordinate(BaseModel):
    model_config = ConfigDict(allow_inf_nan=False)

    lat: float = Field(..., description="Latitude")
    lon: float = Field(..., description="Longitude")

    @field_validator("lat")
    @classmethod
    def validate_latitude(cls, value: float) -> float:
        if not -90 <= value <= 90:
            raise ValueError(
                "Latitude must be between -90 and 90."
            )

        if value in (-90, 90):
            raise ValueError(
                "Latitude cannot be exactly -90 or 90 for routing."
            )

        return value

    @field_validator("lon")
    @classmethod
    def validate_longitude(cls, value: float) -> float:
        if not -180 <= value <= 180:
            raise ValueError(
                "Longitude must be between -180 and 180."
            )

        if value in (-180, 180):
            raise ValueError(
                "Longitude cannot be exactly -180 or 180 for routing."
            )

        return value


class RouteRequest(BaseModel):
    origin: Coordinate
    destination: Coordinate

    facility_type: Literal[
        "hospital",
        "shelter",
        "police",
        "fire_station",
        "rescue_centre",
        "other",
    ] = "other"




@router.post("/route")
async def calculate_route(request: RouteRequest):
    origin = request.origin
    destination = request.destination

    if (
        origin.lat == destination.lat
        and origin.lon == destination.lon
    ):
        raise HTTPException(
            status_code=400,
            detail="Origin and destination cannot be identical.",
        )

    try:
        routes, provider = await get_alternative_routes(
            start_lat=origin.lat,
            start_lon=origin.lon,
            end_lat=destination.lat,
            end_lon=destination.lon,
        )

        if not routes:
            raise HTTPException(
                status_code=502,
                detail="No valid road routes were returned.",
            )

        # Rank available routes by distance.
        routes.sort(
            key=lambda route: route["properties"]["distance_m"]
        )

        for index, route in enumerate(routes):
            route["properties"]["route_index"] = index

        primary_route = routes[0]

        return {
            "success": True,
            "provider": provider,
            "facility_type": request.facility_type,
            "origin": {
                "lat": origin.lat,
                "lon": origin.lon,
            },
            "destination": {
                "lat": destination.lat,
                "lon": destination.lon,
            },
            "routes": routes,
            "route_count": len(routes),
            "route": primary_route,
        }

    except HTTPException:
        raise

    except RuntimeError as exc:
        logger.error("All routing providers failed: %s", exc)

        raise HTTPException(
            status_code=502,
            detail=str(exc),
        ) from exc

    except Exception as exc:
        logger.exception("Unexpected routing error")

        raise HTTPException(
            status_code=500,
            detail="Unexpected error while calculating routes.",
        ) from exc
