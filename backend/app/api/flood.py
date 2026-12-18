
from fastapi import APIRouter, HTTPException

from backend.app.schemas.flood import (
    FloodHealthResponse,
    FloodModelInfoResponse,
    FloodPredictionRequest,
    FloodPredictionResponse,
)

from backend.app.services.flood_service import (
    FloodService,
)


router = APIRouter(
    prefix="/api/flood",
    tags=["Flood ML"],
)


@router.get(
    "/health",
    response_model=FloodHealthResponse,
)
def flood_health():
    result = FloodService.health()

    if result["status"] != "healthy":
        raise HTTPException(
            status_code=503,
            detail=result,
        )

    return result


@router.get(
    "/model-info",
    response_model=FloodModelInfoResponse,
)
def flood_model_info():
    try:
        return FloodService.model_info()

    except HTTPException:
        raise

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail={
                "error": "Unable to load flood model.",
                "message": str(exc),
            },
        ) from exc


@router.post(
    "/predict",
    response_model=FloodPredictionResponse,
)
def flood_predict(
    request: FloodPredictionRequest,
):
    try:
        return FloodService.predict(
            request.features
        )

    except HTTPException:
        raise

    except ValueError as exc:
        raise HTTPException(
            status_code=422,
            detail={
                "error": "Invalid flood model features.",
                "message": str(exc),
            },
        ) from exc

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail={
                "error": "Flood prediction failed.",
                "message": str(exc),
            },
        ) from exc
