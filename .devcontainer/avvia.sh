#!/usr/bin/env bash
# One command to try the app in a codespace: installs Bun the first time, then starts the app.
cd "$(dirname "$0")/.."
[ -x "$HOME/.bun/bin/bun" ] || bash .devcontainer/setup.sh
bash .devcontainer/start.sh
