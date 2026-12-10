import asyncio
import os
from typing import Any
import httpx


class ZapierNotConfiguredError(Exception):
    pass


async def send_batch_to_zapier(
    batch: list[dict[str, Any]],
    job_id: str,
    run_id: str,
    batch_index: int,
    total_batches: int,
) -> dict[str, Any]:
    """
    Send a complaint batch to the configured Zapier Catch Hook.
    Zapier Catch Hooks acknowledge receipt asynchronously (e.g. HTTP 200)
    and do not return completed Gemini results in the immediate response.
    """
    webhook_url = os.getenv("ZAPIER_WEBHOOK_URL", "").strip()
    if not webhook_url:
        raise ZapierNotConfiguredError(
            "ZAPIER_WEBHOOK_URL is not configured in backend/.env. "
            "Add your Zapier Catch Hook URL to dispatch complaints to Zapier."
        )

    timeout_seconds = float(os.getenv("REQUEST_TIMEOUT_SECONDS", "60"))
    public_callback_base = os.getenv("PUBLIC_CALLBACK_URL", "").strip().rstrip("/")
    callback_url = (
        f"{public_callback_base}/api/webhooks/zapier-results"
        if public_callback_base
        else None
    )

    payload: dict[str, Any] = {
        "job_id": job_id,
        "run_id": run_id,
        "batch_index": batch_index,
        "total_batches": total_batches,
        "complaints": batch,
    }
    if callback_url:
        payload["callback_url"] = callback_url

    last_error: Exception | None = None
    for attempt in range(3):
        try:
            async with httpx.AsyncClient(timeout=timeout_seconds) as client:
                resp = await client.post(
                    webhook_url,
                    json=payload,
                    headers={"Content-Type": "application/json"},
                )
                if resp.status_code in (429, 502, 503, 504):
                    await asyncio.sleep(2 ** attempt)
                    continue
                resp.raise_for_status()
                try:
                    ack = resp.json()
                except ValueError:
                    ack = {"raw_text": resp.text}
                return {"status_code": resp.status_code, "ack": ack}
        except (httpx.TimeoutException, httpx.HTTPStatusError, httpx.RequestError) as exc:
            last_error = exc
            if attempt < 2:
                await asyncio.sleep(2 ** attempt)
            else:
                raise RuntimeError(f"Zapier Catch Hook request failed after 3 attempts: {exc}") from exc

    raise RuntimeError(f"Zapier Catch Hook request failed: {last_error}")
