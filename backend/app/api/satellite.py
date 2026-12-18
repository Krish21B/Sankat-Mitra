from time import monotonic
from datetime import datetime, timedelta, timezone
import httpx
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import Response

from backend.app.config import (
    COPERNICUS_CLIENT_ID,
    COPERNICUS_CLIENT_SECRET,
)

router = APIRouter(prefix="/api/satellite", tags=["Satellite"])

TOKEN_URL = (
    "https://identity.dataspace.copernicus.eu"
    "/auth/realms/CDSE/protocol/openid-connect/token"
)
PROCESS_URL = "https://sh.dataspace.copernicus.eu/process/v1"

_cached_token = None
_token_expires_at = 0.0

OPTICAL_EVALSCRIPT = """
//VERSION=3
function setup() {
  return {
    input: ["B02", "B03", "B04"],
    output: { bands: 3, sampleType: "AUTO" }
  };
}
function evaluatePixel(sample) {
  return [
    2.5 * sample.B04,
    2.5 * sample.B03,
    2.5 * sample.B02
  ];
}
"""


def get_access_token() -> str:
    global _cached_token, _token_expires_at

    if not COPERNICUS_CLIENT_ID or not COPERNICUS_CLIENT_SECRET:
        raise HTTPException(
            status_code=503,
            detail="Copernicus credentials are not configured.",
        )

    if _cached_token and monotonic() < _token_expires_at:
        return _cached_token

    try:
        response = httpx.post(
            TOKEN_URL,
            data={
                "grant_type": "client_credentials",
                "client_id": COPERNICUS_CLIENT_ID,
                "client_secret": COPERNICUS_CLIENT_SECRET,
            },
            timeout=30.0,
        )
        response.raise_for_status()
        data = response.json()

        _cached_token = data["access_token"]
        _token_expires_at = monotonic() + int(
            data.get("expires_in", 1800)
        ) - 60

        return _cached_token

    except (httpx.HTTPError, KeyError, ValueError):
        _cached_token = None
        _token_expires_at = 0.0
        raise HTTPException(
            status_code=502,
            detail="Could not authenticate with the satellite provider.",
        )


@router.get("/image")
def get_satellite_image(
    west: float = Query(..., ge=-180, le=180),
    south: float = Query(..., ge=-90, le=90),
    east: float = Query(..., ge=-180, le=180),
    north: float = Query(..., ge=-90, le=90),
    width: int = Query(512, ge=128, le=1024),
    height: int = Query(512, ge=128, le=1024),
):
    if west >= east or south >= north:
        raise HTTPException(
            status_code=400,
            detail="Invalid bounding box.",
        )

    # Limit requests to a reasonable geographic area.
    if east - west > 5 or north - south > 5:
        raise HTTPException(
            status_code=400,
            detail="Requested area is too large. Zoom in and retry.",
        )
    imagery_end = datetime.now(timezone.utc)
    imagery_start = imagery_end - timedelta(days=30)

    time_from = imagery_start.strftime("%Y-%m-%dT%H:%M:%SZ")
    time_to = imagery_end.strftime("%Y-%m-%dT%H:%M:%SZ")
    request_body = {
        "input": {
            "bounds": {
                "bbox": [west, south, east, north],
                "properties": {
                    "crs": (
                        "http://www.opengis.net/def/crs/OGC/1.3/CRS84"
                    )
                },
            },
            "data": [
                {
                    "type": "sentinel-2-l2a",
                    "dataFilter": {
                        "timeRange": {
                            "from": time_from,
                            "to": time_to,
                        },
                        "mosaickingOrder": "mostRecent",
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
                    "format": {"type": "image/png"},
                }
            ],
        },
        "evalscript": OPTICAL_EVALSCRIPT,
    }

    try:
        response = httpx.post(
            PROCESS_URL,
            headers={
                "Authorization": f"Bearer {get_access_token()}",
            },
            json=request_body,
            timeout=90.0,
        )

        if not response.is_success:
            # Do not expose provider credentials or tokens.
            raise HTTPException(
                status_code=502,
                detail=(
                    "Satellite imagery request failed "
                    f"(provider HTTP {response.status_code})."
                ),
            )

        if not response.headers.get("content-type", "").startswith("image/"):
            raise HTTPException(
                status_code=502,
                detail="The provider did not return an image.",
            )

        return Response(
            content=response.content,
            media_type="image/png",
            headers={
                "Cache-Control": "public, max-age=300",
                "X-Satellite-Window-Start": time_from,
                "X-Satellite-Window-End": time_to,
            },
        )

    except httpx.HTTPError:
        raise HTTPException(
            status_code=502,
            detail="Could not reach the satellite imagery service.",
        )
