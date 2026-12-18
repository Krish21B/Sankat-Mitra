import asyncio
import logging
import os
import re
import tempfile
import unicodedata

from pathlib import Path
from typing import Literal

import edge_tts

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from faster_whisper import WhisperModel


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/voice",
    tags=["Voice Assistant"],
)


# ==================================================
# CONFIGURATION
# ==================================================

MAX_AUDIO_SIZE = 20 * 1024 * 1024  # 20 MB

MAX_SPEECH_TEXT_LENGTH = 4000

WHISPER_MODEL_SIZE = os.getenv(
    "WHISPER_MODEL_SIZE",
    "base",
)

WHISPER_DEVICE = os.getenv(
    "WHISPER_DEVICE",
    "cpu",
)

WHISPER_COMPUTE_TYPE = os.getenv(
    "WHISPER_COMPUTE_TYPE",
    "int8",
)


# Whisper loads only when the first transcription
# request arrives.

_whisper_model = None


# ==================================================
# NUMBER CONVERSION
# ==================================================

ONES = [
    "zero",
    "one",
    "two",
    "three",
    "four",
    "five",
    "six",
    "seven",
    "eight",
    "nine",
    "ten",
    "eleven",
    "twelve",
    "thirteen",
    "fourteen",
    "fifteen",
    "sixteen",
    "seventeen",
    "eighteen",
    "nineteen",
]

TENS = [
    "",
    "",
    "twenty",
    "thirty",
    "forty",
    "fifty",
    "sixty",
    "seventy",
    "eighty",
    "ninety",
]

SCALES = [
    "",
    "thousand",
    "lakh",
    "crore",
    "arab",
    "kharab",
]


