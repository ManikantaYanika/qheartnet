"""QHeartNet experiment runner.

Step 1 - Stratified k-fold cross-validation. Inside every fold, preprocessing,
         Cuckoo Search feature/qubit selection and angle scaling are fitted on
         the training split only, then all models are scored on the held-out split.
Step 2 - Final model. The same pipeline is fitted on the whole dataset and
         saved for the web app. Reported metrics always come from Step 1.

Usage:
    python train.py            # full run
    python train.py --quick    # fast smoke test (fewer epochs/iterations)
"""

import argparse
import json
import platform
import time
from datetime import datetime, timezone

import joblib
import numpy as np
import pennylane as qml
import sklearn
import torch
from sklearn.model_selection import StratifiedKFold

from qheartnet_ml import config
from qheartnet_ml.cuckoo import CuckooFeatureSelector
from qheartnet_ml.data import dataset_statistics, load_dataset
from qheartnet_ml.metrics import classification_metrics, oof_report, summarize_folds
from qheartnet_ml.models import fit_forest, fit_logreg, fit_mlp, fit_qcnn, torch_proba
from qheartnet_ml.preprocessing import AngleScaler, ClinicalPreprocessor
from qheartnet_ml.qcnn import circuit_structure

MODEL_LABELS = {
    "qcnn": "Hybrid QCNN (CSO-selected qubits)",
    "logreg_all": "Logistic Regression (all 11 features)",
    "rf_all": "Random Forest (all 11 features)",
    "mlp_all": "Classical Neural Network (all 11 features)",
    "logreg_sel": "Logistic Regression (CSO-selected features)",
    "rf_sel": "Random Forest (CSO-selected features)",
    "mlp_sel": "Classical Neural Network (CSO-selected features)",
}


def apply_quick_mode():
    config.CUCKOO.update(n_nests=6, n_iterations=5)
    config.QCNN.update(epochs=5)
    config.MLP.update(epochs=20)


def make_selector(seed):
    c = config.CUCKOO
    return CuckooFeatureSelector(n_nests=c["n_nests"], n_iterations=c["n_iterations"],
                                 discovery_rate=c["discovery_rate"], levy_beta=c["levy_beta"],
                                 min_qubits=c["min_qubits"], max_qubits=c["max_qubits"],
                                 size_penalty=c["size_penalty"], inner_folds=c["inner_folds"], seed=seed)


def timed(fn, *args):
    t0 = time.perf_counter()
    out = fn(*args)
    return out, time.perf_counter() - t0


def cross_validate(X, y):
    skf = StratifiedKFold(config.N_FOLDS, shuffle=True, random_state=config.SEED)
    oof = {m: np.zeros(len(y)) for m in MODEL_LABELS}
    fold_scores = {m: [] for m in MODEL_LABELS}
    fit_seconds = {m: [] for m in MODEL_LABELS}
    selections, cso_runs = [], []

    for k, (tr, te) in enumerate(skf.split(X, y), 1):
        print(f"\n=== Fold {k}/{config.N_FOLDS} ===")
        pre = ClinicalPreprocessor().fit(X[tr])
        Z_tr, Z_te = pre.transform(X[tr]), pre.transform(X[te])

        cso, cso_sec = timed(make_selector(config.SEED + k).fit, Z_tr, y[tr])
        mask = cso.mask
        selected = [f for f, m in zip(config.FEATURES, mask) if m]
        selections.append(selected)
        cso_runs.append({"fold": k, "selected": selected, "inner_cv_auc": cso.cv_auc,
                         "seconds": cso_sec, "history": cso.history})
        print(f"CSO selected {len(selected)} qubits: {selected} (inner AUC {cso.cv_auc:.3f})")

        angles = AngleScaler().fit(Z_tr[:, mask])
        A_tr, A_te = angles.transform(Z_tr[:, mask]), angles.transform(Z_te[:, mask])

        runs = {
            "qcnn": (lambda: fit_qcnn(A_tr, y[tr]), lambda m: torch_proba(m, A_te)),
            "logreg_all": (lambda: fit_logreg(Z_tr, y[tr]), lambda m: m.predict_proba(Z_te)[:, 1]),
            "rf_all": (lambda: fit_forest(Z_tr, y[tr]), lambda m: m.predict_proba(Z_te)[:, 1]),
            "mlp_all": (lambda: fit_mlp(Z_tr, y[tr]), lambda m: torch_proba(m, Z_te)),
            "logreg_sel": (lambda: fit_logreg(Z_tr[:, mask], y[tr]), lambda m: m.predict_proba(Z_te[:, mask])[:, 1]),
            "rf_sel": (lambda: fit_forest(Z_tr[:, mask], y[tr]), lambda m: m.predict_proba(Z_te[:, mask])[:, 1]),
            "mlp_sel": (lambda: fit_mlp(Z_tr[:, mask], y[tr]), lambda m: torch_proba(m, Z_te[:, mask])),
        }
        for name, (fit, proba) in runs.items():
            model, sec = timed(fit)
            p = proba(model)
            oof[name][te] = p
            fold_scores[name].append(classification_metrics(y[te], p))
            fit_seconds[name].append(sec)
            print(f"  {name:<11} AUC {fold_scores[name][-1]['roc_auc']:.3f}  "
                  f"F1 {fold_scores[name][-1]['f1']:.3f}  ({sec:.1f}s)")

    models = {}
    for name, label in MODEL_LABELS.items():
        models[name] = {
            "label": label,
            "features": "cso" if name == "qcnn" or name.endswith("_sel") else "all",
            "cv": summarize_folds(fold_scores[name]),
            "folds": fold_scores[name],
            "mean_fit_seconds": float(np.mean(fit_seconds[name])),
            **oof_report(y, oof[name]),
        }

    freq = {f: sum(f in s for s in selections) / len(selections) for f in config.FEATURES}
    return models, freq, cso_runs


