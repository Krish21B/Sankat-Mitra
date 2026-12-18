
import hashlib
import logging
import secrets

from datetime import datetime, timedelta, timezone

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Request,
    status,
)

from fastapi.security import (
    HTTPAuthorizationCredentials,
    HTTPBearer,
)

from jwt.exceptions import InvalidTokenError

from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.database import get_db

from backend.app.models.user import User
from backend.app.models.password_reset_token import PasswordResetToken

from backend.app.schemas.auth import (
    RegisterRequest,
    LoginRequest,
    LoginResponse,
    UserResponse,
    ForgotPasswordRequest,
    ResetPasswordRequest,
)

from backend.app.core.rate_limit import limiter
from backend.app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
    verify_access_token,
)

from backend.app.core.email import send_password_reset_email

from backend.app.config import FRONTEND_URL


logger = logging.getLogger(__name__)


router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"],
)

bearer_scheme = HTTPBearer(auto_error=False)


# ==================================================
# REGISTER
# POST /api/auth/register
# ==================================================

@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
@limiter.limit("5/hour")
async def register_user(
    request: Request,
    payload: RegisterRequest,
    db: AsyncSession = Depends(get_db),
):
    email = payload.email.lower().strip()

    existing_user = await db.scalar(
        select(User).where(User.email == email)
    )

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        full_name=payload.full_name,
        email=email,
        phone=payload.phone,
        password_hash=hash_password(payload.password),
        role="user",
    )

    db.add(user)

    try:
        await db.commit()
        await db.refresh(user)

    except IntegrityError:
        await db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    return user


# ==================================================
# LOGIN
# POST /api/auth/login
# ==================================================

@router.post(
    "/login",
    response_model=LoginResponse,
)
@limiter.limit("5/minute")
async def login_user(
    request: Request,
    payload: LoginRequest,
    db: AsyncSession = Depends(get_db),
):
    email = payload.email.lower().strip()

    user = await db.scalar(
        select(User).where(User.email == email)
    )

    if (
        not user
        or not verify_password(
            payload.password,
            user.password_hash,
        )
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account is currently disabled.",
        )

    # Remember Me uses a longer-lived token.
    token_lifetime = (
        60 * 24 * 30 if payload.remember_me else 30
    )

    access_token = create_access_token(
        subject=str(user.id),
        expires_minutes=token_lifetime,
        token_version=user.token_version,
    )

    return LoginResponse(
        access_token=access_token,
        token_type="bearer",
        user=user,
    )


# ==================================================
# GET CURRENT USER FROM ACCESS TOKEN
# ==================================================

async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(
        bearer_scheme
    ),
    db: AsyncSession = Depends(get_db),
):
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        payload = verify_access_token(
            credentials.credentials
        )

        user_id = int(payload.get("sub"))

    except (
        InvalidTokenError,
        TypeError,
        ValueError,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired access token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user = await db.scalar(
        select(User).where(User.id == user_id)
    )

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account not found.",
        )

    if payload.get("ver", 0) != user.token_version:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired. Please log in again.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account is currently disabled.",
        )

    return user


# ==================================================
# ADMINISTRATOR AUTHORIZATION
# ==================================================

async def get_current_admin(
    current_user: User = Depends(get_current_user),
):
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator access required.",
        )

    return current_user


# ==================================================
# GET CURRENT USER PROFILE
# GET /api/auth/me
# ==================================================

@router.get(
    "/me",
    response_model=UserResponse,
)
async def get_my_profile(
    current_user: User = Depends(get_current_user),
):
    return current_user


# ==================================================
# FORGOT PASSWORD
# POST /api/auth/forgot-password
# ==================================================

