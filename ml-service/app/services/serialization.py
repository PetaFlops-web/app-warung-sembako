from __future__ import annotations

import json
import sys
import types
from pathlib import Path
from typing import Any

import joblib

from app.services import features as clustering_features

_REQUIRED_ARTIFACT_KEYS = {
    "preprocessor",
    "model",
    "feature_names",
    "model_features",
    "cluster_mapping",
    "recommendations",
    "version",
}


def register_legacy_feature_module() -> None:
    """Register stock_clustering.features in sys.modules for unpickling."""
    if "stock_clustering" not in sys.modules:
        pkg = types.ModuleType("stock_clustering")
        pkg.__path__ = []  # mark as package
        sys.modules["stock_clustering"] = pkg

    if "stock_clustering.features" not in sys.modules:
        mod = types.ModuleType("stock_clustering.features")
        mod.compute_stock_features = clustering_features.compute_stock_features
        mod.feature_names_out = clustering_features.feature_names_out
        sys.modules["stock_clustering.features"] = mod
        setattr(sys.modules["stock_clustering"], "features", mod)


def load_artifact(model_path: Path | str) -> dict[str, Any]:
    """Load the serialized clustering model bundle from disk."""
    path = Path(model_path)
    if not path.is_file():
        raise FileNotFoundError(f"Model artifact not found: {path}")

    register_legacy_feature_module()
    artifact = joblib.load(path)
    if not isinstance(artifact, dict):
        raise ValueError(f"Invalid model artifact format in {path}: expected dict")

    missing = _REQUIRED_ARTIFACT_KEYS - set(artifact.keys())
    if missing:
        raise ValueError(f"Model artifact missing required keys: {sorted(missing)}")
    return artifact


def load_metadata(metadata_path: Path | str) -> dict[str, Any]:
    """Load the required JSON model metadata file."""
    path = Path(metadata_path)
    if not path.is_file():
        raise FileNotFoundError(f"Model metadata not found: {path}")
    with path.open("r", encoding="utf-8") as fh:
        metadata = json.load(fh)
    if not isinstance(metadata, dict):
        raise ValueError(f"Invalid model metadata format in {path}: expected object")
    return metadata
