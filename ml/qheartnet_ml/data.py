"""Dataset loading and descriptive statistics."""

import numpy as np
import pandas as pd

from .config import DATA_PATH, FEATURES, TARGET, BINARY_FEATURES, EXCLUDED


def load_dataset() -> tuple[pd.DataFrame, np.ndarray]:
    """Return admission-time features X (without `time`) and target y."""
    df = pd.read_csv(DATA_PATH)
    missing = set(FEATURES + [TARGET]) - set(df.columns)
    if missing:
        raise ValueError(f"Dataset is missing columns: {sorted(missing)}")
    X = df[FEATURES].astype(float)
    y = df[TARGET].astype(int).to_numpy()
    return X, y


def dataset_statistics() -> dict:
    """Descriptive statistics shown on the dashboard. Computed, never hardcoded."""
    df = pd.read_csv(DATA_PATH)
    y = df[TARGET]
    numeric = [f for f in FEATURES if f not in BINARY_FEATURES]
    return {
        "n_patients": int(len(df)),
        "n_features_total": int(len(df.columns) - 1),
        "n_features_used": len(FEATURES),
        "excluded_features": EXCLUDED,
        "missing_values": int(df.isna().sum().sum()),
        "deaths": int(y.sum()),
        "survived": int((1 - y).sum()),
        "death_rate": float(y.mean()),
        "numeric_summary": {
            f: {
                "mean": float(df[f].mean()),
                "median": float(df[f].median()),
                "min": float(df[f].min()),
                "max": float(df[f].max()),
                "mean_died": float(df.loc[y == 1, f].mean()),
                "mean_survived": float(df.loc[y == 0, f].mean()),
            }
            for f in numeric
        },
        "binary_summary": {
            f: {
                "prevalence": float(df[f].mean()),
                "death_rate_if_1": float(y[df[f] == 1].mean()),
                "death_rate_if_0": float(y[df[f] == 0].mean()),
            }
            for f in BINARY_FEATURES
        },
    }
