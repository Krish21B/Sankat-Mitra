import httpx

from fastapi import APIRouter, HTTPException, Query

router = APIRouter(
    prefix="/api/weather",
    tags=["Weather"],
)

OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"


@router.get("/forecast")
async def get_forecast(
    latitude: float = Query(..., ge=-90, le=90),
    longitude: float = Query(..., ge=-180, le=180),
):
    params = {
        "latitude": latitude,
        "longitude": longitude,
        "current": (
            "temperature_2m,relative_humidity_2m,"
            "apparent_temperature,precipitation,"
            "weather_code,wind_speed_10m,"
            "wind_direction_10m"
        ),
        "hourly": (
            "temperature_2m,precipitation,"
            "precipitation_probability,"
            "relative_humidity_2m,"
            "wind_speed_10m,weather_code"
        ),
        "daily": (
            "weather_code,temperature_2m_max,"
            "temperature_2m_min,precipitation_sum,"
            "precipitation_probability_max,"
            "wind_speed_10m_max"
        ),
        "forecast_days": 7,
        "timezone": "Asia/Kolkata",
        "wind_speed_unit": "kmh",
        "precipitation_unit": "mm",
    }

    try:
        async with httpx.AsyncClient(timeout=20) as client:
            response = await client.get(
                OPEN_METEO_URL,
                params=params,
            )
            response.raise_for_status()
            return response.json()

    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=502,
            detail="Weather provider is temporarily unavailable.",
        ) from exc