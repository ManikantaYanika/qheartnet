"""Model factories and a shared PyTorch training loop.

All models use class weighting for the ~32% minority (death) class so that
comparisons are made under the same imbalance handling.
"""

import numpy as np
import torch
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from torch import nn

from .config import MLP, QCNN, SEED
from .qcnn import HybridQCNN


def set_seed(seed: int = SEED) -> None:
    np.random.seed(seed)
    torch.manual_seed(seed)


def train_torch(model: nn.Module, X: np.ndarray, y: np.ndarray, epochs: int, batch_size: int,
                lr: float, weight_decay: float, seed: int = SEED) -> nn.Module:
    gen = torch.Generator().manual_seed(seed)
    Xt = torch.tensor(X, dtype=torch.float32)
    yt = torch.tensor(y, dtype=torch.float32)
    pos_weight = torch.tensor((len(y) - y.sum()) / max(y.sum(), 1), dtype=torch.float32)
    loss_fn = nn.BCEWithLogitsLoss(pos_weight=pos_weight)
    opt = torch.optim.Adam(model.parameters(), lr=lr, weight_decay=weight_decay)
    model.train()
    for _ in range(epochs):
        perm = torch.randperm(len(Xt), generator=gen)
        for start in range(0, len(Xt), batch_size):
            idx = perm[start:start + batch_size]
            opt.zero_grad()
            loss = loss_fn(model(Xt[idx]), yt[idx])
            loss.backward()
            opt.step()
    model.eval()
    return model


@torch.no_grad()
def torch_proba(model: nn.Module, X: np.ndarray) -> np.ndarray:
    model.eval()
    return torch.sigmoid(model(torch.tensor(X, dtype=torch.float32))).numpy()


class MLPNet(nn.Module):
    def __init__(self, n_in: int, hidden=MLP["hidden"]):
        super().__init__()
        layers, prev = [], n_in
        for h in hidden:
            layers += [nn.Linear(prev, h), nn.ReLU()]
            prev = h
        layers.append(nn.Linear(prev, 1))
        self.net = nn.Sequential(*layers)

    def forward(self, x):
        return self.net(x).squeeze(-1)


def fit_qcnn(X_angles, y, seed=SEED) -> HybridQCNN:
    set_seed(seed)
    model = HybridQCNN(n_qubits=X_angles.shape[1])
    return train_torch(model, X_angles, y, QCNN["epochs"], QCNN["batch_size"], QCNN["lr"],
                       QCNN["weight_decay"], seed)


def fit_mlp(X, y, seed=SEED) -> MLPNet:
    set_seed(seed)
    model = MLPNet(X.shape[1])
    return train_torch(model, X, y, MLP["epochs"], MLP["batch_size"], MLP["lr"], MLP["weight_decay"], seed)


def fit_logreg(X, y, seed=SEED):
    return LogisticRegression(class_weight="balanced", max_iter=1000, random_state=seed).fit(X, y)


def fit_forest(X, y, seed=SEED):
    return RandomForestClassifier(n_estimators=300, max_depth=5, min_samples_leaf=3,
                                  class_weight="balanced_subsample", random_state=seed,
                                  n_jobs=-1).fit(X, y)
