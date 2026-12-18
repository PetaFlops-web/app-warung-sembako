import json

import pytest
from fastapi.testclient import TestClient

from app import main
from app.config import METADATA_PATH, MODEL_PATH
from app.services.clustering_service import StockClusteringPredictor


@pytest.fixture
def client():
    with TestClient(main.app) as test_client:
        yield test_client


def physical_product(**overrides):
    return {
        "product_id": "sku-001",
        "jumlah_stok": 4,
        "batas_minimum": 10,
        "jenis_pengelolaan": "fisik",
        **overrides,
    }


def test_root_health_and_clustering_status(client):
    root = client.get("/")
    health = client.get("/health")
    status = client.get("/api/v1/clustering/status")

    assert root.status_code == 200
    assert root.json()["model_loaded"] is True
    assert health.status_code == 200
    assert health.json()["model_loaded"] is True
    assert status.status_code == 200
    assert status.json()["model_version"] == "1.0.0"
    assert status.json()["n_clusters"] == 3


def test_single_prediction_matches_model_contract(client):
    response = client.post(
        "/api/v1/clustering/predict",
        json=physical_product(jumlah_stok=10, batas_minimum=10),
    )

    assert response.status_code == 200
    prediction = response.json()
    assert prediction["cluster_id"] == 2
    assert prediction["risk_category"] == "Kritis"
    assert prediction["features"] == {
        "rasio_stok_minimum": 1.0,
        "selisih_stok": 0.0,
    }
    assert prediction["model_version"] == "1.0.0"


@pytest.mark.parametrize(
    ("payload", "field"),
    [
        ({}, "jumlah_stok"),
        (physical_product(jumlah_stok=-1), "jumlah_stok"),
        (physical_product(batas_minimum=0), "batas_minimum"),
        (physical_product(jumlah_stok="banyak"), "jumlah_stok"),
        (physical_product(jenis_pengelolaan="fiski"), "jenis_pengelolaan"),
    ],
)
def test_invalid_single_prediction_returns_bad_request(client, payload, field):
    response = client.post("/api/v1/clustering/predict", json=payload)

    assert response.status_code == 400
    assert response.json()["code"] == "BAD_REQUEST"
    assert field in response.json()["errors"][0]


def test_non_physical_product_does_not_require_stock_values(client):
    response = client.post(
        "/api/v1/clustering/predict",
        json={
            "product_id": "pulsa-001",
            "jenis_pengelolaan": "non_fisik",
        },
    )

    assert response.status_code == 200
    assert response.json()["risk_category"] == "Tidak Berlaku"
    assert response.json()["cluster_id"] is None


def test_batch_prediction_returns_summary_and_preserves_order(client):
    response = client.post(
        "/api/v1/clustering/predict-batch",
        json={
            "products": [
                physical_product(product_id="sku-001"),
                {
                    "product_id": "pulsa-001",
                    "jenis_pengelolaan": "non_fisik",
                },
            ]
        },
    )

    assert response.status_code == 200
    result = response.json()
    assert result["total"] == 2
    assert result["summary"]["Tidak Berlaku"] == 1
    assert [item["product_id"] for item in result["predictions"]] == [
        "sku-001",
        "pulsa-001",
    ]


@pytest.mark.parametrize(
    "products",
    [
        [],
        [physical_product() for _ in range(1001)],
    ],
)
def test_invalid_batch_size_returns_bad_request(client, products):
    response = client.post(
        "/api/v1/clustering/predict-batch",
        json={"products": products},
    )

    assert response.status_code == 400
    assert response.json()["code"] == "BAD_REQUEST"


def test_large_extrapolation_is_marked_outside_training_range(client):
    response = client.post(
        "/api/v1/clustering/predict",
        json=physical_product(jumlah_stok=1000, batas_minimum=1),
    )

    assert response.status_code == 200
    assert response.json()["outside_training_range"] is True


def test_missing_model_aborts_application_startup(monkeypatch, tmp_path):
    monkeypatch.setattr(main, "MODEL_PATH", tmp_path / "missing.pkl")

    with pytest.raises(FileNotFoundError, match="Model artifact not found"):
        with TestClient(main.app):
            pass


def test_missing_or_mismatched_metadata_fails_model_loading(tmp_path):
    with pytest.raises(FileNotFoundError, match="Model metadata not found"):
        StockClusteringPredictor(MODEL_PATH, tmp_path / "missing.json")

    metadata = json.loads(METADATA_PATH.read_text(encoding="utf-8"))
    metadata["model_version"] = "0.0.0"
    mismatched_metadata = tmp_path / "metadata.json"
    mismatched_metadata.write_text(json.dumps(metadata), encoding="utf-8")

    with pytest.raises(ValueError, match="model_version"):
        StockClusteringPredictor(MODEL_PATH, mismatched_metadata)

    metadata["model_version"] = "1.0.0"
    metadata["cluster_interpretation"]["cluster_mapping"]["2"] = "Aman"
    mismatched_metadata.write_text(json.dumps(metadata), encoding="utf-8")

    with pytest.raises(ValueError, match="cluster_mapping"):
        StockClusteringPredictor(MODEL_PATH, mismatched_metadata)
