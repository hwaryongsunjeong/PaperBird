"""Load only the .env beside this file. Never search parent directories or print values."""

from pathlib import Path

from dotenv import load_dotenv


def load_local_env(path: Path | None = None) -> None:
    target = path if path is not None else Path(__file__).parent / ".env"
    load_dotenv(dotenv_path=target, override=False, interpolate=False, encoding="utf-8-sig")
