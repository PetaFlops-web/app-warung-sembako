import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
PROJECT_DIR = BASE_DIR.parent


def _configured_path(environment_variable: str, default: Path) -> Path:
    value = os.getenv(environment_variable)
    path = Path(value) if value else default
    if not path.is_absolute():
        path = PROJECT_DIR / path
    return path.resolve()


MODEL_PATH = _configured_path(
    "CLUSTERING_MODEL_PATH",
    PROJECT_DIR / "models" / "clustering_model.pkl",
)
METADATA_PATH = _configured_path(
    "CLUSTERING_METADATA_PATH",
    PROJECT_DIR / "models" / "clustering_metadata.json",
)

# Nilai jenis pengelolaan produk fisik
PHYSICAL_VALUE: str = "fisik"
NON_PHYSICAL_VALUE: str = "non_fisik"

# Opsional API key untuk autentikasi backend -> ml-service
ML_API_KEY: str | None = os.getenv("ML_API_KEY") or None
