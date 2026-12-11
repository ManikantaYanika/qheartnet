"""Runtime settings, read from environment variables."""

import os
import sys
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parent.parent


def _load_dotenv(path: Path) -> None:
    """Read backend/.env for local runs. Real environment variables (e.g. HF Space secrets) win."""
    if not path.is_file():
        return
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        if value.strip():
            os.environ.setdefault(key.strip(), value.strip())


if os.getenv("QHEARTNET_SKIP_DOTENV") != "1":
    _load_dotenv(BACKEND_ROOT / ".env")

ML_DIR = Path(os.getenv("QHEARTNET_ML_DIR", BACKEND_ROOT.parent / "ml")).resolve()
ARTIFACTS_DIR = Path(os.getenv("QHEARTNET_ARTIFACTS_DIR", ML_DIR / "artifacts")).resolve()

# Make the shared `qheartnet_ml` package importable (model definition and
# preprocessing classes are needed to load the saved pipeline).
if str(ML_DIR) not in sys.path:
    sys.path.insert(0, str(ML_DIR))

ALLOWED_ORIGINS = [o.strip() for o in os.getenv(
    "ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",") if o.strip()]

SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
# Public (publishable / anon) key: the same one the web app ships with. The API calls Supabase
# *as the signed-in user* (their access token + this key), so row-level security decides what
# each user can read, insert or delete. No secret key is needed on the server.
_PROJECT_URL = "https://pzjdtwscxbkzfehpqgbu.supabase.co"
_PROJECT_PUBLISHABLE_KEY = "sb_publishable_bw3j9DdbO0w-Azm1L7Ze0w_AsPDGM2s"
SUPABASE_PUBLIC_KEY = (os.getenv("SUPABASE_PUBLISHABLE_KEY") or os.getenv("SUPABASE_ANON_KEY")
                       or (_PROJECT_PUBLISHABLE_KEY if SUPABASE_URL == _PROJECT_URL else ""))
SUPABASE_TABLE = os.getenv("SUPABASE_TABLE", "predictions")
