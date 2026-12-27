"""Reads agent/.env. The key stays in this process: it is never printed or sent to the browser."""

import os
from dataclasses import dataclass
from pathlib import Path

from pydantic import SecretStr

FILE = Path(__file__).parent.parent / ".env"


class SettingsError(Exception):
    """A setting is missing or wrong. The text says what to do, never the value of the key."""


@dataclass(frozen=True)
class Settings:
    key: SecretStr
    model: str
    temperature: float
    top_p: float
    max_tokens: int
    thinking: bool
    thinking_web: bool
    port: int


def read(file: Path = FILE) -> Settings:
    values = _values(file) | {k: v for k, v in os.environ.items() if k == "NVIDIA_API_KEY" and v}
    key = values.get("NVIDIA_API_KEY", "")
    if not key:
        raise SettingsError(f"Put your key into {file} after NVIDIA_API_KEY=")
    if not key.startswith("nvapi-") or len(key) < 40:
        raise SettingsError("NVIDIA_API_KEY is not a complete key. It starts with nvapi- and is about 70 letters long.")
    try:
        return Settings(
            key=SecretStr(key),
            model=values.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-super-vl-120b-a12b"),
            temperature=float(values.get("TEMPERATURE", 1)),
            top_p=float(values.get("TOP_P", 0.95)),
            max_tokens=int(values.get("MAX_TOKENS", 16384)),
            thinking=values.get("THINKING", "true").lower() == "true",
            thinking_web=values.get("THINKING_WEB", "false").lower() == "true",
            port=int(values.get("PORT", 4180)),
        )
    except ValueError as wrong:
        raise SettingsError(f"A number in {file} is wrong: {wrong}") from None


def _values(file: Path) -> dict[str, str]:
    if not file.exists():
        return {}
    found = {}
    for line in file.read_text(encoding="utf-8-sig").splitlines():
        name, equals, value = line.partition("=")
        if equals and not name.lstrip().startswith("#"):
            found[name.strip()] = value.strip().strip("\"'")
    return found