@router.post(
    "/forgot-password",
)
@limiter.limit("3/hour")
async def forgot_password(
    request: Request,
    payload: ForgotPasswordRequest,
    db: AsyncSession = Depends(get_db),
):
    generic_response = {
        "message": (
            "If an account exists with this email, "
            "a password reset link will be sent."
        )
    }

    email = payload.email.lower().strip()

    user = await db.scalar(
        select(User).where(User.email == email)
    )

    # Do not reveal whether an email is registered.
    if not user or not user.is_active:
        return generic_response

    now = datetime.now(timezone.utc)

    # Invalidate previously issued unused tokens.
    await db.execute(
        update(PasswordResetToken)
        .where(
            PasswordResetToken.user_id == user.id,
            PasswordResetToken.used_at.is_(None),
        )
        .values(used_at=now)
    )

    # Generate a cryptographically secure reset token.
    raw_token = secrets.token_urlsafe(32)

    # Store only the SHA-256 hash.
    token_hash = hashlib.sha256(
        raw_token.encode("utf-8")
    ).hexdigest()

    reset_record = PasswordResetToken(
        user_id=user.id,
        token_hash=token_hash,
        expires_at=now + timedelta(minutes=15),
    )

    db.add(reset_record)

    try:
        await db.commit()

    except Exception:
        await db.rollback()

        logger.exception(
            "Could not create password reset token."
        )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to process the password reset request.",
        )

    # Construct the frontend reset link.
    reset_url = (
        f"{FRONTEND_URL}/reset-password"
        f"#token={raw_token}"
    )

    # Send the reset email.
    try:
        email_sent = await send_password_reset_email(
            to_email=user.email,
            full_name=user.full_name,
            reset_url=reset_url,
        )

    except Exception:
        email_sent = False

        logger.exception(
            "Password reset email delivery failed."
        )

    # Do not leave a usable token if email delivery fails.
    if not email_sent:
        try:
            await db.execute(
                update(PasswordResetToken)
                .where(
                    PasswordResetToken.id == reset_record.id,
                    PasswordResetToken.used_at.is_(None),
                )
                .values(
                    used_at=datetime.now(timezone.utc)
                )
            )

            await db.commit()

        except Exception:
            await db.rollback()

            logger.exception(
                "Could not invalidate undelivered reset token."
            )

    return generic_response


# ==================================================
# RESET PASSWORD
# POST /api/auth/reset-password
# ==================================================

@router.post(
    "/reset-password",
)
@limiter.limit("5/hour")
async def reset_password(
    request: Request,
    payload: ResetPasswordRequest,
    db: AsyncSession = Depends(get_db),
):
    now = datetime.now(timezone.utc)

    # Hash the supplied token before database lookup.
    token_hash = hashlib.sha256(
        payload.token.encode("utf-8")
    ).hexdigest()

    # Lock the token row to prevent concurrent reuse.
    reset_record = await db.scalar(
        select(PasswordResetToken)
        .where(
            PasswordResetToken.token_hash == token_hash
        )
        .with_for_update()
    )

    if not reset_record:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired password reset link.",
        )

    if reset_record.used_at is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired password reset link.",
        )

    if reset_record.expires_at <= now:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired password reset link.",
        )

    user = await db.get(
        User,
        reset_record.user_id,
    )

    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired password reset link.",
        )

    # Replace the existing password using Argon2.
    user.password_hash = hash_password(
        payload.new_password
    )
    # Revoke all previously issued access tokens.
    user.token_version += 1

    # Mark this reset token as used.
    reset_record.used_at = now

    # Invalidate every other outstanding reset token
    # belonging to this user.
    await db.execute(
        update(PasswordResetToken)
        .where(
            PasswordResetToken.user_id == user.id,
            PasswordResetToken.id != reset_record.id,
            PasswordResetToken.used_at.is_(None),
        )
        .values(used_at=now)
    )

    try:
        await db.commit()

    except Exception:
        await db.rollback()

        logger.exception(
            "Password reset transaction failed."
        )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to reset password. Please try again.",
        )

    return {
        "message": "Your password has been reset successfully."
    }
