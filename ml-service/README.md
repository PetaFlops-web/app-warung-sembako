# Warung Sembako ML Service

**Stock Risk Clustering Model — Warung Sembako Mbak Hesti**

## 1. Latar Belakang Permasalahan

Warung Sembako Mbak Hesti mengelola berbagai jenis produk dengan jumlah persediaan dan kebutuhan pengadaan yang berbeda-beda. Pemilik dan penjaga warung perlu memantau kondisi stok setiap produk agar dapat menentukan barang yang memerlukan perhatian dan merencanakan pengadaan kembali.

Namun, pemantauan persediaan secara manual dapat menyulitkan pengguna ketika mereka harus memeriksa banyak produk sekaligus. Pengguna juga memerlukan cara yang lebih sistematis untuk membedakan produk dengan kondisi persediaan yang masih aman, perlu diperhatikan, atau membutuhkan penanganan lebih lanjut.

Permasalahan tersebut mendorong pengembangan model Machine Learning yang dapat mengelompokkan kondisi persediaan berdasarkan jumlah stok dan batas minimum persediaan setiap produk.

## 2. Permasalahan yang Ingin Diselesaikan

Model ini berfokus pada permasalahan berikut:

1. **Kesulitan mengidentifikasi kondisi persediaan:** Pengguna perlu memeriksa kondisi stok setiap produk untuk mengetahui barang yang membutuhkan perhatian.
2. **Belum adanya pengelompokan risiko persediaan:** Pengguna membutuhkan klasifikasi yang konsisten untuk membedakan kondisi stok berdasarkan karakteristik persediaannya.
3. **Kesulitan menentukan prioritas pemantauan:** Pengguna memerlukan informasi yang membantu mereka memprioritaskan produk yang perlu diperiksa atau dipertimbangkan untuk pengadaan kembali.
4. **Kebutuhan analisis persediaan yang lebih sistematis:** Pengelola warung membutuhkan pendekatan berbasis data untuk mengelompokkan kondisi stok, bukan hanya mengandalkan pemeriksaan manual.

## 3. Solusi yang Dikembangkan

Untuk menjawab permasalahan tersebut, proyek ini mengembangkan model *unsupervised learning* menggunakan algoritma **K-Means Clustering**.

Model mengelompokkan produk berdasarkan karakteristik jumlah stok dan batas minimum persediaan. Model kemudian memetakan setiap kelompok ke dalam tiga kategori risiko agar pengguna lebih mudah memahami kondisi persediaan.

Model menghasilkan tiga kategori berikut:

| Kategori | Interpretasi |
|---|---|
| Kritis | Kelompok persediaan dengan karakteristik risiko yang membutuhkan perhatian lebih lanjut. |
| Waspada | Kelompok persediaan dengan karakteristik yang perlu dipantau. |
| Aman | Kelompok persediaan dengan karakteristik yang relatif lebih aman. |

Pengelompokan tersebut membantu pengguna mengenali kondisi persediaan dan menentukan prioritas pemeriksaan produk.

## 4. Tujuan Pengembangan Model

Proyek ini memiliki beberapa tujuan utama:

- Mengelompokkan kondisi persediaan produk secara otomatis menggunakan algoritma K-Means Clustering.
- Menghasilkan tiga kategori risiko persediaan yang mudah dipahami pengguna.
- Memanfaatkan jumlah stok dan batas minimum persediaan sebagai dasar analisis.
- Membantu pemilik dan penjaga warung menentukan prioritas pemantauan persediaan.
- Menyediakan hasil pengelompokan melalui layanan REST API agar backend aplikasi dapat mengakses hasil prediksi.

## 5. Pendekatan Machine Learning

Model menggunakan pendekatan *unsupervised learning* karena proses pengelompokan tidak memerlukan label kategori risiko sebagai target pelatihan.

Algoritma K-Means mengelompokkan data berdasarkan kedekatan karakteristik setiap produk terhadap pusat kelompok (*centroid*).

### Fitur Model

Model menggunakan dua variabel utama:

| Fitur | Deskripsi |
|---|---|
| `jumlah_stok` | Jumlah persediaan produk yang tersedia. |
| `batas_minimum` | Batas minimum persediaan yang ditetapkan untuk produk. |

Model juga membentuk dua fitur turunan:

| Fitur Turunan | Rumus | Deskripsi |
|---|---|---|
| `rasio_stok_minimum` | `jumlah_stok / batas_minimum` | Menggambarkan perbandingan jumlah stok dengan batas minimum. |
| `selisih_stok` | `jumlah_stok - batas_minimum` | Menggambarkan selisih jumlah stok terhadap batas minimum. |

Kombinasi fitur tersebut membantu model mengenali karakteristik kondisi persediaan setiap produk.

## 6. Ruang Lingkup dan Batasan Model

