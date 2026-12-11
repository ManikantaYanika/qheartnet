"""Per-user prediction history in Supabase (PostgREST over HTTPS).

Requests are made as the signed-in user (their access token plus the public
key), so Supabase row-level security limits every read, insert and delete to
that user's own rows. Stored: user id, clinical values, optional patient name,
model output and model version. If Supabase is not configured, predictions still
work and history endpoints report that storage is disabled.
"""

import httpx

from . import settings


class HistoryUnavailable(RuntimeError):
    pass


def enabled() -> bool:
    return bool(settings.SUPABASE_URL and settings.SUPABASE_PUBLIC_KEY)


def _headers(token: str, extra: dict | None = None) -> dict:
    return {"apikey": settings.SUPABASE_PUBLIC_KEY, "Authorization": f"Bearer {token}",
            "Content-Type": "application/json", **(extra or {})}


def _url() -> str:
    return f"{settings.SUPABASE_URL}/rest/v1/{settings.SUPABASE_TABLE}"


async def save(user_id: str | None, token: str | None, inputs: dict, result: dict, label: str | None = None) -> str | None:
    if not enabled() or not user_id or not token:
        return None
    row = {"user_id": user_id, "inputs": inputs, "prediction": result["prediction"], "score": result["score"],
           "model_version": result["model_version"], "label": label}
    try:
        async with httpx.AsyncClient(timeout=8) as client:
            r = await client.post(_url(), json=row, headers=_headers(token, {"Prefer": "return=representation"}))
            r.raise_for_status()
            return r.json()[0]["id"]
    except (httpx.HTTPError, KeyError, IndexError):
        # A storage failure must never block a prediction.
        return None


async def recent(user_id: str | None, token: str | None, limit: int) -> list[dict]:
    if not enabled() or not user_id or not token:
        raise HistoryUnavailable("Prediction history storage is not configured")
    params = {"select": "id,created_at,prediction,score,model_version,inputs,label",
              "user_id": f"eq.{user_id}", "order": "created_at.desc", "limit": str(limit)}
    try:
        async with httpx.AsyncClient(timeout=8) as client:
            r = await client.get(_url(), params=params, headers=_headers(token))
            r.raise_for_status()
            return r.json()
    except httpx.HTTPError as e:
        raise HistoryUnavailable("Could not reach prediction history storage") from e


async def delete(user_id: str | None, token: str | None, record_id: str) -> bool:
    """Delete one of the user's own predictions. Returns False if it did not exist."""
    if not enabled() or not user_id or not token:
        raise HistoryUnavailable("Prediction history storage is not configured")
    params = {"id": f"eq.{record_id}", "user_id": f"eq.{user_id}"}
    try:
        async with httpx.AsyncClient(timeout=8) as client:
            r = await client.delete(_url(), params=params, headers=_headers(token, {"Prefer": "return=representation"}))
            r.raise_for_status()
            return len(r.json()) > 0
    except httpx.HTTPError as e:
        raise HistoryUnavailable("Could not reach prediction history storage") from e
