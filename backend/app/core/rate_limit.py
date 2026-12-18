from ipaddress import ip_address

from fastapi import Request
from slowapi import Limiter


def get_client_address(request: Request) -> str:
    """
    Trust CF-Connecting-IP only when the direct peer is loopback.
    The backend is bound to localhost and receives public traffic
    through Cloudflared and Caddy.
    """
    client = request.client

    if client is None:
        return "unknown"

    remote_address = client.host

    try:
        remote_ip = ip_address(remote_address)
    except ValueError:
        return remote_address

    if remote_ip.is_loopback:
        cloudflare_ip = request.headers.get("cf-connecting-ip")

        if cloudflare_ip:
            try:
                return str(ip_address(cloudflare_ip.strip()))
            except ValueError:
                pass

    return str(remote_ip)


# In-memory storage for the single-instance deployment.
# Counters reset when the application restarts.
limiter = Limiter(
    key_func=get_client_address,
    storage_uri="memory://",
)