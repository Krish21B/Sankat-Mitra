
from __future__ import annotations

import asyncio
import logging

from fastapi import APIRouter, HTTPException

from backend.app.chatbot.chatbot import (
    ask_ai,
    normalize_response_language,
)
from backend.app.schemas.chat import ChatRequest, ChatResponse


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/chat",
    tags=["Chatbot"],
)


# ============================================================
# 1. CHAT HISTORY
# ============================================================

def get_conversation_history(
    request: ChatRequest,
) -> list[dict]:

    history = []

    for item in request.conversation or []:

        role = getattr(item, "role", None)
        content = getattr(item, "content", None)

        if role not in {"user", "assistant"}:
            continue

        if not isinstance(content, str) or not content.strip():
            continue

        history.append({
            "role": role,
            "content": content.strip(),
        })

    return history


# ============================================================
# 2. CHAT ENDPOINT
# POST /api/chat
# ============================================================

@router.post(
    "",
    response_model=ChatResponse,
)
async def chat(request: ChatRequest):

    try:

        user_message = (
            request.message or ""
        ).strip()

        if not user_message:
            raise HTTPException(
                status_code=422,
                detail="Message cannot be empty.",
            )

        # ----------------------------------------------------
        # LANGUAGE
        # ----------------------------------------------------

        requested_language = getattr(
            request,
            "response_language",
            None,
        )

        response_language = normalize_response_language(
            requested_language,
            user_message,
        )

        # ----------------------------------------------------
        # CONVERSATION HISTORY
        # ----------------------------------------------------

        history = get_conversation_history(request)

        # ----------------------------------------------------
        # LOCATION COORDINATES
        # ----------------------------------------------------

        latitude = request.latitude
        longitude = request.longitude

        # ----------------------------------------------------
        # GEMMA AI
        #
        # Weather detection and retrieval happen inside
        # chatbot.py. Do not fetch weather again here.
        # ----------------------------------------------------

        answer = await asyncio.to_thread(
            ask_ai,
            user_message=user_message,
            conversation_history=history,
            response_language=response_language,
            latitude=latitude,
            longitude=longitude,
        )

        response_text = (
            answer.get("response")
            if isinstance(answer, dict)
            else answer
        )

        if (
            not isinstance(response_text, str)
            or not response_text.strip()
        ):

            raise RuntimeError(
                "The AI returned an empty response."
            )

        return {
            "response": response_text.strip()
        }

    except HTTPException:
        raise

    except ValueError as exc:

        raise HTTPException(
            status_code=422,
            detail={
                "error": "Invalid chatbot request.",
                "message": str(exc),
            },
        ) from exc

    except Exception as exc:

        logger.exception(
            "Sankat-Mitra chatbot request failed."
        )

        raise HTTPException(
            status_code=500,
            detail={
                "error": "Chatbot request failed.",
                "message": str(exc),
            },
        ) from exc
