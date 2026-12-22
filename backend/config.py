import os
from pathlib import Path

DEFAULT_DATABASE = Path(__file__).resolve().parent.parent / "data" / "accountable.db"


def database_path() -> Path:
    """Where the data is kept. The tests set ACCOUNTABLE_DB, so they never touch real data."""
    return Path(os.environ.get("ACCOUNTABLE_DB") or DEFAULT_DATABASE)
