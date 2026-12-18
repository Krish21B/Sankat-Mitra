
import os
from datetime import datetime, timedelta, timezone

import jwt
from jwt.exceptions import InvalidTokenError
from pwdlib import PasswordHash

# Importing config ensures the project-root .env is loaded.
from backend.app.config import PROJECT_ROOT


JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")

# Only explicitly approved signing algorithms are accepted.
ALLOWED_JWT_ALGORITHMS = {"HS256"}

if (
    not JWT_SECRET_KEY
    or JWT_SECRET_KEY == "change_this_secret"
    or len(JWT_SECRET_KEY) < 32
):
    raise RuntimeError(
        "Set a secure JWT_SECRET_KEY of at least 32 characters "
        "in the project-root .env file."
    )

if JWT_ALGORITHM not in ALLOWED_JWT_ALGORITHMS:
    raise RuntimeError(
        "Unsupported JWT_ALGORITHM. "
        "Currently supported algorithm: HS256."
    )


password_hasher = PasswordHash.recommended()


def hash_password(password: str) -> str:
    return password_hasher.hash(password)


def verify_password(
    password: str,
    password_hash: str,
) -> bool:
    return password_hasher.verify(
        password,
        password_hash,
    )


def create_access_token(
    subject: str,
    expires_minutes: int = 30,
    token_version: int = 0,
) -> str:

    if expires_minutes <= 0 or expires_minutes > 60 * 24 * 30:
        raise ValueError("Invalid access-token lifetime.")

    if (
        isinstance(token_version, bool)
        or not isinstance(token_version, int)
        or token_version < 0
    ):
        raise ValueError("Invalid token version.")

    if not isinstance(subject, str) or not subject.isdigit():
        raise ValueError("Invalid token subject.")

    now = datetime.now(timezone.utc)

    payload = {
        "sub": subject,
        "iat": now,
        "exp": now + timedelta(minutes=expires_minutes),
        "ver": token_version,
    }

    return jwt.encode(
        payload,
        JWT_SECRET_KEY,
        algorithm=JWT_ALGORITHM,
    )


def verify_access_token(token: str) -> dict:

    payload = jwt.decode(
        token,
        JWT_SECRET_KEY,
        algorithms=[JWT_ALGORITHM],
        options={
            "require": ["sub", "iat", "exp", "ver"],
        },
        leeway=0,
    )

    subject = payload.get("sub")

    if not isinstance(subject, str) or not subject.isdigit():
        raise InvalidTokenError("Invalid token subject.")

    issued_at = payload.get("iat")
    expires_at = payload.get("exp")

    if (
        not isinstance(issued_at, (int, float))
        or isinstance(issued_at, bool)
        or not isinstance(expires_at, (int, float))
        or isinstance(expires_at, bool)
        or expires_at <= issued_at
        or expires_at - issued_at > 60 * 24 * 30 * 60
    ):
        raise InvalidTokenError("Invalid token lifetime.")

    token_version = payload.get("ver")

    if (
        isinstance(token_version, bool)
        or not isinstance(token_version, int)
        or token_version < 0
    ):
        raise InvalidTokenError("Invalid token version.")

    return payload