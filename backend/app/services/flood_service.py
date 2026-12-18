from fastapi import HTTPException


FLOOD_UNAVAILABLE = {
    "error": "Flood prediction is temporarily unavailable.",
    "message": (
        "The flood prediction model is under independent "
        "validation and has not been approved for deployment."
    ),
    "model_loaded": False,
}


class FloodService:

    @staticmethod
    def _unavailable():
        raise HTTPException(
            status_code=503,
            detail=FLOOD_UNAVAILABLE,
        )

    @staticmethod
    def ensure_model_loaded() -> None:
        FloodService._unavailable()

    @staticmethod
    def predict(features):
        FloodService._unavailable()

    @staticmethod
    def model_info():
        FloodService._unavailable()

    @staticmethod
    def health():
        return {
            "status": "unhealthy",
            "model_loaded": False,
            "model_name": "Not deployed",
            "feature_count": 0,
        }
