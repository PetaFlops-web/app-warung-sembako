from __future__ import annotations

from pathlib import Path
from typing import Any, Iterable

import numpy as np
import pandas as pd

from app.config import METADATA_PATH, MODEL_PATH, PHYSICAL_VALUE
from app.services.serialization import load_artifact, load_metadata


class InputValidationError(ValueError):
    """Raised when the product payload is incomplete or invalid."""

    def __init__(self, message: str, field: str | None = None):
        super().__init__(message)
        self.field = field or "message"


class StockClusteringPredictor:
    """Loads the clustering artifact once and serves stock risk predictions."""

    def __init__(
        self,
        model_path: Path | str = MODEL_PATH,
        metadata_path: Path | str = METADATA_PATH,
    ):
        self.model_path = Path(model_path)
        self.metadata_path = Path(metadata_path)
        a = load_artifact(self.model_path)
        self.metadata: dict[str, Any] = load_metadata(self.metadata_path)
        self.preprocessor = a["preprocessor"]
        self.model = a["model"]
        self.feature_names: list[str] = a["feature_names"]
        self.model_features: list[str] = a["model_features"]
        self.cluster_mapping: dict[int, str] = {int(k): v for k, v in a["cluster_mapping"].items()}
        self.recommendations: dict[str, str] = a["recommendations"]
        self.distance_thresholds: dict[int, float] = {
            int(k): float(v) for k, v in a.get("distance_thresholds", {}).items()
        }
        self.version: str = a["version"]

    # ---------- validation ----------
    def _validate(self, record: dict[str, Any]) -> list[float]:
        missing = [f for f in self.feature_names if record.get(f) is None]
        if missing:
            raise InputValidationError(
                f"Fitur wajib tidak lengkap: {missing}",
                field=missing[0],
            )
        values: list[float] = []
        for f in self.feature_names:  # enforce training order
            try:
                v = float(record[f])
            except (TypeError, ValueError):
                raise InputValidationError(f"'{f}' harus berupa angka", field=f) from None
            if not np.isfinite(v):
                raise InputValidationError(f"'{f}' harus bernilai hingga", field=f)
            values.append(v)

        stok, minimum = values
        if stok < 0:
            raise InputValidationError("'jumlah_stok' tidak boleh negatif", field="jumlah_stok")
        if minimum <= 0:
            raise InputValidationError("'batas_minimum' harus lebih dari 0", field="batas_minimum")
        return values

    # ---------- prediction ----------
    def predict_many(self, records: Iterable[dict[str, Any]]) -> list[dict[str, Any]]:
        records = list(records)
        results: list[dict[str, Any] | None] = [None] * len(records)
        rows: list[list[float]] = []
        idx: list[int] = []

        for i, r in enumerate(records):
            mgmt = r.get("jenis_pengelolaan") or PHYSICAL_VALUE
            if mgmt != PHYSICAL_VALUE:
                results[i] = {
                    "product_id": r.get("product_id"),
                    "cluster_id": None,
                    "risk_category": "Tidak Berlaku",
                    "recommendation": (
                        "Produk non-fisik (mis. pulsa/token) tidak memiliki stok fisik; "
                        "tidak diklasterkan."
                    ),
                    "features": None,
                    "distance_to_centroid": None,
                    "outside_training_range": None,
                    "model_version": self.version,
                }
                continue
            rows.append(self._validate(r))
            idx.append(i)

        if rows:
            X_raw = pd.DataFrame(rows, columns=self.feature_names)
            X = self.preprocessor.transform(X_raw)  # no fit here
            labels = self.model.predict(X)  # no fit here
            dists = self.model.transform(X)[np.arange(len(X)), labels]
            engineered = self.preprocessor.named_steps["feature_engineering"].transform(X_raw)

            for j, i in enumerate(idx):
                cid = int(labels[j])
                risk = self.cluster_mapping[cid]
                thr = self.distance_thresholds.get(cid)
                results[i] = {
                    "product_id": records[i].get("product_id"),
                    "cluster_id": cid,
                    "risk_category": risk,
                    "recommendation": self.recommendations[risk],
                    "features": {
                        n: round(float(v), 4) for n, v in zip(self.model_features, engineered[j])
                    },
                    "distance_to_centroid": round(float(dists[j]), 4),
                    "outside_training_range": bool(thr is not None and dists[j] > thr),
                    "model_version": self.version,
                }
        return results  # type: ignore[return-value]

    def predict_one(self, record: dict[str, Any]) -> dict[str, Any]:
        return self.predict_many([record])[0]


_default_predictor: StockClusteringPredictor | None = None


def set_predictor(predictor: StockClusteringPredictor | None) -> None:
    """Register the process-wide predictor instance."""
    global _default_predictor
    _default_predictor = predictor


def get_predictor(
    model_path: Path | str = MODEL_PATH,
    metadata_path: Path | str = METADATA_PATH,
) -> StockClusteringPredictor:
    """Process-wide singleton so the .pkl is loaded only once."""
    global _default_predictor
    if _default_predictor is None:
        _default_predictor = StockClusteringPredictor(model_path, metadata_path)
    return _default_predictor


def predict_clustering(input_data: dict[str, Any] | Iterable[dict[str, Any]]):
    """Predict cluster and stock risk category for new product data."""
    p = get_predictor()
    if isinstance(input_data, dict):
        return p.predict_one(input_data)
    return p.predict_many(input_data)


def get_clustering_status(predictor: StockClusteringPredictor | None = None) -> dict[str, Any]:
    """Return operational status of the clustering service and loaded model."""
    p = predictor or get_predictor()
    return {
        "service": "clustering",
        "algorithm": p.metadata.get("algorithm", "K-Means"),
        "model_loaded": True,
        "status": "ready",
        "message": "Clustering model is loaded and ready for inference.",
        "model_version": p.version,
        "n_clusters": len(p.cluster_mapping),
    }


def get_model_info(predictor: StockClusteringPredictor | None = None) -> dict[str, Any]:
    """Return metadata and runtime configuration for the loaded clustering model."""
    p = predictor or get_predictor()
    return {
        "model_name": p.metadata.get("model_name", "warung_stock_risk_kmeans"),
        "model_version": p.version,
        "algorithm": p.metadata.get("algorithm", "KMeans (scikit-learn)"),
        "n_clusters": len(p.cluster_mapping),
        "input_features": p.feature_names,
        "model_features": p.model_features,
        "cluster_mapping": {str(k): v for k, v in p.cluster_mapping.items()},
        "recommendations": p.recommendations,
        "distance_thresholds": {str(k): v for k, v in p.distance_thresholds.items()},
        "metadata": p.metadata,
    }