Model ini berfokus pada pengelompokan risiko persediaan berdasarkan kondisi stok yang tersedia. Oleh karena itu, pengguna perlu memahami beberapa batasan berikut:

- Model menggunakan dataset yang terdiri atas 126 produk fisik dengan nilai stok sintetis.
- Dataset belum mencakup riwayat penjualan dan permintaan produk.
- Model tidak memprediksi jumlah hari hingga produk kehabisan stok.
- Model tidak memperkirakan kebutuhan pengadaan berdasarkan pola penjualan.
- Model tidak menggunakan aturan langsung `jumlah_stok < batas_minimum` untuk menentukan kategori risiko.
- Model mengikuti karakteristik hasil pelatihan K-Means dan pemetaan kategori setiap cluster.
- Produk nonfisik tidak mengikuti proses pengelompokan dan memperoleh kategori `Tidak Berlaku`.

Karena dataset masih menggunakan nilai stok sintetis, pengguna perlu memvalidasi kembali hasil pengelompokan menggunakan data persediaan aktual sebelum mengandalkannya sebagai dasar pengambilan keputusan operasional.

## 7. Hasil yang Diharapkan

Melalui model ini, pengguna dapat:

1. Memperoleh kategori risiko persediaan setiap produk secara otomatis.
2. Mengidentifikasi produk yang membutuhkan perhatian lebih lanjut.
3. Memprioritaskan pemeriksaan kondisi persediaan.
4. Memanfaatkan hasil pengelompokan sebagai informasi pendukung dalam pengelolaan stok.
5. Mengakses hasil analisis melalui integrasi REST API dengan aplikasi utama.

Model ini berfungsi sebagai alat bantu analisis persediaan, bukan sebagai pengganti keputusan pemilik warung dalam menentukan jumlah dan waktu pengadaan barang.

## 8. Informasi Model

| Komponen | Keterangan |
|---|---|
| Nama model | `warung_stock_risk_kmeans` |
| Versi | `1.0.0` |
| Algoritma | K-Means Clustering |
| Jumlah cluster | 3 |
| Random state | 42 |
| Jumlah data fisik | 126 produk |
| Jenis pembelajaran | Unsupervised Learning |
| Framework layanan | FastAPI |
| Format artefak | Pickle |

---

**Project:** Warung Sembako Mbak Hesti  
**Learning Path:** Next-Gen AI Engineer  
**Model:** Warung Stock Risk K-Means

FastAPI service that classifies physical products into stock-risk clusters. It is
a separate HTTP service from the Warung Sembako backend and frontend.

The clustering result is supporting information about the current stock position.
It is **not** a prediction of demand or the time until a product runs out.

## Structure

```text
ml-service/
├── app/
│   ├── config.py
│   ├── main.py
│   ├── routes/
│   ├── schemas/
│   └── services/
├── models/
│   ├── clustering_metadata.json
│   └── clustering_model.pkl
├── tests/
├── Dockerfile
├── requirements.txt
└── requirements-dev.txt
```

`app/main.py` creates the FastAPI application and loads the model once during
application startup. The predictor uses the serialized preprocessing pipeline
and K-Means estimator without fitting during inference. `models/` contains the
versioned model bundle and its metadata; paths are derived from this service
directory, not the process working directory.

## Local setup

Use Python 3.12:

```powershell
cd ml-service
py -3.12 -m venv .venv-py312
.\.venv-py312\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

For tests and API integration tests:

```powershell
python -m pip install -r requirements-dev.txt
python -m pip check
python -m pytest
```

Run the API from the `ml-service` directory:

```powershell
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Interactive OpenAPI documentation is available at `http://localhost:8000/docs`;
ReDoc is at `http://localhost:8000/redoc`.

## Configuration

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `8000` | HTTP port used by the container command. |
| `CLUSTERING_MODEL_PATH` | `models/clustering_model.pkl` under this service | Optional model path. Relative values resolve from the service directory. |
| `CLUSTERING_METADATA_PATH` | `models/clustering_metadata.json` under this service | Optional metadata path. Relative values resolve from the service directory. |
| `ML_API_KEY` | unset | If set, clustering endpoints require the matching `X-API-Key` header. |

`/` and `/health` are intended for service discovery and health checks. The
clustering router has optional API-key protection; configure the same key in
the backend and service when the deployment requires it.

## HTTP API

All responses use JSON. Input validation and stock-domain errors return HTTP
`400` with the backend-compatible shape:

```json
{
  "status": "error",
  "code": "BAD_REQUEST",
  "errors": [{"jumlah_stok": "'jumlah_stok' tidak boleh negatif"}]
}
```

When `ML_API_KEY` is configured, a missing or incorrect key returns `401`.

### `GET /`

Returns service/version information, `model_loaded`, and links to the API
routes.

### `GET /health`

