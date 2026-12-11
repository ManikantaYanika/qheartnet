"""Request and response models."""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

Binary = Literal[0, 1]


class PatientInput(BaseModel):
    """Admission-time clinical values. No names or identifiers are accepted."""

    model_config = ConfigDict(extra="forbid")

    age: float = Field(..., ge=18, le=100, description="years")
    anaemia: Binary
    creatinine_phosphokinase: float = Field(..., ge=10, le=10000, description="mcg/L")
    diabetes: Binary
    ejection_fraction: float = Field(..., ge=10, le=80, description="%")
    high_blood_pressure: Binary
    platelets: float = Field(..., ge=20000, le=900000, description="kiloplatelets/mL")
    serum_creatinine: float = Field(..., ge=0.3, le=10, description="mg/dL")
    serum_sodium: float = Field(..., ge=110, le=150, description="mEq/L")
    sex: Binary = Field(..., description="0 = female, 1 = male")
    smoking: Binary


class QubitReading(BaseModel):
    qubit: int
    feature: str
    label: str
    value: float
    angle: float


class PredictionResponse(BaseModel):
    prediction: Binary
    label: str
    score: float = Field(..., description="Model output in [0, 1]")
    show_confidence: bool = Field(..., description="True only if the model was found well calibrated")
    threshold: float
    qubits: list[QubitReading]
    measurements: list[float] = Field(..., description="Pauli-Z expectation values of the readout qubits")
    warnings: list[str]
    model_version: str
    record_id: str | None = None
    inference_ms: float | None = Field(None, description="Server-side model inference time")
    disclaimer: str


class HistoryItem(BaseModel):
    id: str
    created_at: str
    prediction: int
    score: float
    model_version: str
    inputs: dict
    label: str | None = None
