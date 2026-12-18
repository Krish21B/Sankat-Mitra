import asyncio
import httpx

from fastapi import APIRouter, HTTPException, Query

router = APIRouter(
    prefix="/api/weather",
    tags=["Weather"],
)

OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"


@router.get("/forecast")
async def get_weather_forecast(
    latitude: float = Query(..., ge=-90, le=90),
    longitude: float = Query(..., ge=-180, le=180),
):
    params = {
        "latitude": latitude,
        "longitude": longitude,
        "timezone": "Asia/Kolkata",
        "forecast_days": 7,
        "current": (
            "temperature_2m,"
            "relative_humidity_2m,"
            "apparent_temperature,"
            "precipitation,"
            "weather_code,"
            "wind_speed_10m,"
            "wind_direction_10m,"
            "surface_pressure,"
            "dew_point_2m,"
            "cloud_cover,"
            "is_day"
        ),
        "hourly": (
            "temperature_2m,"
            "apparent_temperature,"
            "relative_humidity_2m,"
            "dew_point_2m,"
            "precipitation,"
            "precipitation_probability,"
            "weather_code,"
            "wind_speed_10m,"
            "wind_direction_10m,"
            "surface_pressure,"
            "cloud_cover,"
            "visibility,"
            "is_day"
        ),
        "daily": (
            "weather_code,"
            "temperature_2m_max,"
            "temperature_2m_min,"
            "apparent_temperature_max,"
            "apparent_temperature_min,"
            "precipitation_sum,"
            "precipitation_probability_max,"
            "wind_speed_10m_max,"
            "wind_direction_10m_dominant,"
            "sunrise,"
            "sunset,"
            "uv_index_max"
        ),
    }


    timeout = httpx.Timeout(
        connect=15.0,
        read=30.0,
        write=15.0,
        pool=15.0,
    )

    for attempt in range(3):
        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                response = await client.get(
                    OPEN_METEO_URL,
                    params=params,
                )
                response.raise_for_status()
                return response.json()

        except httpx.HTTPStatusError as exc:
            print("WEATHER API STATUS ERROR:", exc.response.status_code)
            print("WEATHER API RESPONSE:", exc.response.text)

            raise HTTPException(
                status_code=502,
                detail="Open-Meteo returned an unsuccessful response.",
            ) from exc

        except httpx.RequestError as exc:
            print(
                f"WEATHER CONNECTION ATTEMPT {attempt + 1}/3 FAILED:",
                repr(exc),
            )

            if attempt < 2:
                await asyncio.sleep(1.5 * (attempt + 1))
            else:
                raise HTTPException(
                    status_code=502,
                    detail="Unable to connect to Open-Meteo after 3 attempts.",
                ) from exc
