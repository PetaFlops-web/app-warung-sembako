from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field

from app.config import PHYSICAL_VALUE


class ClusteringStatusResponse(BaseModel):
    service: str
    algorithm: str
    model_loaded: bool
    status: str
    message: str
    model_version: str | None = None
    n_clusters: int | None = None


class ProductClusteringInput(BaseModel):
    product_id: str | None = Field(
        default=None,
        description="Optional product identifier (UUID or SKU)",
    )
    jumlah_stok: float | None = Field(
        default=None,
        description="Current physical stock quantity (>= 0)",
    )
    batas_minimum: float | None = Field(
        default=None,
        description="Minimum stock threshold (> 0)",
    )
    jenis_pengelolaan: Literal["fisik", "non_fisik"] = Field(
        default=PHYSICAL_VALUE,
        description="'fisik' for physical goods; non-physical items return 'Tidak Berlaku'",
    )


class BatchClusteringRequest(BaseModel):
    products: list[ProductClusteringInput] = Field(
        ...,
        min_length=1,
        max_length=1000,
        description="List of products to cluster",
    )


class ClusteringFeatures(BaseModel):
    rasio_stok_minimum: float
    selisih_stok: float


class ClusteringPredictionResponse(BaseModel):
    product_id: str | None = None
    cluster_id: int | None = None
    risk_category: str
    recommendation: str
    features: ClusteringFeatures | None = None
    distance_to_centroid: float | None = None
    outside_training_range: bool | None = None
    model_version: str


class BatchClusteringResponse(BaseModel):
    total: int
    summary: dict[str, int]
    predictions: list[ClusteringPredictionResponse]
    model_version: str


class ModelInfoResponse(BaseModel):
    model_name: str
    model_version: str
    algorithm: str
    n_clusters: int
    input_features: list[str]
    model_features: list[str]
    cluster_mapping: dict[str, str]
    recommendations: dict[str, str]
    distance_thresholds: dict[str, float]
    metadata: dict[str, Any]
