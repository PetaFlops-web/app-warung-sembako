import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
PROJECT_DIR = BASE_DIR.parent

# Path model dan metadata klasterisasi stok warung sembako
MODEL_PATH: Path = Path(
    os.getenv("CLUSTERING_MODEL_PATH", PROJECT_DIR / "models" / "clustering_model.pkl")
).resolve()
METADATA_PATH: Path = Path(
    os.getenv("CLUSTERING_METADATA_PATH", PROJECT_DIR / "models" / "clustering_metadata.json")
).resolve()

# Nilai jenis pengelolaan produk fisik
PHYSICAL_VALUE: str = "fisik"

# Opsional API key untuk autentikasi backend -> ml-service
ML_API_KEY: str | None = os.getenv("ML_API_KEY") or None
