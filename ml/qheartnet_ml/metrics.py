"""Evaluation metrics, computed from real predictions."""

import numpy as np
from sklearn.metrics import (accuracy_score, brier_score_loss, confusion_matrix, f1_score,
                             precision_score, recall_score, roc_auc_score, roc_curve)


def classification_metrics(y_true, proba, threshold=0.5) -> dict:
    pred = (proba >= threshold).astype(int)
    return {
        "accuracy": float(accuracy_score(y_true, pred)),
        "precision": float(precision_score(y_true, pred, zero_division=0)),
        "recall": float(recall_score(y_true, pred, zero_division=0)),
        "f1": float(f1_score(y_true, pred, zero_division=0)),
        "roc_auc": float(roc_auc_score(y_true, proba)),
        "brier": float(brier_score_loss(y_true, proba)),
    }


def expected_calibration_error(y_true, proba, n_bins=10) -> tuple[float, list]:
    bins = np.linspace(0, 1, n_bins + 1)
    ece, curve = 0.0, []
    for lo, hi in zip(bins[:-1], bins[1:]):
        in_bin = (proba >= lo) & (proba < hi) if hi < 1 else (proba >= lo) & (proba <= hi)
        if in_bin.sum() == 0:
            continue
        conf, acc = proba[in_bin].mean(), y_true[in_bin].mean()
        ece += in_bin.mean() * abs(conf - acc)
        curve.append({"bin_mid": float((lo + hi) / 2), "predicted": float(conf),
                      "observed": float(acc), "count": int(in_bin.sum())})
    return float(ece), curve


def summarize_folds(fold_metrics: list[dict]) -> dict:
    keys = fold_metrics[0].keys()
    return {k: {"mean": float(np.mean([m[k] for m in fold_metrics])),
                "std": float(np.std([m[k] for m in fold_metrics]))} for k in keys}


def oof_report(y_true, oof_proba, threshold=0.5) -> dict:
    pred = (oof_proba >= threshold).astype(int)
    tn, fp, fn, tp = confusion_matrix(y_true, pred, labels=[0, 1]).ravel()
    fpr, tpr, _ = roc_curve(y_true, oof_proba)
    # Thin the ROC curve to keep the JSON small while keeping its shape.
    keep = np.unique(np.linspace(0, len(fpr) - 1, min(len(fpr), 60)).astype(int))
    ece, reliability = expected_calibration_error(y_true, oof_proba)
    return {
        "confusion_matrix": {"tn": int(tn), "fp": int(fp), "fn": int(fn), "tp": int(tp)},
        "roc_curve": [{"fpr": float(fpr[i]), "tpr": float(tpr[i])} for i in keep],
        "oof_metrics": classification_metrics(y_true, oof_proba, threshold),
        "ece": ece,
        "reliability": reliability,
    }
