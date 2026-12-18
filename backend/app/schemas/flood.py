from typing import Dict, Any

from pydantic import BaseModel, Field


class FloodPredictionRequest(BaseModel):
    """
    Request containing the exact 107 features required by
    Flood XGBoost Baseline v1.

    A dictionary is used deliberately because the model
    feature schema is already stored inside the XGBoost
    model and must remain the single source of truth.
    """

    features: Dict[str, Any] = Field(
        ...,
        description=(
            "Exact Flood XGBoost model features."
        ),
    )


class FloodPredictionResponse(BaseModel):
    prediction: int

    flood_probability: float

    risk_score: float

    risk_level: str


class FloodHealthResponse(BaseModel):
    status: str

    model_loaded: bool

    model_name: str

    feature_count: int


class FloodModelInfoResponse(BaseModel):
    model_name: str

    model_type: str

    feature_count: int

    features: list[str]

    dataset_available: bool