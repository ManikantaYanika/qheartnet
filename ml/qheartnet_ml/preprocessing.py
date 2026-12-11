"""Preprocessing. Every transformer here is fitted on training data only."""

import numpy as np
from sklearn.base import BaseEstimator, TransformerMixin
from sklearn.preprocessing import StandardScaler

from .config import FEATURES, LOG_FEATURES

_LOG_IDX = [FEATURES.index(f) for f in LOG_FEATURES]


class ClinicalPreprocessor(BaseEstimator, TransformerMixin):
    """log1p on skewed lab values, then standardization (z-scores)."""

    def fit(self, X, y=None):
        self.scaler_ = StandardScaler().fit(self._log(X))
        return self

    def transform(self, X):
        return self.scaler_.transform(self._log(X))

    @staticmethod
    def _log(X):
        X = np.asarray(X, dtype=float).copy()
        X[:, _LOG_IDX] = np.log1p(np.clip(X[:, _LOG_IDX], 0, None))
        return X


class AngleScaler(BaseEstimator, TransformerMixin):
    """Maps z-scores to rotation angles in [0, pi] for qubit encoding.

    Uses training-set min/max; unseen values are clipped so every encoded
    angle stays inside the valid range.
    """

    def fit(self, Z, y=None):
        Z = np.asarray(Z, dtype=float)
        self.min_ = Z.min(axis=0)
        self.range_ = np.where(Z.max(axis=0) - self.min_ == 0, 1.0, Z.max(axis=0) - self.min_)
        return self

    def transform(self, Z):
        scaled = (np.asarray(Z, dtype=float) - self.min_) / self.range_
        return np.clip(scaled, 0.0, 1.0) * np.pi
