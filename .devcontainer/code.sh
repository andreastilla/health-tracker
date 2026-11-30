#!/usr/bin/env bash
# Without an email service the sign-in codes are only written in the app's log: this shows the last one.
cd "$(dirname "$0")/.."
line=$(docker compose logs app 2>/dev/null | grep "email not sent" | tail -1)
if [ -z "$line" ]; then
  echo "Nessun codice ancora: chiedilo dalla pagina di accesso e rilancia questo comando."
else
  echo "$line" | sed 's/.*email not sent (no RESEND_API_KEY) to /Per /'
fi
