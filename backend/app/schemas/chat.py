
from typing import Literal

from pydantic import BaseModel, Field, ConfigDict


# ============================================================
# 1. CHAT MESSAGE
# ============================================================

class ChatMessage(BaseModel):

    model_config = ConfigDict(
        extra="ignore",
    )

    role: Literal[
        "user",
        "assistant",
    ]

    content: str = Field(
        min_length=1,
        max_length=12000,
    )


# ============================================================
# 2. CHAT REQUEST
# ============================================================

class ChatRequest(BaseModel):

    model_config = ConfigDict(
        extra="ignore",
    )

    message: str = Field(
        ...,
        min_length=1,
        max_length=12000,
        description="Message sent by the user.",
    )

    conversation: list[ChatMessage] = Field(
        default_factory=list,
        max_length=20,
        description="Previous conversation messages.",
    )

    response_language: Literal[
        "English",
        "Hindi",
        "Bengali",
        "en",
        "hi",
        "bn",
    ] = Field(
        default="English",
        description="Required language for the AI response.",
    )

    latitude: float | None = Field(
        default=None,
        ge=-90,
        le=90,
        description="User latitude for location-specific weather.",
    )

    longitude: float | None = Field(
        default=None,
        ge=-180,
        le=180,
        description="User longitude for location-specific weather.",
    )


# ============================================================
# 3. CHAT RESPONSE
# ============================================================

class ChatResponse(BaseModel):

    response: str
