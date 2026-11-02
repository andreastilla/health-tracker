# Health Tracker

Piano di salute personale, self-hosted. Alimentazione (piano settimanale, lista della spesa, diario), allenamento (schede e sessioni), progressi e un coach AI. Spec: [SPEC.md](SPEC.md).

Stack: Bun · Hono · Drizzle + SQLite · React + Vite · TanStack Router/Query · Tailwind · PWA.

## Sviluppo

```sh
bun install
bun run dev        # API su :3000, web su :5173 (proxy /api → :3000)
```

| Script | Cosa fa |
| --- | --- |
| `bun run typecheck` | `tsc --noEmit` |
| `bun test` | test |
| `bun run db:generate` | genera migrazione da `src/server/db/schema.ts` (applicata all'avvio) |
| `bun run db:studio` | Drizzle Studio |

Il DB è in `./data/health.sqlite` (override con `DATA_DIR`).

Configurazione in `.env` (vedi `.env.example`, Bun lo carica da solo). `REGOLO_API_KEY` abilita il coach.

## Produzione (victus, via Tailscale)

L'app gira su `victus` in `~/health-tracker`, all'indirizzo `https://health-tracker.tail134f9a.ts.net`. Il compose di produzione (`docker-compose.prod.yml`) affianca all'app un container Tailscale che le dà un nodo e un certificato propri. Sull'host non è pubblicata nessuna porta.

```sh
ssh pana@victus
cd ~/health-tracker && ./scripts/deploy.sh          # ultimo main: backup, build, avvio, verifica, rollback se non risponde
./scripts/deploy.sh <commit>                         # una versione precisa
```

Dati in `~/health-tracker-data` (`health.sqlite`, `vapid.json`, `backups/`). La CI (GitHub Actions) esegue typecheck, test e build a ogni push.

### Backup

- Ogni notte dalle 3 (`BACKUP_HOUR`) l'app fa una copia coerente del DB in `backups/` (`VACUUM INTO`) e tiene le ultime 14.
- Con `BACKUP_S3_*` e `BACKUP_ENCRYPTION_KEY` la stessa copia va anche su Cloudflare R2, compressa e cifrata (AES-256-GCM), sotto `health-tracker/`, e resta 30 giorni.
- `BACKUP_ENCRYPTION_KEY` va conservata anche in un password manager: senza, le copie su R2 non si possono leggere.

```sh
docker compose -f docker-compose.prod.yml exec app bun scripts/backup.ts                # backup adesso
docker compose -f docker-compose.prod.yml exec app bun scripts/backup.ts list           # copie su R2
docker compose -f docker-compose.prod.yml exec app bun scripts/backup.ts restore KEY /data/ripristino.sqlite
```

Per ripristinare: fermare l'app, mettere il file al posto di `health.sqlite` togliendo `-wal` e `-shm`, riavviare.

### In locale (Mac)

`docker compose up -d --build` e `tailscale serve --bg 3000` avviano la versione semplice, senza nodo Tailscale dedicato.