def train_final(X, y, out):
    print("\n=== Final model on the full dataset ===")
    pre = ClinicalPreprocessor().fit(X)
    Z = pre.transform(X)
    cso = make_selector(config.SEED).fit(Z, y)
    mask = cso.mask
    selected = [f for f, m in zip(config.FEATURES, mask) if m]
    angles = AngleScaler().fit(Z[:, mask])
    A = angles.transform(Z[:, mask])
    model = fit_qcnn(A, y)
    print(f"Final qubits ({len(selected)}): {selected}")

    joblib.dump({"preprocessor": pre, "angle_scaler": angles, "mask": mask, "selected": selected},
                out / "pipeline.joblib")
    torch.save(model.state_dict(), out / "qcnn_state.pt")
    model.draw_png(out / "circuit.png")

    return {
        "n_qubits": len(selected),
        "selected_features": selected,
        "qubit_map": [{"qubit": i, "feature": f, "label": config.FEATURE_INFO[f]["label"]}
                      for i, f in enumerate(selected)],
        "cso": {"inner_cv_auc": cso.cv_auc, "fitness": cso.fitness, "history": cso.history,
                "evaluations": cso.evaluations, "settings": config.CUCKOO},
        "layers": circuit_structure(len(selected)),
        "readout_qubits": model.readout,
        "parameters": model.parameter_counts(),
        "circuit_text": model.draw(),
        "training": config.QCNN,
        "encoding": "Angle encoding: RY(x) per qubit, x scaled to [0, pi] on training data",
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--quick", action="store_true", help="fast smoke test")
    args = ap.parse_args()
    if args.quick:
        apply_quick_mode()

    torch.set_num_threads(max(1, torch.get_num_threads()))
    out = config.ARTIFACTS_DIR
    out.mkdir(parents=True, exist_ok=True)
    X_df, y = load_dataset()
    X = X_df.to_numpy()

    t0 = time.perf_counter()
    models, freq, cso_runs = cross_validate(X, y)
    architecture = train_final(X, y, out)
    qcnn_ece = models["qcnn"]["ece"]

    meta = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "quick_mode": args.quick,
        "seed": config.SEED,
        "n_folds": config.N_FOLDS,
        "threshold": 0.5,
        "runtime_seconds": time.perf_counter() - t0,
        "versions": {"python": platform.python_version(), "torch": torch.__version__,
                     "pennylane": qml.__version__, "sklearn": sklearn.__version__},
        "simulator": "PennyLane default.qubit (noise-free statevector simulation)",
    }
    (out / "metrics.json").write_text(json.dumps({
        "meta": meta,
        "models": models,
        "cso_selection_frequency": freq,
        "cso_folds": cso_runs,
        "calibration": {"qcnn_ece": qcnn_ece, "threshold": config.ECE_THRESHOLD,
                        "show_confidence": qcnn_ece < config.ECE_THRESHOLD},
    }, indent=2))
    (out / "architecture.json").write_text(json.dumps({"meta": meta, **architecture}, indent=2))
    (out / "dataset_stats.json").write_text(json.dumps(dataset_statistics(), indent=2))
    print(f"\nDone in {meta['runtime_seconds']:.0f}s. Artifacts in {out}")


if __name__ == "__main__":
    main()