def under_thousand(number: int) -> str:
    """Convert an integer from 0 to 999 into English words."""

    if number < 0 or number > 999:
        raise ValueError("Number must be between 0 and 999.")

    if number < 20:
        return ONES[number]

    if number < 100:
        tens_word = TENS[number // 10]
        remainder = number % 10

        if remainder:
            return f"{tens_word} {ONES[remainder]}"

        return tens_word

    hundreds = number // 100
    remainder = number % 100

    result = f"{ONES[hundreds]} hundred"

    if remainder:
        result += f" {under_thousand(remainder)}"

    return result


def number_to_words(number: int) -> str:
    """
    Convert integers using the Indian numbering system.

    Examples:
        1000       -> one thousand
        100000     -> one lakh
        10000000   -> one crore
    """

    if number < 0:
        return f"minus {number_to_words(abs(number))}"

    if number < 1000:
        return under_thousand(number)

    if number >= 10**14:
        # Avoid incorrect conversion of extremely large values.
        return " ".join(
            ONES[int(digit)]
            for digit in str(number)
        )

    groups = []

    # Indian grouping:
    # Last three digits, followed by groups of two digits.
    first_group = number % 1000
    remaining = number // 1000

    if first_group:
        groups.append(
            (first_group, 0)
        )

    scale_index = 1

    while remaining > 0:
        group = remaining % 100
        remaining //= 100

        if group:
            groups.append(
                (group, scale_index)
            )

        scale_index += 1

    words = []

    for value, scale in reversed(groups):
        if scale >= len(SCALES):
            return " ".join(
                ONES[int(digit)]
                for digit in str(number)
            )

        group_words = under_thousand(value)

        if SCALES[scale]:
            group_words += f" {SCALES[scale]}"

        words.append(group_words)

    return " ".join(words)


def decimal_to_words(number_text: str) -> str:
    """
    Convert integers and decimals into spoken English.

    Examples:
        25       -> twenty five
        25.5     -> twenty five point five
        0.75     -> zero point seven five
        1,200.25 -> one thousand two hundred point two five
    """

    number_text = number_text.replace(",", "").strip()

    if not number_text:
        return ""

    negative = number_text.startswith("-")

    if negative:
        number_text = number_text[1:]

    if "." in number_text:
        integer_part, decimal_part = number_text.split(".", 1)

        integer_words = number_to_words(
            int(integer_part or "0")
        )

        decimal_words = " ".join(
            ONES[int(digit)]
            for digit in decimal_part
            if digit.isdigit()
        )

        result = f"{integer_words} point {decimal_words}"

    else:
        result = number_to_words(
            int(number_text)
        )

    if negative:
        result = f"minus {result}"

    return result


def convert_number_match(match: re.Match) -> str:
    """Regex callback for ordinary numeric values."""

    value = match.group(0)

    try:
        return decimal_to_words(value)
    except (ValueError, OverflowError):
        return value


# ==================================================
# SPEECH TEXT NORMALIZATION
# ==================================================

def clean_text_for_speech(text: str) -> str:
    """
    Prepare chatbot text for natural spoken output.

    Handles:
    - Markdown
    - Indian number formatting
    - Emergency numbers
    - Decimals
    - Currency
    - Temperature
    - Percentages
    - Measurement units
    - Times
    """

    if not isinstance(text, str) or not text.strip():
        return ""

    # ----------------------------------------------
    # 1. REMOVE MARKDOWN
    # ----------------------------------------------

    # Remove fenced code blocks.
    text = re.sub(
        r"```[\s\S]*?```",
        " ",
        text,
    )

    # Remove inline code markers.
    text = re.sub(
        r"`([^`]*)`",
        r"\1",
        text,
    )

    # Remove Markdown images.
    text = re.sub(
        r"!\[([^\]]*)\]\([^)]+\)",
        r"\1",
        text,
    )

    # Remove Markdown links but retain their labels.
    text = re.sub(
        r"\[([^\]]+)\]\([^)]+\)",
        r"\1",
        text,
    )

    # Remove URLs.
    text = re.sub(
        r"https?://\S+",
        " ",
        text,
        flags=re.I,
    )

    # Remove email addresses.
    text = re.sub(
        r"\b[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}\b",
        " ",
        text,
    )

    # Remove headings.
    text = re.sub(
        r"(?m)^\s{0,3}#{1,6}\s*",
        "",
        text,
    )

    # Remove bold and italic formatting.
    text = re.sub(
        r"\*\*(.*?)\*\*",
        r"\1",
        text,
        flags=re.S,
    )

    text = re.sub(
        r"__(.*?)__",
        r"\1",
        text,
        flags=re.S,
    )

    text = re.sub(
        r"(?<!\*)\*(?!\*)(.*?)\*(?!\*)",
        r"\1",
        text,
        flags=re.S,
    )

    text = re.sub(
        r"(?<!_)_(?!_)(.*?)_(?!_)",
        r"\1",
        text,
        flags=re.S,
    )

    # Remove strikethrough.
    text = re.sub(
        r"~~(.*?)~~",
        r"\1",
        text,
        flags=re.S,
    )

    # Remove blockquote and list markers.
    text = re.sub(
        r"(?m)^\s*>\s*",
        "",
        text,
    )

    text = re.sub(
        r"(?m)^\s*[-+*•]\s+",
        "",
        text,
    )

    text = re.sub(
        r"(?m)^\s*\d+[.)]\s+",
        "",
        text,
    )

    # Remove Markdown table separators.
    text = re.sub(
        r"(?m)^\s*\|?[\s:|-]+\|?\s*$",
        " ",
        text,
    )

    text = text.replace("|", " ")

    # ----------------------------------------------
    # 2. NORMALIZE SYMBOLS
    # ----------------------------------------------

    text = text.replace("&", " and ")

    # Indian Rupees.
    text = re.sub(
        r"₹\s*([\d,]+(?:\.\d+)?)",
        r"\1 rupees",
        text,
    )

    # US dollars.
    text = re.sub(
        r"\$\s*([\d,]+(?:\.\d+)?)",
        r"\1 dollars",
        text,
    )

    # Temperature in Celsius.
    text = re.sub(
        r"(-?[\d,]+(?:\.\d+)?)\s*°\s*C\b",
        r"\1 degrees Celsius",
        text,
        flags=re.I,
    )

    # Temperature in Fahrenheit.
    text = re.sub(
        r"(-?[\d,]+(?:\.\d+)?)\s*°\s*F\b",
        r"\1 degrees Fahrenheit",
        text,
        flags=re.I,
    )

    # Temperature written without degree symbol.
    text = re.sub(
        r"(-?[\d,]+(?:\.\d+)?)\s*degrees?\s*Celsius\b",
        r"\1 degrees Celsius",
        text,
        flags=re.I,
    )

    # Percentage.
    text = re.sub(
        r"([\d,]+(?:\.\d+)?)\s*%",
        r"\1 percent",
        text,
    )

    # ----------------------------------------------
    # 3. EMERGENCY HELPLINES
    # ----------------------------------------------

    emergency_numbers = {
        "112": "one one two",
        "100": "one zero zero",
        "101": "one zero one",
        "102": "one zero two",
        "108": "one zero eight",
        "1070": "one zero seven zero",
        "1077": "one zero seven seven",
        "1091": "one zero nine one",
        "1098": "one zero nine eight",
        "1930": "one nine three zero",
    }

    emergency_pattern = re.compile(
        r"(?<!\d)("
        + "|".join(
            re.escape(number)
            for number in sorted(
                emergency_numbers,
                key=len,
                reverse=True,
            )
        )
        + r")(?!\d)"
    )

    text = emergency_pattern.sub(
        lambda match: emergency_numbers[match.group(0)],
        text,
    )

    # ----------------------------------------------
    # 4. TIME CONVERSION
    # ----------------------------------------------

    def convert_time(match: re.Match) -> str:
        hour = int(match.group(1))
        minute = int(match.group(2))
        period = (match.group(3) or "").lower()

        hour_words = number_to_words(hour)
        minute_words = number_to_words(minute)

        if minute == 0:
            result = f"{hour_words} o'clock"
        elif minute < 10:
            result = f"{hour_words} oh {minute_words}"
        else:
            result = f"{hour_words} {minute_words}"

        if period:
            result += f" {period}"

        return result

    text = re.sub(
        r"\b(1[0-2]|0?[1-9]):([0-5]\d)\s*(AM|PM)?\b",
        convert_time,
        text,
        flags=re.I,
    )

    # ----------------------------------------------
    # 5. MEASUREMENT UNITS
    # ----------------------------------------------

    # Add spacing between numbers and attached units.
    text = re.sub(
        r"(?<=\d)(?=(?:km/h|mm/hr|mm/h|m/s|km|mm|cm|kg|mg|mb)\b)",
        " ",
        text,
        flags=re.I,
    )

    # Process longer units before shorter units.
    unit_replacements = {
        r"\bkm/h\b": "kilometres per hour",
        r"\bmm/hr\b": "millimetres per hour",
        r"\bmm/h\b": "millimetres per hour",
        r"\bm/s\b": "metres per second",
        r"\bmm\b": "millimetres",
        r"\bcm\b": "centimetres",
        r"\bkm\b": "kilometres",
        r"\bkg\b": "kilograms",
        r"\bmg\b": "milligrams",
        r"\bmb\b": "millibars",
        r"\bmeters?\b": "metres",
        r"\bkilometers?\b": "kilometres",
        r"\bcentimeters?\b": "centimetres",
        r"\bmillimeters?\b": "millimetres",
        r"\bkilograms?\b": "kilograms",
        r"\bpercent\b": "percent",
    }

    for pattern, replacement in unit_replacements.items():
        text = re.sub(
            pattern,
            replacement,
            text,
            flags=re.I,
        )

    # ----------------------------------------------
    # 6. CONVERT REMAINING NUMBERS
    # ----------------------------------------------

    # Do not convert digits embedded in words,
    # dates, decimal fragments, or alphanumeric IDs.
    number_pattern = re.compile(
        r"(?<![\w.])"
        r"-?"
        r"\d[\d,]*(?:\.\d+)?"
        r"(?![\w.])"
    )

    text = number_pattern.sub(
        convert_number_match,
        text,
    )

    # ----------------------------------------------
    # 7. REMOVE DECORATIVE SYMBOLS
    # ----------------------------------------------

    cleaned = []

    for char in text:
        category = unicodedata.category(char)

        # Remove symbols and emoji.
        if category.startswith("S"):
            continue

        # Remove control and formatting characters,
        # but retain normal spaces and line breaks.
        if category in {"Cc", "Cf"} and char not in "\n\t":
            continue

        cleaned.append(char)

    text = "".join(cleaned)

    # ----------------------------------------------
    # 8. FINAL TEXT NORMALIZATION
    # ----------------------------------------------

    # Remove leftover Markdown characters.
    text = re.sub(
        r"[*#_~`|]+",
        " ",
        text,
    )

    # Normalize whitespace.
    text = re.sub(
        r"[ \t]+",
        " ",
        text,
    )

    text = re.sub(
        r"\s+([,.!?;:])",
        r"\1",
        text,
    )

    text = re.sub(
        r"([,.!?;:])(?=\S)",
        r"\1 ",
        text,
    )

    text = re.sub(
        r"\s+",
        " ",
        text,
    )

    return text.strip()


# ==================================================
# SPEECH RECOGNITION MODEL
# ==================================================

def get_whisper_model():
    global _whisper_model

    if _whisper_model is None:
        logger.info(
            "Loading Whisper model: %s",
            WHISPER_MODEL_SIZE,
        )

        _whisper_model = WhisperModel(
            WHISPER_MODEL_SIZE,
            device=WHISPER_DEVICE,
            compute_type=WHISPER_COMPUTE_TYPE,
        )

        logger.info(
            "Whisper model loaded."
        )

    return _whisper_model

def transcribe_audio_file(
    file_path: str,
    language: str | None = None,
):
    model = get_whisper_model()

    segments, info = model.transcribe(
        file_path,
        language=language or None,
        beam_size=3,
        vad_filter=True,
    )

    transcript = " ".join(
        segment.text.strip()
        for segment in segments
        if segment.text.strip()
    ).strip()

    return {
        "text": transcript,
        "language": info.language,
        "language_probability": round(
            info.language_probability,
            4,
        ),
    }
# ==================================================
# VOICE OPTIONS
# ==================================================

VOICE_OPTIONS = {
    "en": {
        "female": "en-IN-NeerjaNeural",
        "male": "en-IN-PrabhatNeural",
    },
    "hi": {
        "female": "hi-IN-SwaraNeural",
        "male": "hi-IN-MadhurNeural",
    },
    "bn": {
        "female": "bn-IN-TanishaaNeural",
        "male": "bn-IN-BashkarNeural",
    },
}


# ==================================================
# REQUEST MODEL
# ==================================================

class SpeechRequest(BaseModel):
    text: str = Field(
        min_length=1,
        max_length=MAX_SPEECH_TEXT_LENGTH,
    )

    language: Literal["en", "hi", "bn"] = "en"

    gender: Literal["female", "male"] = "female"


# ==================================================
# HEALTH CHECK
# GET /api/voice/health
# ==================================================

@router.get("/health")
async def voice_health():
    return {
        "status": "available",
        "service": "Sankat-Mitra Voice Assistant",
        "speech_recognition": "faster-whisper",
        "speech_synthesis": "edge-tts",
        "supported_languages": [
            "English",
            "Hindi",
            "Bengali",
        ],
        "model_loaded": _whisper_model is not None,
    }


# ==================================================
# SPEECH-TO-TEXT
# POST /api/voice/transcribe
# ==================================================

@router.post("/transcribe")
async def transcribe_audio(
    audio: UploadFile = File(...),
    language: str = Form("auto"),
):
    allowed_types = {
        "audio/webm",
        "audio/wav",
        "audio/x-wav",
        "audio/mpeg",
        "audio/mp3",
        "audio/mp4",
        "audio/ogg",
        "audio/flac",
        "video/webm",
        "application/octet-stream",
    }

    language = language.strip().lower()

    if language not in {"auto", "en", "hi", "bn"}:
        raise HTTPException(
            status_code=400,
            detail="Language must be auto, en, hi, or bn.",
        )

    content_type = (
        audio.content_type or ""
    ).split(";")[0].strip().lower()

    if content_type not in allowed_types:
        raise HTTPException(
            status_code=415,
            detail="Unsupported audio format.",
        )

    data = await audio.read(
        MAX_AUDIO_SIZE + 1
    )

    if not data:
        raise HTTPException(
            status_code=400,
            detail="The uploaded audio is empty.",
        )

    if len(data) > MAX_AUDIO_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Audio must be 20 MB or smaller.",
        )

    # Select a suitable temporary file extension.
    if content_type in {
        "audio/wav",
        "audio/x-wav",
    }:
        suffix = ".wav"

    elif content_type in {
        "audio/mpeg",
        "audio/mp3",
    }:
        suffix = ".mp3"

    elif content_type == "audio/ogg":
        suffix = ".ogg"

    elif content_type == "audio/flac":
        suffix = ".flac"

    elif content_type == "audio/mp4":
        suffix = ".m4a"

    else:
        suffix = ".webm"

    temp_path = None

    try:
        with tempfile.NamedTemporaryFile(
            suffix=suffix,
            delete=False,
        ) as temp_file:
            temp_file.write(data)
            temp_path = temp_file.name

        result = await run_in_threadpool(
            transcribe_audio_file,
            temp_path,
            None if language == "auto" else language,
        )

        if not result["text"]:
            raise HTTPException(
                status_code=422,
                detail=(
                    "No speech was detected. "
                    "Please speak clearly and try again."
                ),
            )

        return {
            "success": True,
            **result,
        }

    except HTTPException:
        raise

    except Exception as exc:
        logger.exception(
            "Speech recognition failed."
        )

        raise HTTPException(
            status_code=500,
            detail=(
                "Speech recognition failed. "
                "Check the backend logs and audio format."
            ),
        ) from exc

    finally:
        if temp_path and Path(temp_path).exists():
            try:
                os.remove(temp_path)

            except OSError:
                logger.warning(
                    "Could not delete temporary audio file."
                )

        await audio.close()