Returns `status`, loaded model version, input features, and cluster mapping.
Startup fails if either the model or its required metadata cannot be loaded.

### `GET /api/v1/clustering/status`

Returns the algorithm, readiness, model version, and number of clusters.

### `GET /api/v1/clustering/model-info`

Returns the model name/version, input and engineered features, cluster mapping,
recommendations, distance thresholds, and training metadata.

### `POST /api/v1/clustering/predict`

Request:

```json
{
  "product_id": "sku-001",
  "jumlah_stok": 4,
  "batas_minimum": 10,
  "jenis_pengelolaan": "fisik"
}
```

Physical products require finite `jumlah_stok >= 0` and finite
`batas_minimum > 0`. Inference derives `rasio_stok_minimum` and `selisih_stok`
and applies the fitted preprocessor and K-Means model.

Example response:

```json
{
  "product_id": "sku-001",
  "cluster_id": 2,
  "risk_category": "Kritis",
  "recommendation": "Stok di bawah batas minimum. Prioritaskan restock segera.",
  "features": {
    "rasio_stok_minimum": 0.4,
    "selisih_stok": -6.0
  },
  "distance_to_centroid": 0.039,
  "outside_training_range": false,
  "model_version": "1.0.0"
}
```

For non-physical products, send `jenis_pengelolaan: "non_fisik"`. They return
`risk_category: "Tidak Berlaku"` with null cluster/features/distance and do not
require stock values. `jenis_pengelolaan` accepts only `fisik` or `non_fisik`.

### `POST /api/v1/clustering/predict-batch`

Request:

```json
{
  "products": [
    {
      "product_id": "sku-001",
      "jumlah_stok": 4,
      "batas_minimum": 10,
      "jenis_pengelolaan": "fisik"
    },
    {
      "product_id": "pulsa-001",
      "jenis_pengelolaan": "non_fisik"
    }
  ]
}
```

The `products` array must contain 1–1000 items. The response includes `total`,
a category `summary`, ordered `predictions`, and `model_version`, using the
same prediction shape as the single-item endpoint.

For backend integration, send JSON over HTTP to the service base URL and use
the routes above. For example:

```powershell
Invoke-RestMethod `
  -Uri http://localhost:8000/api/v1/clustering/predict `
  -Method Post `
  -ContentType application/json `
  -Body '{"product_id":"sku-001","jumlah_stok":4,"batas_minimum":10,"jenis_pengelolaan":"fisik"}'
```

If API-key protection is enabled, include `X-API-Key` on clustering requests.
When backend and ML service run in separate containers, configure the backend
with the ML service's reachable service name and port rather than
`localhost`.

## Docker

Run these commands from the repository root, using the ML service directory as
the build context:

```powershell
docker build -t warung-sembako-ml-service ./ml-service
docker run --rm -p 8000:8000 -e PORT=8000 warung-sembako-ml-service
```

The image uses Python 3.12, installs pinned runtime dependencies, and copies
only the application and model artifacts. Its health check calls `/health`.
Set `ML_API_KEY` with a secret-management mechanism when required; do not put
real keys in source-controlled files.

## Model, behavior, and limitations

- Name/version: `warung_stock_risk_kmeans` / `1.0.0`.
- Algorithm: K-Means, 3 clusters, random state 42.
- Inputs: `jumlah_stok`, `batas_minimum`.
- Derived features: `rasio_stok_minimum = jumlah_stok / batas_minimum` and
  `selisih_stok = jumlah_stok - batas_minimum`.
- Mapping: cluster 2 = **Kritis**, cluster 0 = **Waspada**, cluster 1 = **Aman**.
- The checked-in pickle was trained with scikit-learn 1.9.0. Runtime
  dependencies are pinned in `requirements.txt`; the artifact is loaded and
  exercised by the tests.
- The source dataset referenced in model metadata (`data/dataset.csv`) is not
  included in this service directory, so model training cannot be reproduced
  from this repository alone.
- Non-physical products are excluded from clustering and return
  **Tidak Berlaku**.
- The current dataset has 126 physical products with synthetic stock values,
  and does not include sales or demand history. Cluster assignments should be
  revalidated with real stock data. The service does not estimate
  days-until-stockout.

Business-rule finding: the unchanged model classifies `jumlah_stok = 10` and
`batas_minimum = 10` as **Kritis** (cluster 2). The prediction follows the
trained K-Means geometry and existing cluster mapping; it is not a direct
`stok < minimum` rule. In this example `outside_training_range` is false
because it currently means the distance from the assigned centroid exceeds
that cluster's stored distance threshold; it is not a raw-feature min/max
check. Do not change the model, mapping, or classification behavior without a
product-owner decision. Recommended follow-up: decide whether the business
expects equality with the minimum to be Kritis or Waspada, then validate that
policy against real stock data before changing training or classification.
