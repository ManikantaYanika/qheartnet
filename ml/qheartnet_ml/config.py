"""Central configuration for the QHeartNet ML pipeline."""

from pathlib import Path

ML_ROOT = Path(__file__).resolve().parent.parent
DATA_PATH = ML_ROOT / "data" / "heart_failure_clinical_records_dataset.csv"
ARTIFACTS_DIR = ML_ROOT / "artifacts"

TARGET = "DEATH_EVENT"

# `time` is the follow-up period. It is only known after the outcome is
# observed, so it is excluded from admission-time prediction features.
EXCLUDED = ["time"]

FEATURES = [
    "age",
    "anaemia",
    "creatinine_phosphokinase",
    "diabetes",
    "ejection_fraction",
    "high_blood_pressure",
    "platelets",
    "serum_creatinine",
    "serum_sodium",
    "sex",
    "smoking",
]

BINARY_FEATURES = ["anaemia", "diabetes", "high_blood_pressure", "sex", "smoking"]

# Right-skewed lab values are log-transformed before scaling.
LOG_FEATURES = ["creatinine_phosphokinase", "platelets", "serum_creatinine"]

# Human-readable metadata used by the API and the web app.
FEATURE_INFO = {
    "age": {"label": "Age", "unit": "years", "min": 18, "max": 100, "type": "number"},
    "anaemia": {"label": "Anaemia", "unit": None, "type": "binary"},
    "creatinine_phosphokinase": {
        "label": "Creatinine phosphokinase (CPK)", "unit": "mcg/L", "min": 10, "max": 10000, "type": "number"},
    "diabetes": {"label": "Diabetes", "unit": None, "type": "binary"},
    "ejection_fraction": {"label": "Ejection fraction", "unit": "%", "min": 10, "max": 80, "type": "number"},
    "high_blood_pressure": {"label": "High blood pressure", "unit": None, "type": "binary"},
    "platelets": {"label": "Platelets", "unit": "kiloplatelets/mL", "min": 20000, "max": 900000, "type": "number"},
    "serum_creatinine": {"label": "Serum creatinine", "unit": "mg/dL", "min": 0.3, "max": 10, "type": "number"},
    "serum_sodium": {"label": "Serum sodium", "unit": "mEq/L", "min": 110, "max": 150, "type": "number"},
    "sex": {"label": "Sex", "unit": None, "type": "binary", "options": {"0": "Female", "1": "Male"}},
    "smoking": {"label": "Smoking", "unit": None, "type": "binary"},
}

SEED = 42
N_FOLDS = 5

# Cuckoo Search (feature / qubit selection)
CUCKOO = {
    "n_nests": 15,
    "n_iterations": 30,
    "discovery_rate": 0.25,
    "levy_beta": 1.5,
    # A QCNN needs >= 4 qubits so at least one pooling step precedes the
    # 2-qubit readout; 8 keeps simulation fast and circuits shallow.
    "min_qubits": 4,
    "max_qubits": 8,
    # Penalty per selected feature: prefers smaller circuits when scores tie.
    "size_penalty": 0.01,
    "inner_folds": 3,
}

# Hybrid QCNN training
QCNN = {
    "epochs": 60,
    "batch_size": 32,
    "lr": 0.03,
    "weight_decay": 1e-4,
}

# Classical neural network baseline
MLP = {
    "hidden": [16, 8],
    "epochs": 200,
    "batch_size": 32,
    "lr": 0.01,
    "weight_decay": 1e-4,
}

# Probabilities are shown as "confidence" in the app only when the
# out-of-fold expected calibration error is below this value.
ECE_THRESHOLD = 0.10
