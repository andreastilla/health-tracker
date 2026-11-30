#!/usr/bin/env bash
# Runs at every start of the codespace: gets the latest version of this branch and starts the app.
set -uo pipefail
cd "$(dirname "$0")/.."

# Latest version of the branch, only if nothing was changed by hand here.
if [ -z "$(git status --porcelain --untracked-files=no)" ]; then
  git pull --ff-only || echo "!! Aggiornamento del branch non riuscito: parto con la versione che c'è."
fi

# Docker starts together with the codespace: wait for it.
for _ in $(seq 1 60); do docker info >/dev/null 2>&1 && break; sleep 2; done

docker compose up -d --build

echo
echo "=================================================================="
echo " NunMollapp è partita. Apri la scheda PORTE (Ports) e il link della"
echo " porta 3000, oppure il pulsante 'Open in Browser' nell'avviso."
echo
echo " Dati finti:          bash .devcontainer/seed.sh"
echo " Codice per entrare:  bash .devcontainer/code.sh"
echo "=================================================================="
