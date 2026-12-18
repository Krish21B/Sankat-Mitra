
import time
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

import httpx

from fastapi import (
    APIRouter,
    HTTPException,
    Query,
    Response,
)

from backend.app.config import (
    COPERNICUS_CLIENT_ID,
    COPERNICUS_CLIENT_SECRET,
)


# ============================================================
# ROUTER
# ============================================================

router = APIRouter(
    prefix="/api/satellite",
    tags=["Satellite"],
)


# ============================================================
# COMMON CONFIGURATION
# ============================================================

INDIA_BOUNDS = {
    "west": 68.0,
    "south": 6.0,
    "east": 98.0,
    "north": 38.0,
}

INDIA_TIMEZONE = ZoneInfo("Asia/Kolkata")


def india_today() -> date:
    """Return the current date in India."""
    return datetime.now(INDIA_TIMEZONE).date()


def validate_bbox(
    west: float,
    south: float,
    east: float,
    north: float,
):
    """Validate geographic bounding-box coordinates."""

    if west >= east or south >= north:
        raise HTTPException(
            status_code=400,
            detail="Invalid bounding box coordinates.",
        )


# ============================================================
# COPERNICUS SENTINEL-2 CONFIGURATION
# ============================================================

COPERNICUS_TOKEN_URL = (
    "https://identity.dataspace.copernicus.eu/"
    "auth/realms/CDSE/protocol/openid-connect/token"
)

COPERNICUS_PROCESS_URL = (
    "https://sh.dataspace.copernicus.eu/process/v1"
)

_cached_token = None
_token_expires_at = 0.0


OPTICAL_EVALSCRIPT = """
//VERSION=3

function setup() {
    return {
        input: [{
            bands: ["B02", "B03", "B04"]
        }],
        output: {
            bands: 3,
            sampleType: "AUTO"
        }
    };
}

function evaluatePixel(sample) {
    return [
        sample.B04 * 2.5,
        sample.B03 * 2.5,
        sample.B02 * 2.5
    ];
}
"""


# ============================================================
# COPERNICUS ACCESS TOKEN
# ============================================================

async def get_access_token():

    global _cached_token, _token_expires_at

    if (
        _cached_token
        and time.monotonic() < _token_expires_at
    ):
        return _cached_token

    if (
        not COPERNICUS_CLIENT_ID
        or not COPERNICUS_CLIENT_SECRET
    ):
        raise HTTPException(
            status_code=503,
            detail="Copernicus credentials are not configured.",
        )

    payload = {
        "client_id": COPERNICUS_CLIENT_ID,
        "client_secret": COPERNICUS_CLIENT_SECRET,
        "grant_type": "client_credentials",
    }

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:

            response = await client.post(
                COPERNICUS_TOKEN_URL,
                data=payload,
            )

            response.raise_for_status()

            token_data = response.json()

            _cached_token = token_data["access_token"]

            expires_in = int(
                token_data.get("expires_in", 300)
            )

            # Refresh before the token expires.
            _token_expires_at = (
                time.monotonic()
                + max(expires_in - 60, 0)
            )

            return _cached_token

    except httpx.HTTPStatusError as exc:
        raise HTTPException(
            status_code=502,
            detail=(
                "Copernicus authentication failed. "
                f"HTTP {exc.response.status_code}."
            ),
        ) from exc

    except (
        httpx.RequestError,
        ValueError,
        KeyError,
    ) as exc:
        raise HTTPException(
            status_code=502,
            detail="Could not obtain a Copernicus access token.",
        ) from exc


# ============================================================
# COPERNICUS SENTINEL-2 IMAGE
# ============================================================

