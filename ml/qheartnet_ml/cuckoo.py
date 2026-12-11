"""Binary Cuckoo Search Optimization for feature (qubit) selection.

Each nest is a real-valued vector with one entry per clinical feature.
A sigmoid turns it into a selection mask; every selected feature becomes
one qubit. The fitness is the inner cross-validated ROC-AUC of a logistic
regression on the selected features, minus a small penalty per qubit,
so smaller circuits win when predictive value is equal.

The search only ever sees the training data passed to `fit`.
"""

from dataclasses import dataclass, field
from math import gamma, pi, sin

import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold, cross_val_score


@dataclass
class CuckooResult:
    mask: np.ndarray
    fitness: float
    cv_auc: float
    history: list = field(default_factory=list)  # best fitness per iteration
    evaluations: int = 0


class CuckooFeatureSelector:
    def __init__(self, n_nests=15, n_iterations=30, discovery_rate=0.25, levy_beta=1.5,
                 min_qubits=2, max_qubits=8, size_penalty=0.01, inner_folds=3, seed=42):
        self.n_nests = n_nests
        self.n_iterations = n_iterations
        self.pa = discovery_rate
        self.beta = levy_beta
        self.min_q = min_qubits
        self.max_q = max_qubits
        self.size_penalty = size_penalty
        self.inner_folds = inner_folds
        self.rng = np.random.default_rng(seed)
        self.seed = seed

    # ---- Levy flight step (Mantegna's algorithm) ----
    def _levy(self, size):
        b = self.beta
        sigma = (gamma(1 + b) * sin(pi * b / 2) / (gamma((1 + b) / 2) * b * 2 ** ((b - 1) / 2))) ** (1 / b)
        u = self.rng.normal(0, sigma, size)
        v = self.rng.normal(0, 1, size)
        return u / np.abs(v) ** (1 / b)

    def _to_mask(self, nest):
        prob = 1 / (1 + np.exp(-nest))
        mask = prob > 0.5
        order = np.argsort(-prob)
        k = mask.sum()
        if k < self.min_q:
            mask[order[: self.min_q]] = True
        elif k > self.max_q:
            mask[:] = False
            mask[order[: self.max_q]] = True
        return mask

    def _fitness(self, mask):
        key = mask.tobytes()
        if key not in self._cache:
            cv = StratifiedKFold(self.inner_folds, shuffle=True, random_state=self.seed)
            model = LogisticRegression(class_weight="balanced", max_iter=1000)
            auc = cross_val_score(model, self._X[:, mask], self._y, cv=cv, scoring="roc_auc").mean()
            self._cache[key] = (auc - self.size_penalty * mask.sum(), auc)
        return self._cache[key]

    def fit(self, X, y) -> CuckooResult:
        self._X, self._y, self._cache = np.asarray(X), np.asarray(y), {}
        d = self._X.shape[1]
        nests = self.rng.normal(0, 1.5, (self.n_nests, d))
        fit = np.array([self._fitness(self._to_mask(n))[0] for n in nests])
        best = int(fit.argmax())
        best_nest, best_fit = nests[best].copy(), fit[best]
        history = []

        for _ in range(self.n_iterations):
            # 1) New solutions by Levy flights around the current best
            for i in range(self.n_nests):
                step = 0.5 * self._levy(d) * (nests[i] - best_nest)
                candidate = nests[i] + step + 0.1 * self.rng.normal(0, 1, d)
                f_new = self._fitness(self._to_mask(candidate))[0]
                j = self.rng.integers(self.n_nests)
                if f_new > fit[j]:
                    nests[j], fit[j] = candidate, f_new

            # 2) A fraction pa of nests is discovered and rebuilt
            discovered = self.rng.random((self.n_nests, d)) < self.pa
            p1, p2 = self.rng.permutation(self.n_nests), self.rng.permutation(self.n_nests)
            rebuilt = nests + self.rng.random() * (nests[p1] - nests[p2]) * discovered
            for i in range(self.n_nests):
                f_new = self._fitness(self._to_mask(rebuilt[i]))[0]
                if f_new > fit[i]:
                    nests[i], fit[i] = rebuilt[i], f_new

            best = int(fit.argmax())
            if fit[best] > best_fit:
                best_nest, best_fit = nests[best].copy(), fit[best]
            history.append(float(best_fit))

        mask = self._to_mask(best_nest)
        fitness, auc = self._fitness(mask)
        return CuckooResult(mask=mask, fitness=float(fitness), cv_auc=float(auc),
                            history=history, evaluations=len(self._cache))
