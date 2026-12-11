"""Loads the trained hybrid QCNN and serves predictions."""

import json
from functools import cached_property

import joblib
import numpy as np
import torch

from . import settings  # noqa: F401  (adds the ML package to sys.path)
from qheartnet_ml.config import FEATURE_INFO, FEATURES  # noqa: E402
from qheartnet_ml.qcnn import HybridQCNN  # noqa: E402

DISCLAIMER = (
    "Academic research prototype. Predicts the recorded mortality outcome among existing "
    "heart-failure patients in the UCI dataset. It is not a diagnostic tool and is not "
    "clinically validated."
)


class ModelNotReady(RuntimeError):
    pass


class ModelService:
    def __init__(self, artifacts_dir=settings.ARTIFACTS_DIR):
        self.dir = artifacts_dir

    def _json(self, name):
        path = self.dir / name
        if not path.exists():
            raise ModelNotReady(f"{name} not found. Run `python ml/train.py` first.")
        return json.loads(path.read_text())

    @cached_property
    def metrics(self):
        return self._json("metrics.json")

    @cached_property
    def architecture(self):
        return self._json("architecture.json")

    @cached_property
    def dataset_stats(self):
        return self._json("dataset_stats.json")

    @cached_property
    def _pipeline(self):
        path = self.dir / "pipeline.joblib"
        if not path.exists():
            raise ModelNotReady("Trained pipeline not found. Run `python ml/train.py` first.")
        return joblib.load(path)

    @cached_property
    def _model(self):
        pipe = self._pipeline
        model = HybridQCNN(n_qubits=len(pipe["selected"]))
        model.load_state_dict(torch.load(self.dir / "qcnn_state.pt", weights_only=True))
        model.eval()
        return model

    @property
    def version(self) -> str:
        return "qcnn-" + self.architecture["meta"]["generated_at"][:19].replace(":", "").replace("-", "")

    @property
    def show_confidence(self) -> bool:
        return bool(self.metrics["calibration"]["show_confidence"])

    def is_ready(self) -> bool:
        try:
            _ = self._model, self.metrics
            return True
        except ModelNotReady:
            return False

    def _range_warnings(self, values: dict) -> list[str]:
        warnings, summary = [], self.dataset_stats["numeric_summary"]
        for f, s in summary.items():
            if not s["min"] <= values[f] <= s["max"]:
                warnings.append(
                    f"{FEATURE_INFO[f]['label']} ({values[f]:g}) is outside the training data range "
                    f"({s['min']:g} to {s['max']:g}); the prediction is less reliable.")
        return warnings

    @torch.no_grad()
    def predict(self, values: dict) -> dict:
        pipe, model = self._pipeline, self._model
        x = np.array([[values[f] for f in FEATURES]], dtype=float)
        z = pipe["preprocessor"].transform(x)[:, pipe["mask"]]
        angles = pipe["angle_scaler"].transform(z)
        t = torch.tensor(angles, dtype=torch.float32)
        measurements = model.quantum_features(t)
        score = float(torch.sigmoid(model.head(measurements).squeeze(-1))[0])
        threshold = float(self.metrics["meta"]["threshold"])
        prediction = int(score >= threshold)
        return {
            "prediction": prediction,
            "label": "Death event recorded (high risk)" if prediction else "Survival recorded (lower risk)",
            "score": score,
            "show_confidence": self.show_confidence,
            "threshold": threshold,
            "qubits": [{"qubit": i, "feature": f, "label": FEATURE_INFO[f]["label"],
                        "value": float(values[f]), "angle": float(angles[0, i])}
                       for i, f in enumerate(pipe["selected"])],
            "measurements": [float(m) for m in measurements[0]],
            "warnings": self._range_warnings(values),
            "model_version": self.version,
            "disclaimer": DISCLAIMER,
        }


service = ModelService()
