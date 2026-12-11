# QHeartNet API image (Render, or any Docker host; Hugging Face Spaces uses port 7860).
# Build from the repository root:  docker build -f backend/Dockerfile -t qheartnet-api .
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    QHEARTNET_ML_DIR=/app/ml \
    MPLCONFIGDIR=/tmp/matplotlib

WORKDIR /app

COPY backend/requirements.txt backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt

COPY ml/qheartnet_ml ml/qheartnet_ml
COPY ml/data ml/data
COPY ml/artifacts ml/artifacts
COPY backend/app backend/app

# Hugging Face Spaces runs containers as a non-root user on port 7860.
RUN useradd -m -u 1000 appuser
USER appuser

WORKDIR /app/backend
EXPOSE 7860
# Render sets $PORT; other hosts fall back to 7860.
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-7860}"]
