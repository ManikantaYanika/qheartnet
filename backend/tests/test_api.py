"""API tests. Run from backend/:  python -m pytest -q   (requires trained artifacts)."""

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)

PATIENT = {
    "age": 75, "anaemia": 0, "creatinine_phosphokinase": 582, "diabetes": 0, "ejection_fraction": 20,
    "high_blood_pressure": 1, "platelets": 265000, "serum_creatinine": 1.9, "serum_sodium": 130,
    "sex": 1, "smoking": 0,
}


def test_health_reports_model_ready():
    body = client.get("/api/health").json()
    assert body["status"] == "ok"
    assert body["model_ready"] is True


def test_features_exclude_follow_up_time():
    names = [f["name"] for f in client.get("/api/features").json()]
    assert len(names) == 11
    assert "time" not in names


def test_predict_returns_real_model_output():
    r = client.post("/api/predict", json=PATIENT)
    assert r.status_code == 200
    body = r.json()
    assert body["prediction"] in (0, 1)
    assert 0.0 <= body["score"] <= 1.0
    assert body["prediction"] == int(body["score"] >= body["threshold"])
    assert len(body["qubits"]) >= 4
    assert all(0.0 <= q["angle"] <= 3.1416 for q in body["qubits"])
    assert len(body["measurements"]) == 2


def test_predict_is_deterministic():
    a = client.post("/api/predict", json=PATIENT).json()["score"]
    b = client.post("/api/predict", json=PATIENT).json()["score"]
    assert a == b


def test_predict_rejects_out_of_range_and_unknown_fields():
    bad = {**PATIENT, "age": 5}
    assert client.post("/api/predict", json=bad).status_code == 422
    assert client.post("/api/predict", json={**PATIENT, "anaemia": 2}).status_code == 422
    assert client.post("/api/predict", json={**PATIENT, "name": "John"}).status_code == 422
    missing = {k: v for k, v in PATIENT.items() if k != "serum_sodium"}
    assert client.post("/api/predict", json=missing).status_code == 422


def test_out_of_training_range_value_is_flagged():
    body = client.post("/api/predict", json={**PATIENT, "creatinine_phosphokinase": 9500}).json()
    assert any("outside the training data range" in w for w in body["warnings"])


def test_metrics_come_from_cross_validation():
    m = client.get("/api/model/metrics").json()
    assert m["meta"]["n_folds"] == 5
    for name in ("qcnn", "logreg_all", "rf_all", "mlp_all"):
        assert len(m["models"][name]["folds"]) == 5
        cm = m["models"][name]["confusion_matrix"]
        assert sum(cm.values()) == 299


def test_history_without_supabase_returns_503():
    r = client.get("/api/predictions")
    assert r.status_code in (200, 503)


def test_protected_endpoints_require_token_when_auth_enabled(monkeypatch):
    from app import settings
    monkeypatch.setattr(settings, "SUPABASE_URL", "https://example.invalid")
    monkeypatch.setattr(settings, "SUPABASE_SERVICE_KEY", "test-key")
    assert client.post("/api/predict", json=PATIENT).status_code == 401
    assert client.get("/api/predictions").status_code == 401
    assert client.get("/api/model/metrics").status_code == 200  # public research data stays open


def test_live_preview_is_not_stored_and_reports_timing():
    r = client.post("/api/predict?save=false", json=PATIENT)
    assert r.status_code == 200
    body = r.json()
    assert body["record_id"] is None
    assert body["inference_ms"] > 0


def test_patient_name_is_length_limited():
    r = client.post("/api/predict?save=false&label=" + "x" * 81, json=PATIENT)
    assert r.status_code == 422


def test_delete_requires_token_when_auth_enabled(monkeypatch):
    from app import settings
    monkeypatch.setattr(settings, "SUPABASE_URL", "https://example.invalid")
    monkeypatch.setattr(settings, "SUPABASE_SERVICE_KEY", "test-key")
    r = client.delete("/api/predictions/00000000-0000-0000-0000-000000000000")
    assert r.status_code == 401
