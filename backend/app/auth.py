"""Supabase Auth verification for protected endpoints.

The browser sends the user's Supabase access token as a Bearer token. The API
asks Supabase Auth who that token belongs to. When Supabase is not configured
(local development), protected endpoints run without a user.
"""

from dataclasses import dataclass

import httpx
from fastapi import Header, HTTPException

from . import settings


@dataclass(frozen=True)
class CurrentUser:
    id: str
    email: str | None
    token: str  # the user's own access token, used for row-level-secured history calls


def auth_enabled() -> bool:
    return bool(settings.SUPABASE_URL and settings.SUPABASE_PUBLIC_KEY)


async def current_user(authorization: str | None = Header(default=None)) -> CurrentUser | None:
    if not auth_enabled():
        return None
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Sign in to use this feature.")
    token = authorization.split(" ", 1)[1].strip()
    try:
        async with httpx.AsyncClient(timeout=8) as client:
            r = await client.get(
                f"{settings.SUPABASE_URL}/auth/v1/user",
                headers={"apikey": settings.SUPABASE_PUBLIC_KEY, "Authorization": f"Bearer {token}"},
            )
    except httpx.HTTPError as e:
        raise HTTPException(status_code=503, detail="Could not reach the authentication service.") from e
    if r.status_code != 200:
        raise HTTPException(status_code=401, detail="Your session has expired. Please sign in again.")
    body = r.json()
    return CurrentUser(id=body["id"], email=body.get("email"), token=token)
