
import html
import logging

import httpx

from backend.app.config import (
    BREVO_API_KEY,
    BREVO_SENDER_EMAIL,
    BREVO_SENDER_NAME,
)


logger = logging.getLogger(__name__)


BREVO_API_URL = "https://api.brevo.com/v3/smtp/email"


async def send_password_reset_email(
    to_email: str,
    full_name: str,
    reset_url: str,
) -> bool:
    """
    Send a password reset email using the Brevo API.

    Returns:
        True  - Email accepted by Brevo.
        False - Configuration or delivery error.
    """

    if not BREVO_API_KEY:
        logger.error("Brevo API key is not configured.")
        return False

    if not BREVO_SENDER_EMAIL:
        logger.error("Brevo sender email is not configured.")
        return False

    safe_name = html.escape(full_name)
    safe_url = html.escape(reset_url, quote=True)

    payload = {
        "sender": {
            "name": BREVO_SENDER_NAME,
            "email": BREVO_SENDER_EMAIL,
        },
        "to": [
            {
                "email": to_email,
                "name": full_name,
            }
        ],
        "subject": "Reset your Sankat-Mitra password",
        "htmlContent": f"""
            <div style="font-family: Arial, sans-serif;
                        max-width: 600px;
                        margin: auto;
                        padding: 24px;
                        color: #222;">

                <h2>Password Reset Request</h2>

                <p>Hello {safe_name},</p>

                <p>
                    We received a request to reset your
                    Sankat-Mitra account password.
                </p>

                <p>
                    Click the button below to choose a
                    new password.
                </p>

                <p style="margin: 30px 0;">
                    <a href="{safe_url}"
                       style="background-color: #dc2626;
                              color: white;
                              padding: 12px 22px;
                              text-decoration: none;
                              border-radius: 6px;
                              display: inline-block;">
                        Reset Password
                    </a>
                </p>

                <p>
                    This link expires in 15 minutes and
                    can only be used once.
                </p>

                <p>
                    If you did not request this reset,
                    you can safely ignore this email.
                </p>

                <p>
                    Regards,<br>
                    Sankat-Mitra Team
                </p>

            </div>
        """,
        "textContent": (
            f"Hello {full_name},\n\n"
            "We received a request to reset your "
            "Sankat-Mitra password.\n\n"
            f"Open this link to reset your password:\n{reset_url}\n\n"
            "This link expires in 15 minutes and can "
            "only be used once.\n\n"
            "If you did not request this reset, "
            "ignore this email.\n\n"
            "Sankat-Mitra Team"
        ),
    }

    headers = {
        "accept": "application/json",
        "api-key": BREVO_API_KEY,
        "content-type": "application/json",
    }

    try:
        async with httpx.AsyncClient(
            timeout=15.0
        ) as client:

            response = await client.post(
                BREVO_API_URL,
                json=payload,
                headers=headers,
            )

            response.raise_for_status()

        logger.info(
            "Password reset email accepted by Brevo."
        )

        return True

    except httpx.HTTPStatusError as exc:
        logger.error(
            "Brevo rejected password reset email. HTTP status: %s",
            exc.response.status_code,
        )
        return False

    except httpx.RequestError:
        logger.exception(
            "Could not connect to Brevo email service."
        )
        return False

    except Exception:
        logger.exception(
            "Unexpected password reset email error."
        )
        return False
