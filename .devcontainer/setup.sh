#!/usr/bin/env bash
# Runs once, when the codespace is created: installs Bun and the project's packages.
set -euo pipefail
curl -fsSL https://bun.sh/install | bash
~/.bun/bin/bun install
