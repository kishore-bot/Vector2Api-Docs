#!/usr/bin/env bash
# run.sh            the server for the website
# run.sh chat       talk with Vecto in this terminal
# run.sh test       the tests (no key, no network)
set -euo pipefail
cd "$(dirname "$0")"
export PATH="$HOME/.local/bin:$PATH"
command -v uv >/dev/null || { echo "Install uv first: https://docs.astral.sh/uv/"; exit 1; }
# Outside the Windows folder: much faster in WSL.
export UV_PROJECT_ENVIRONMENT="$HOME/.cache/vecto-agent/venv" PYTHONDONTWRITEBYTECODE=1
[ -d "$UV_PROJECT_ENVIRONMENT" ] || echo "First start: downloading the packages. This can take a few minutes."
# Your key goes into .env, which Git ignores, and never into .env.example, which it does not.
if [ ! -e .env ] && [ "${1:-serve}" != test ]; then
  (umask 077; cp .env.example .env)
  echo "Made agent/.env. Put your key into it after NVIDIA_API_KEY= and start again."
  [ "${1:-serve}" != window ] || read -rp "Press Enter to close. "
  exit 1
fi
case "${1:-serve}" in
# For Start-Agent.cmd: the window stays open, so that a message can be read.
window) uv run -q --frozen --no-dev python -m vecto serve || read -rp "Press Enter to close. " ;;
test) exec uv run -q --frozen python -m pytest -q -p no:cacheprovider ;;
*) exec uv run -q --frozen --no-dev python -m vecto "${1:-serve}" ;;
esac
