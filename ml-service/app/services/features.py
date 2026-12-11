from __future__ import annotations

import numpy as np
import pandas as pd


def compute_stock_features(df: pd.DataFrame | np.ndarray) -> np.ndarray:
    """Derive [rasio_stok_minimum, selisih_stok] from [jumlah_stok, batas_minimum]."""
    if isinstance(df, pd.DataFrame):
        stok = df["jumlah_stok"].to_numpy(dtype=float)
        minimum = df["batas_minimum"].to_numpy(dtype=float)
    else:
        arr = np.asarray(df, dtype=float)
        stok = arr[:, 0]
        minimum = arr[:, 1]

    if np.any(minimum <= 0):
        raise ValueError("'batas_minimum' harus lebih dari 0")

    rasio = stok / minimum
    selisih = stok - minimum
    return np.column_stack([rasio, selisih])


def feature_names_out(transformer, input_features=None) -> np.ndarray:
    """Return output feature names for sklearn FunctionTransformer compatibility."""
    return np.asarray(["rasio_stok_minimum", "selisih_stok"])
