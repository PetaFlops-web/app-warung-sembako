from fastapi import APIRouter, Request

from app.services.clustering_service import get_predictor

router = APIRouter(tags=["Health"])


@router.get("/health")
def health_check(request: Request):
    predictor = getattr(request.app.state, "predictor", None) or get_predictor()
    return {
        "status": "ok",
        "service": "ml-service",
        "model_loaded": True,
        "model_version": predictor.version,
        "input_features": predictor.feature_names,
        "cluster_mapping": predictor.cluster_mapping,
    }
