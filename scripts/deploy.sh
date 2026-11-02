#!/bin/bash
#
# Deploy on victus: update the checkout, back up the database, build the image for that commit,
# restart, and prove the app answers. If it does not, go back to the previous image.
#
#   ./scripts/deploy.sh            # latest origin/main
#   ./scripts/deploy.sh <commit>   # a specific commit (e.g. to go back)
#
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
ENV_FILE="$ROOT/.env"
COMPOSE=(docker compose -f docker-compose.prod.yml)
HEALTH_TIMEOUT=90

log() { printf '\n\033[1m==> %s\033[0m\n' "$1"; }
fail() { printf '\033[31mFAILED: %s\033[0m\n' "$1" >&2; exit 1; }

[ -f "$ENV_FILE" ] || fail ".env missing (copy .env.example and fill it)"
grep -q '^REGOLO_API_KEY=.' "$ENV_FILE" || echo "warning: REGOLO_API_KEY empty, the coach will be off"
grep -q '^BACKUP_ENCRYPTION_KEY=.' "$ENV_FILE" || echo "warning: BACKUP_ENCRYPTION_KEY empty, no off-site backups"

set_version() {
  if grep -q '^APP_VERSION=' "$ENV_FILE"; then sed -i "s/^APP_VERSION=.*/APP_VERSION=$1/" "$ENV_FILE"; else echo "APP_VERSION=$1" >> "$ENV_FILE"; fi
}

log "Updating the checkout"
git fetch --quiet origin
REF="${1:-origin/main}"
[[ "$REF" =~ ^[A-Za-z0-9._/-]+$ ]] || fail "bad ref: $REF"
git checkout --quiet --detach "$REF"
VERSION="$(git rev-parse --short=10 HEAD)"
PREVIOUS="$(grep '^APP_VERSION=' "$ENV_FILE" | cut -d= -f2 || true)"
echo "deploying $VERSION (running: ${PREVIOUS:-none})"

if [ -n "$("${COMPOSE[@]}" ps -q app 2>/dev/null)" ]; then
  log "Backing up the database"
  "${COMPOSE[@]}" exec -T app bun scripts/backup.ts || fail "backup failed, nothing deployed"
fi

log "Building"
APP_VERSION="$VERSION" "${COMPOSE[@]}" build app

log "Starting"
set_version "$VERSION"
"${COMPOSE[@]}" up -d

log "Waiting for the app"
for _ in $(seq 1 $((HEALTH_TIMEOUT / 3))); do
  status="$(docker inspect -f '{{.State.Health.Status}}' "$("${COMPOSE[@]}" ps -q app)" 2>/dev/null || echo starting)"
  if [ "$status" = healthy ]; then
    docker image ls health-tracker --format '{{.Tag}}' | grep -v -e "^$VERSION$" -e "^${PREVIOUS:-none}$" | xargs -r -I{} docker image rm -f health-tracker:{} > /dev/null || true
    printf '\033[32mOK: health-tracker %s is up\033[0m\n' "$VERSION"
    exit 0
  fi
  sleep 3
done

"${COMPOSE[@]}" logs --tail 40 app || true
if [ -n "$PREVIOUS" ] && docker image inspect "health-tracker:$PREVIOUS" > /dev/null 2>&1; then
  log "Rolling back to $PREVIOUS"
  set_version "$PREVIOUS"
  "${COMPOSE[@]}" up -d
  git checkout --quiet --detach "$PREVIOUS" || true
fi
fail "$VERSION did not become healthy"
