"""Hybrid Quantum Convolutional Neural Network (PennyLane + PyTorch).

Circuit for n qubits (one qubit per selected clinical feature):

1. Encoding   - each feature angle x_i is loaded with RY(x_i) on qubit i.
2. Convolution - a 2-qubit parameterized block on neighbouring qubits
                 (brick pattern: even pairs, then odd pairs). Parameters are
                 shared inside a layer, like a CNN filter.
3. Pooling    - pairs of qubits are merged: a controlled rotation passes
                 information from one qubit to its neighbour, then only the
                 neighbour stays active. This halves the active qubits.
4. Steps 2-3 repeat until two qubits remain.
5. Measurement - Pauli-Z expectation values of the remaining qubits.
6. A small classical neural network turns them into the outcome logit.
"""

import numpy as np
import pennylane as qml
import torch
from torch import nn

CONV_PARAMS = 6
POOL_PARAMS = 3


def circuit_structure(n_qubits: int) -> list[dict]:
    """Conv/pool layout for n qubits. Also used to draw the circuit in the web app."""
    if n_qubits < 3:
        raise ValueError("A QCNN needs at least 3 qubits to perform pooling")
    active, layers = list(range(n_qubits)), []
    while len(active) > 2:
        conv = [(active[i], active[i + 1]) for i in range(0, len(active) - 1, 2)]
        conv += [(active[i], active[i + 1]) for i in range(1, len(active) - 1, 2)]
        pool = [(active[i], active[i + 1]) for i in range(0, len(active) - 1, 2)]  # (source, sink)
        kept = [sink for _, sink in pool] + ([active[-1]] if len(active) % 2 else [])
        layers.append({"conv": conv, "pool": pool, "active_in": list(active), "active_out": sorted(kept)})
        active = sorted(kept)
    return layers


def _conv(p, w0, w1):
    qml.RY(p[0], wires=w0)
    qml.RY(p[1], wires=w1)
    qml.CNOT(wires=[w0, w1])
    qml.RY(p[2], wires=w0)
    qml.RY(p[3], wires=w1)
    qml.CNOT(wires=[w1, w0])
    qml.RY(p[4], wires=w0)
    qml.RY(p[5], wires=w1)


def _pool(p, source, sink):
    qml.CRZ(p[0], wires=[source, sink])
    qml.PauliX(wires=source)
    qml.CRX(p[1], wires=[source, sink])
    qml.RY(p[2], wires=sink)


def make_qnode(n_qubits: int):
    layers = circuit_structure(n_qubits)
    readout = layers[-1]["active_out"]
    dev = qml.device("default.qubit", wires=n_qubits)

    @qml.qnode(dev, interface="torch", diff_method="backprop")
    def qnode(inputs, conv_w, pool_w):
        qml.AngleEmbedding(inputs, wires=range(n_qubits), rotation="Y")
        for li, layer in enumerate(layers):
            for w0, w1 in layer["conv"]:
                _conv(conv_w[li], w0, w1)
            for source, sink in layer["pool"]:
                _pool(pool_w[li], source, sink)
        return [qml.expval(qml.PauliZ(w)) for w in readout]

    return qnode, layers, readout


class HybridQCNN(nn.Module):
    def __init__(self, n_qubits: int, head_hidden: int = 4):
        super().__init__()
        self.n_qubits = n_qubits
        self.qnode, self.layers, self.readout = make_qnode(n_qubits)
        n_layers = len(self.layers)
        self.conv_w = nn.Parameter(torch.rand(n_layers, CONV_PARAMS) * 2 * np.pi)
        self.pool_w = nn.Parameter(torch.rand(n_layers, POOL_PARAMS) * 2 * np.pi)
        self.head = nn.Sequential(
            nn.Linear(len(self.readout), head_hidden), nn.Tanh(), nn.Linear(head_hidden, 1)
        )

    def quantum_features(self, x: torch.Tensor) -> torch.Tensor:
        out = self.qnode(x, self.conv_w, self.pool_w)
        return torch.stack(list(out), dim=-1).to(torch.float32)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.head(self.quantum_features(x)).squeeze(-1)

    def parameter_counts(self) -> dict:
        q = self.conv_w.numel() + self.pool_w.numel()
        c = sum(p.numel() for p in self.head.parameters())
        return {"quantum": q, "classical": c, "total": q + c}

    def draw(self) -> str:
        x = torch.zeros(self.n_qubits)
        return qml.draw(self.qnode, decimals=None)(x, self.conv_w.detach(), self.pool_w.detach())

    def draw_png(self, path) -> None:
        import matplotlib
        matplotlib.use("Agg")
        x = torch.zeros(self.n_qubits)
        fig, _ = qml.draw_mpl(self.qnode, decimals=None, style="black_white")(
            x, self.conv_w.detach(), self.pool_w.detach())
        fig.savefig(path, dpi=160, bbox_inches="tight")
        matplotlib.pyplot.close(fig)
