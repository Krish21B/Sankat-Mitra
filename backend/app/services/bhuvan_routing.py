import os
from pathlib import Path
from typing import Any
import logging
import httpx
from dotenv import load_dotenv

logger = logging.getLogger(__name__)
# ============================================================
# PROJECT / ENVIRONMENT
# ============================================================

CURRENT_FILE = Path(__file__).resolve()

# backend/app/services/
#       parents[0] = services
#       parents[1] = app
#       parents[2] = backend
#       parents[3] = Sankat-Mitra
PROJECT_ROOT = CURRENT_FILE.parents[3]

ENV_FILE = PROJECT_ROOT / ".env"

load_dotenv(ENV_FILE)


# ============================================================
# BHUVAN CONFIGURATION
# ============================================================

BHUVAN_ROUTING_URL = (
    "https://bhuvan-app1.nrsc.gov.in/"
    "api/routing/curl_routing_state.php"
)

BHUVAN_API_KEY = os.getenv(
    "BHUVAN_ROUTING_API_KEY"
)


# ============================================================
# ERROR
# ============================================================

class BhuvanRoutingError(Exception):
    """Raised when Bhuvan routing fails."""


# ============================================================
# ROUTE GEOMETRY EXTRACTION
# ============================================================

def extract_route_geometry(data: Any) -> dict:

    if not isinstance(data, dict):
        raise BhuvanRoutingError(
            "Bhuvan returned an invalid response."
        )

    # FeatureCollection
    if data.get("type") == "FeatureCollection":

        features = data.get("features") or []

        if not features:
            raise BhuvanRoutingError(
                "Bhuvan returned no route features."
            )

        for feature in features:

            geometry = feature.get("geometry")

            if geometry:
                geometry_type = geometry.get("type")

                if geometry_type in (
                    "LineString",
                    "MultiLineString",
                ):
                    return geometry

        raise BhuvanRoutingError(
            "Bhuvan response does not contain a route geometry."
        )

    # Feature
    if data.get("type") == "Feature":

        geometry = data.get("geometry")

        if geometry:
            geometry_type = geometry.get("type")

            if geometry_type in (
                "LineString",
                "MultiLineString",
            ):
                return geometry

        raise BhuvanRoutingError(
            "Bhuvan feature does not contain route geometry."
        )

    # Direct geometry
    if data.get("type") in (
        "LineString",
        "MultiLineString",
    ):
        return data

    raise BhuvanRoutingError(
        "Unable to extract route geometry from Bhuvan response."
    )


# ============================================================
# BHUVAN ROUTE
# ============================================================

async def get_route(
    start_lat: float,
    start_lon: float,
    end_lat: float,
    end_lon: float,
) -> dict:

    if not BHUVAN_API_KEY:

        raise BhuvanRoutingError(
            "BHUVAN_ROUTING_API_KEY is not configured."
        )

    params = {
        "lat1": start_lat,
        "lon1": start_lon,
        "lat2": end_lat,
        "lon2": end_lon,
        "token": BHUVAN_API_KEY,
    }

    headers = {
        "Content-Type": "application/x-www-form-urlencoded",
        "Accept": "application/json",
    }

    try:
        async with httpx.AsyncClient(
            timeout=60.0,
            follow_redirects=True,
        ) as client:
            response = await client.get(
                BHUVAN_ROUTING_URL,
                params=params,
                headers=headers,
            )

    except httpx.RequestError as exc:
        logger.exception("Bhuvan connection request failed")

        raise BhuvanRoutingError(
            "Unable to connect to Bhuvan routing service. "
            f"Error type: {type(exc).__name__}. "
            f"Details: {str(exc) or repr(exc)}"
        ) from exc

    if response.status_code != 200:

        raise BhuvanRoutingError(
            f"Bhuvan routing returned HTTP "
            f"{response.status_code}."
        )

    try:
        data = response.json()

    except ValueError as exc:
        print("BHUVAN RESPONSE STATUS:", response.status_code)
        print("BHUVAN RESPONSE CONTENT TYPE:", response.headers.get("content-type"))
        print("BHUVAN RESPONSE BODY:", response.text[:2000])

        raise BhuvanRoutingError(
            "Bhuvan returned an invalid JSON response."
        ) from exc

    # TEMPORARY DIAGNOSTICS: inspect the response structure.
    print("BHUVAN RESPONSE STATUS:", response.status_code)
    print("BHUVAN RESPONSE CONTENT TYPE:", response.headers.get("content-type"))
    print("BHUVAN RESPONSE TYPE:", type(data).__name__)

    if isinstance(data, dict):
        print("BHUVAN RESPONSE KEYS:", list(data.keys()))
        print("BHUVAN RESPONSE PREVIEW:", repr(data)[:3000])
    elif isinstance(data, list):
        print("BHUVAN RESPONSE LIST LENGTH:", len(data))
        print("BHUVAN RESPONSE PREVIEW:", repr(data[:2])[:3000])
    else:
        print("BHUVAN RESPONSE PREVIEW:", repr(data)[:3000])

    geometry = extract_route_geometry(data)


    print("BHUVAN ROUTE: SUCCESS")

    return {
        "type": "Feature",
        "properties": {},
        "geometry": geometry,
    }