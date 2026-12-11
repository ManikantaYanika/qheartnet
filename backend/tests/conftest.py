"""Keep tests independent of a developer's local backend/.env."""

import os

os.environ["QHEARTNET_SKIP_DOTENV"] = "1"
