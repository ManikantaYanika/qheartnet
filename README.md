# QHeartNet

**Quantum CNN with Optimized Qubit Selection for Heart Failure**

QHeartNet is a hybrid quantum–classical research platform. It selects the most informative clinical features with
Cuckoo Search Optimization, encodes each selected feature onto one qubit, and predicts the recorded mortality outcome
of heart-failure patients with a Quantum Convolutional Neural Network (QCNN). A web application lets students and
researchers run predictions, explore the circuit and inspect cross-validated performance.

> Academic research prototype. It predicts the recorded death event among existing heart-failure patients in the
> UCI dataset. It does not diagnose heart failure and is not clinically validated.

## Repository layout

```
ml/                     Machine learning pipeline
  qheartnet_ml/         Shared package: data, preprocessing, Cuckoo Search, QCNN, models, metrics
  train.py              Cross-validation + final model training; writes ml/artifacts/
  data/                 UCI Heart Failure Clinical Records CSV
  artifacts/            Trained pipeline, QCNN weights, metrics.json, architecture.json, circuit.png
backend/                FastAPI service that loads the artifacts and serves predictions
  app/                  main.py (routes), model_service.py, schemas.py, history.py (Supabase)
  supabase/schema.sql   Prediction-history table with Row Level Security
  tests/                API tests
  Dockerfile            Container for Hugging Face Spaces
frontend/               React + TypeScript + Vite + Tailwind web app
  src/pages/            Landing, Dashboard, Prediction, Architecture, Performance, Research
  src/components/       Layout, UI primitives, charts, QCNN circuit diagram
docs/                   Project documentation
```

## How the model works

1. **Data**: 299 patients, 11 admission-time features. `time` (follow-up period) is excluded because it is only known after the outcome.
2. **Preprocessing**: log1p on skewed lab values, then standardization. Fitted on training folds only.
3. **Cuckoo Search**: binary Cuckoo Search with Lévy flights picks 4–8 features. Fitness = inner 3-fold ROC-AUC of logistic regression on the training fold, minus 0.01 per qubit.
4. **Encoding**: each selected feature is scaled to [0, π] and loaded with an RY rotation (one qubit per feature).
5. **QCNN**: quantum convolution (shared 6-parameter two-qubit blocks) and pooling (controlled rotations) repeat until two qubits remain.
6. **Readout**: Pauli-Z expectation values feed a small classical network that outputs the outcome logit.
7. **Evaluation**: stratified 5-fold cross-validation against Logistic Regression, Random Forest and a classical neural network, on all 11 features and on the CSO-selected features.

All metrics in the app are read from `ml/artifacts/metrics.json`, which `train.py` generates. None are hardcoded.

## Run locally

Requirements: Python 3.12+, Node.js 20+.

```bash
# 1. Python environment
python -m venv .venv
.venv/Scripts/activate            # Windows  (macOS/Linux: source .venv/bin/activate)
pip install -r backend/requirements.txt

# 2. Train (about 2 minutes on a laptop CPU)
cd ml
python train.py                   # or: python train.py --quick  for a smoke test

# 3. API
cd ../backend
uvicorn app.main:app --reload --port 8000
python -m pytest -q               # optional: API tests

# 4. Web app (new terminal)
cd frontend
npm install
npm run dev                       # http://localhost:5173
```

Sign-in and prediction history use Supabase. To enable them locally:

1. Run `backend/supabase/schema.sql` in the Supabase SQL editor and enable the Email provider under Authentication.
2. Copy `backend/.env.example` to `backend/.env` and fill in the Supabase URL and service-role key (server only).
3. Copy `frontend/.env.example` to `frontend/.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.

Without these values the app runs in a labelled dev mode: no sign-in, predictions work, history is not saved.
When Supabase is configured, `/api/predict` and `/api/predictions` require a signed-in user, and each user sees only their own history.

## Deployment

Live: web app https://qheartnet.vercel.app · API https://qheartnet-api.onrender.com/api/health (free instance; first request after idle takes about a minute).

| Part | Platform | Notes |
|---|---|---|
| Web app | Vercel | Root directory `frontend`, env `VITE_API_URL=<API URL>`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`. `vercel.json` handles SPA routes. |
| API | Render (Docker, free) | `render.yaml` blueprint builds `backend/Dockerfile` from the repository root; the container honours `$PORT`. Set `ALLOWED_ORIGINS` in the Render dashboard. No secret Supabase key is needed: the API calls Supabase as the signed-in user with the public key, and row-level security scopes every query. Any Docker host works (Hugging Face Spaces on port 7860). |
| Database | Supabase | Run `backend/supabase/schema.sql`. Enable Email auth; set Site URL and redirect URLs to the Vercel domain. RLS lets a signed-in user read, insert and delete only their own rows. |

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Server, model and history status |
| GET | `/api/features` | Form metadata (labels, units, ranges) |
| GET | `/api/dataset/stats` | Dataset statistics |
| GET | `/api/model/metrics` | Cross-validated metrics, ROC, confusion matrices, calibration |
| GET | `/api/model/architecture` | Selected qubits, circuit layers, CSO history, parameter counts |
| GET | `/api/model/circuit.png` | PennyLane rendering of the trained circuit |
| POST | `/api/predict` | Run the hybrid QCNN on one patient record |
| GET | `/api/predictions?limit=10` | The signed-in user's recent predictions (Supabase) |

Validation errors return `422` with field details; a missing model returns `503` with `code: model_not_ready`.

## Limitations

- Small, single-centre dataset (299 patients): fold-to-fold variation is large and results may not generalize.
- The QCNN is simulated without noise (PennyLane `default.qubit`); real-hardware performance was not measured.
- Results do not demonstrate a quantum advantage; they compare a compact QCNN with classical models under the same leakage-free evaluation.
- Scores are shown as probabilities only when the calibration check passes.

## Data source

Chicco, D., & Jurman, G. (2020). *Machine learning can predict survival of patients with heart failure from serum
creatinine and ejection fraction alone.* BMC Medical Informatics and Decision Making, 20, 16. Dataset:
[UCI Machine Learning Repository #519](https://archive.ics.uci.edu/dataset/519/heart+failure+clinical+records) (CC BY 4.0).
