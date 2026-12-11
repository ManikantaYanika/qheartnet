"""QHeartNet API."""

import time
from uuid import UUID

from fastapi import Depends, FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from starlette.concurrency import run_in_threadpool

from . import history, settings
from .auth import CurrentUser, auth_enabled, current_user
from .model_service import ModelNotReady, service
from .schemas import HistoryItem, PatientInput, PredictionResponse
from qheartnet_ml.config import FEATURE_INFO, FEATURES  # noqa: E402  (path set by settings)

app = FastAPI(title="QHeartNet API", version="1.0.0",
              description="Hybrid Quantum CNN with optimized qubit selection for heart-failure outcome prediction")

app.add_middleware(CORSMiddleware, allow_origins=settings.ALLOWED_ORIGINS,
                   allow_methods=["GET", "POST", "DELETE"], allow_headers=["Content-Type", "Authorization"])


@app.exception_handler(ModelNotReady)
async def model_not_ready(_: Request, exc: ModelNotReady):
    return JSONResponse(status_code=503, content={"detail": str(exc), "code": "model_not_ready"})


@app.get("/api/health")
def health():
    return {"status": "ok", "model_ready": service.is_ready(), "history_enabled": history.enabled(),
            "auth_enabled": auth_enabled()}


@app.get("/api/features")
def features():
    """Form metadata for the prediction page, in model input order."""
    return [{"name": f, **FEATURE_INFO[f]} for f in FEATURES]


@app.get("/api/dataset/stats")
def dataset_stats():
    return service.dataset_stats


@app.get("/api/model/metrics")
def model_metrics():
    return service.metrics


@app.get("/api/model/architecture")
def model_architecture():
    return service.architecture


@app.get("/api/model/circuit.png")
def circuit_image():
    path = settings.ARTIFACTS_DIR / "circuit.png"
    if not path.exists():
        raise ModelNotReady("Circuit image not generated yet")
    return FileResponse(path, media_type="image/png")


@app.post("/api/predict", response_model=PredictionResponse)
async def predict(patient: PatientInput, save: bool = Query(True, description="False = live preview, not stored"),
                  label: str | None = Query(None, max_length=80, description="Patient name or case label, stored only in the signed-in user's own history."),
                  user: CurrentUser | None = Depends(current_user)):
    values = patient.model_dump()
    started = time.perf_counter()
    result = await run_in_threadpool(service.predict, values)
    result["inference_ms"] = round((time.perf_counter() - started) * 1000, 1)
    result["record_id"] = await history.save(user.id if user else None, user.token if user else None, values, result, (label or "").strip() or None) if save else None
    return result


@app.get("/api/predictions", response_model=list[HistoryItem])
async def prediction_history(limit: int = Query(10, ge=1, le=500),
                             user: CurrentUser | None = Depends(current_user)):
    try:
        return await history.recent(user.id if user else None, user.token if user else None, limit)
    except history.HistoryUnavailable as e:
        raise HTTPException(status_code=503, detail=str(e)) from e


@app.delete("/api/predictions/{record_id}", status_code=204)
async def delete_prediction(record_id: UUID, user: CurrentUser | None = Depends(current_user)):
    try:
        deleted = await history.delete(user.id if user else None, user.token if user else None, str(record_id))
    except history.HistoryUnavailable as e:
        raise HTTPException(status_code=503, detail=str(e)) from e
    if not deleted:
        raise HTTPException(status_code=404, detail="Prediction not found")