@router.get("/image")
async def get_copernicus_satellite_image(
    west: float = Query(
        88.0,
        ge=-180,
        le=180,
    ),
    south: float = Query(
        21.0,
        ge=-90,
        le=90,
    ),
    east: float = Query(
        89.0,
        ge=-180,
        le=180,
    ),
    north: float = Query(
        22.0,
        ge=-90,
        le=90,
    ),
    width: int = Query(
        1024,
        ge=128,
        le=2500,
    ),
    height: int = Query(
        1024,
        ge=128,
        le=2500,
    ),
    image_date: date | None = Query(None),
):
    """
    Return Sentinel-2 L2A RGB imagery.

    Searches a 30-day window ending on the selected date.
    This endpoint is intended for smaller regional areas.
    """

    validate_bbox(
        west,
        south,
        east,
        north,
    )

    if east - west > 5 or north - south > 5:
        raise HTTPException(
            status_code=400,
            detail=(
                "Copernicus regional imagery is limited "
                "to a maximum 5-degree bounding box."
            ),
        )

    selected_date = image_date or india_today()

    if selected_date > india_today():
        raise HTTPException(
            status_code=400,
            detail="Future imagery dates are not supported.",
        )

    access_token = await get_access_token()

    # Search the 30 days ending on the selected date.
    end_datetime = datetime.combine(
        selected_date + timedelta(days=1),
        datetime.min.time(),
        tzinfo=timezone.utc,
    )

    start_datetime = end_datetime - timedelta(days=30)

    request_payload = {
        "input": {
            "bounds": {
                "bbox": [
                    west,
                    south,
                    east,
                    north,
                ],
                "properties": {
                    "crs": (
                        "http://www.opengis.net/def/crs/"
                        "EPSG/0/4326"
                    )
                },
            },
            "data": [
                {
                    "type": "sentinel-2-l2a",
                    "dataFilter": {
                        "timeRange": {
                            "from": start_datetime.isoformat(),
                            "to": end_datetime.isoformat(),
                        },
                        "maxCloudCoverage": 80,
                        "mosaickingOrder": "leastCC",
                    },
                }
            ],
        },
        "output": {
            "width": width,
            "height": height,
            "responses": [
                {
                    "identifier": "default",
                    "format": {
                        "type": "image/png",
                    },
                }
            ],
        },
        "evalscript": OPTICAL_EVALSCRIPT,
    }

    headers = {
        "Authorization": f"Bearer {access_token}",
        "Content-Type": "application/json",
    }

    try:
        async with httpx.AsyncClient(timeout=120.0) as client:

            response = await client.post(
                COPERNICUS_PROCESS_URL,
                json=request_payload,
                headers=headers,
            )

            response.raise_for_status()

        content_type = response.headers.get(
            "content-type",
            "",
        ).split(";")[0].lower()

        if not content_type.startswith("image/"):
            raise HTTPException(
                status_code=502,
                detail=(
                    "Copernicus returned a non-image response."
                ),
            )

        return Response(
            content=response.content,
            media_type=content_type,
            headers={
                "Cache-Control": "public, max-age=1800",
                "X-Satellite-Source": (
                    "Copernicus Sentinel-2 L2A"
                ),
                "X-Satellite-Window-Start": (
                    start_datetime.isoformat()
                ),
                "X-Satellite-Window-End": (
                    end_datetime.isoformat()
                ),
                "X-Satellite-Requested-Date": (
                    selected_date.isoformat()
                ),
            },
        )

    except httpx.HTTPStatusError as exc:
        raise HTTPException(
            status_code=502,
            detail=(
                "Copernicus Process API returned "
                f"HTTP {exc.response.status_code}."
            ),
        ) from exc

    except httpx.RequestError as exc:
        raise HTTPException(
            status_code=502,
            detail=(
                "Could not connect to Copernicus Process API."
            ),
        ) from exc


# ============================================================
# NASA GIBS CONFIGURATION
# ============================================================

NASA_GIBS_WMS_URL = (
    "https://gibs.earthdata.nasa.gov/"
    "wms/epsg4326/best/wms.cgi"
)

NASA_GIBS_LAYER = (
    "MODIS_Terra_CorrectedReflectance_TrueColor"
)


# ============================================================
# NASA GIBS IMAGE
# ============================================================

@router.get("/nasa-gibs/image")
async def get_nasa_gibs_image(
    west: float = Query(
        INDIA_BOUNDS["west"],
        ge=-180,
        le=180,
    ),
    south: float = Query(
        INDIA_BOUNDS["south"],
        ge=-90,
        le=90,
    ),
    east: float = Query(
        INDIA_BOUNDS["east"],
        ge=-180,
        le=180,
    ),
    north: float = Query(
        INDIA_BOUNDS["north"],
        ge=-90,
        le=90,
    ),
    width: int = Query(
        1200,
        ge=128,
        le=2500,
    ),
    height: int = Query(
        1200,
        ge=128,
        le=2500,
    ),
    image_date: date | None = Query(None),
):
    """
    Return NASA GIBS MODIS Terra True Color imagery.

    Default coverage: India.
    No NASA API key is required.
    """

    validate_bbox(
        west,
        south,
        east,
        north,
    )

    # India is approximately 30 degrees wide and
    # 32 degrees high, so the limit must allow it.
    if east - west > 35 or north - south > 35:
        raise HTTPException(
            status_code=400,
            detail="Requested area is too large.",
        )

    selected_date = image_date or india_today()

    if selected_date > india_today():
        raise HTTPException(
            status_code=400,
            detail="Future imagery dates are not supported.",
        )

    params = {
        "SERVICE": "WMS",
        "VERSION": "1.1.1",
        "REQUEST": "GetMap",
        "LAYERS": NASA_GIBS_LAYER,
        "STYLES": "",
        "SRS": "EPSG:4326",
        "BBOX": (
            f"{west},{south},{east},{north}"
        ),
        "WIDTH": width,
        "HEIGHT": height,
        "FORMAT": "image/png",
        "TRANSPARENT": "false",
        "TIME": selected_date.isoformat(),
    }

    try:
        async with httpx.AsyncClient(timeout=90.0) as client:

            response = await client.get(
                NASA_GIBS_WMS_URL,
                params=params,
            )

            response.raise_for_status()

        content_type = response.headers.get(
            "content-type",
            "",
        ).split(";")[0].lower()

        if not content_type.startswith("image/"):
            raise HTTPException(
                status_code=502,
                detail=(
                    "NASA GIBS returned a non-image response. "
                    "The requested date or layer may be unavailable."
                ),
            )

        return Response(
            content=response.content,
            media_type=content_type,
            headers={
                "Cache-Control": "public, max-age=1800",
                "X-Satellite-Source": "NASA GIBS",
                "X-Satellite-Layer": NASA_GIBS_LAYER,
                "X-Satellite-Requested-Date": (
                    selected_date.isoformat()
                ),
            },
        )

    except httpx.HTTPStatusError as exc:
        raise HTTPException(
            status_code=502,
            detail=(
                "NASA GIBS returned HTTP "
                f"{exc.response.status_code}."
            ),
        ) from exc

    except httpx.RequestError as exc:
        raise HTTPException(
            status_code=502,
            detail="Could not connect to NASA GIBS.",
        ) from exc
