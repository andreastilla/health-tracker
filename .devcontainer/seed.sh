#!/usr/bin/env bash
# Fills the first account (created from the app's first page) with believable fake data.
# Replaces that account's data: profile, weight, plan, diary, program and sessions.
set -euo pipefail
cd "$(dirname "$0")/.."
# The app container writes the database as root.
sudo env DATA_DIR="$HOME/health-tracker-data" "$HOME/.bun/bin/bun" scripts/seed-dev.ts
