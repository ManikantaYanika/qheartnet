#!/usr/bin/env bash
# Assembles a Hugging Face Space (Docker SDK) folder for the QHeartNet API.
# Usage (from repository root):  bash deploy/build_hf_space.sh  [output_dir]
# Then push the output folder to your Space's git repository.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="${1:-$ROOT/deploy/hf-space}"

if [ ! -f "$ROOT/ml/artifacts/pipeline.joblib" ]; then
  echo "Trained artifacts missing. Run: cd ml && python train.py" >&2
  exit 1
fi

rm -rf "$OUT"
mkdir -p "$OUT/ml"
cp -r "$ROOT/backend" "$OUT/backend"
rm -rf "$OUT/backend/tests" "$OUT/backend/.env" "$OUT/backend/__pycache__" "$OUT/backend/app/__pycache__"
cp -r "$ROOT/ml/qheartnet_ml" "$OUT/ml/qheartnet_ml"
cp -r "$ROOT/ml/data" "$OUT/ml/data"
cp -r "$ROOT/ml/artifacts" "$OUT/ml/artifacts"
find "$OUT" -name "__pycache__" -type d -prune -exec rm -rf {} +
cp "$ROOT/backend/Dockerfile" "$OUT/Dockerfile"

cat > "$OUT/README.md" <<'EOF'
---
title: QHeartNet API
emoji: 🫀
colorFrom: purple
colorTo: blue
sdk: docker
app_port: 7860
pinned: false
---

FastAPI service for QHeartNet: a hybrid Quantum CNN with Cuckoo-optimized qubit selection for
heart-failure outcome prediction. Academic research prototype, not clinically validated.

Health check: `/api/health` · Interactive docs: `/docs`
EOF

echo "Hugging Face Space folder ready: $OUT"
