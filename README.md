# Health Tracker

Piano di salute personale, self-hosted. Primo modulo: **nutrizione** (piano settimanale, catalogo prodotti con barcode, inventario frigo, diario). Spec: [SPEC.md](SPEC.md).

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

Configurazione in `.env` (vedi `.env.example`, Bun lo carica da solo). `REGOLO_API_KEY` abilita la lettura delle etichette nutrizionali da foto.

## Produzione (server di casa + Tailscale)

```sh
docker compose up -d --build
tailscale serve --bg 3000      # HTTPS su https://<macchina>.<tailnet>.ts.net
```

L'HTTPS di `tailscale serve` è necessario per fotocamera (barcode) e installazione PWA. Dati in `~/health-tracker-data` (override con `HEALTH_TRACKER_DATA_DIR`); backup = copia di `health.sqlite`.
