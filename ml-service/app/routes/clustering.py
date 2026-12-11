from __future__ import annotations

from collections import Counter

from fastapi import APIRouter, Depends, Header, HTTPException, Request, status

from app.config import ML_API_KEY
from app.schemas.clustering_schema import (
    BatchClusteringRequest,
    BatchClusteringResponse,
    ClusteringPredictionResponse,
    ClusteringStatusResponse,
    ModelInfoResponse,
    ProductClusteringInput,
)
from app.services.clustering_service import (
    StockClusteringPredictor,
    get_clustering_status,
    get_model_info,
    get_predictor,
)


def verify_api_key(x_api_key: str | None = Header(default=None, alias="X-API-Key")) -> None:
    """Enforce X-API-Key only when ML_API_KEY is configured."""
    if ML_API_KEY and x_api_key != ML_API_KEY:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="API key tidak valid atau tidak ditemukan.",
        )


def _resolve_predictor(request: Request) -> StockClusteringPredictor:
    predictor = getattr(request.app.state, "predictor", None)
    return predictor or get_predictor()


router = APIRouter(
    prefix="/api/v1/clustering",
    tags=["Clustering"],
    dependencies=[Depends(verify_api_key)],
)


@router.get("/status", response_model=ClusteringStatusResponse)
def clustering_status(request: Request):
    return get_clustering_status(_resolve_predictor(request))


@router.get("/model-info", response_model=ModelInfoResponse)
def model_info(request: Request):
    return get_model_info(_resolve_predictor(request))


@router.post("/predict", response_model=ClusteringPredictionResponse)
def predict_single(payload: ProductClusteringInput, request: Request):
    predictor = _resolve_predictor(request)
    return predictor.predict_one(payload.model_dump())


@router.post("/predict-batch", response_model=BatchClusteringResponse)
def predict_batch(payload: BatchClusteringRequest, request: Request):
    predictor = _resolve_predictor(request)
    records = [item.model_dump() for item in payload.products]
    predictions = predictor.predict_many(records)
    counts = Counter(p["risk_category"] for p in predictions)
    return {
        "total": len(predictions),
        "summary": dict(counts),
        "predictions": predictions,
        "model_version": predictor.version,
    }
