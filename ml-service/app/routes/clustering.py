
from fastapi import APIRouter
from app.services.clustering_service import get_clustering_status

router = APIRouter(
    prefix="/api/v1/clustering",
    tags=["Clustering"]
)


@router.get("/status")
def clustering_status():
    return get_clustering_status()