# ==================================================
# TEXT-TO-SPEECH
# POST /api/voice/speak
# ==================================================

@router.post("/speak")
async def generate_speech(
    request: SpeechRequest,
):
    text = request.text.strip()

    if not text:
        raise HTTPException(
            status_code=400,
            detail="Text cannot be empty.",
        )

    cleaned_text = clean_text_for_speech(text)

    if not cleaned_text:
        raise HTTPException(
            status_code=400,
            detail=(
                "No readable text available "
                "for speech generation."
            ),
        )

    voice = VOICE_OPTIONS[
        request.language
    ][request.gender]

    MAX_ATTEMPTS = 3
    audio_data = bytearray()
    last_error = None

    logger.info(
        "Generating speech. Voice: %s, original length: %s, cleaned length: %s",
        voice,
        len(text),
        len(cleaned_text),
    )

    for attempt in range(1, MAX_ATTEMPTS + 1):

        try:
            # Create a fresh connection for each attempt.
            communicator = edge_tts.Communicate(
                text=cleaned_text,
                voice=voice,
            )

            # Never reuse partially received audio.
            audio_data = bytearray()

            async for chunk in communicator.stream():

                if chunk.get("type") == "audio":
                    audio_chunk = chunk.get("data")

                    if isinstance(audio_chunk, bytes):
                        audio_data.extend(audio_chunk)

            if not audio_data:
                raise RuntimeError(
                    "The speech service returned no audio."
                )

            logger.info(
                "Speech generated successfully on attempt %s. Audio size: %s bytes",
                attempt,
                len(audio_data),
            )

            return StreamingResponse(
                iter([bytes(audio_data)]),
                media_type="audio/mpeg",
                headers={
                    "Content-Disposition": (
                        'inline; filename="sankat-mitra-voice.mp3"'
                    ),
                    "Cache-Control": "no-store",
                },
            )

        except Exception as exc:
            last_error = exc

            logger.warning(
                "Edge TTS attempt %s/%s failed: %s: %s",
                attempt,
                MAX_ATTEMPTS,
                type(exc).__name__,
                str(exc),
            )

            if attempt < MAX_ATTEMPTS:
                # Wait before reconnecting.
                await asyncio.sleep(1.5 * attempt)

    logger.error(
        "Speech synthesis failed after %s attempts.",
        MAX_ATTEMPTS,
        exc_info=(
            type(last_error),
            last_error,
            last_error.__traceback__,
        ) if last_error else None,
    )

    raise HTTPException(
        status_code=502,
        detail=(
            "Speech synthesis is temporarily unavailable. "
            "Please try again in a few seconds."
        ),
    ) from last_error
