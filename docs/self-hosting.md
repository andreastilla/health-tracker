# Installarla per conto tuo (senza dominio)

Come far girare l'app su una tua macchina, raggiungibile da internet per te e per qualche amico, **senza comprare un dominio** e **senza Cloudflare**:

- **Tailscale Funnel** dà all'app un indirizzo pubblico in HTTPS, tipo `https://mio-pc.tail1234.ts.net`. Tailscale si installa solo sulla tua macchina: chi usa l'app apre il link nel browser e basta. Nessuna porta da aprire sul router.
- **Gmail** spedisce le email con il codice per entrare (al posto di Resend, che vuole un dominio tuo).
- **Regolo** fa funzionare il coach AI (facoltativo).

Costo: zero, a parte il consumo di Regolo.

Se parti da un mini PC da preparare (Ubuntu Server, CasaOS, Nextcloud e Immich insieme all'app): [home-server.md](home-server.md).

## Cosa serve

- Una macchina **sempre accesa** con Docker e git: un PC o un mini-PC con Linux, un Mac, un Raspberry Pi 4/5, o un server in cloud. Quando è spenta l'app non risponde (l'allenamento già aperto sul telefono continua a funzionare senza rete e si sincronizza dopo).
- Un account Google con la **verifica in due passaggi** attiva (serve per la password per le app).
- Un account [Tailscale](https://tailscale.com) (gratis).
- Facoltativo: un account [Regolo](https://regolo.ai) per il coach.

## 1. Il codice

```sh
git clone https://github.com/andreastilla/health-tracker.git
cd health-tracker
cp .env.example .env
```

## 2. La password per le app di Gmail

1. Vai su <https://myaccount.google.com/apppasswords> (se non c'è la voce, prima attiva la verifica in due passaggi).
2. Crea una password chiamata per esempio `health-tracker`: Google mostra 16 lettere. Copiale (senza spazi): è la `SMTP_PASSWORD`.

Le email partono dal tuo indirizzo Gmail, che quindi vedranno anche gli amici. Se preferisci, crea un Gmail apposta per l'app. Gmail ne permette circa 500 al giorno: per 10 persone avanza.

## 3. Tailscale e Funnel

1. Installa Tailscale sulla macchina (<https://tailscale.com/download>) ed entra: su Linux `sudo tailscale up`.
2. Nel pannello di Tailscale (<https://login.tailscale.com/admin/dns>) attiva **HTTPS Certificates**.
3. Accendi Funnel verso l'app (porta 3000):
   ```sh
   sudo tailscale funnel --bg 3000
   ```
   La prima volta il comando può stampare un link per abilitare Funnel nel tuo account: aprilo, conferma e rilancia il comando.
4. `tailscale funnel status` mostra l'indirizzo pubblico, tipo `https://mio-pc.tail1234.ts.net`. Il nome viene dal nome della macchina: se vuoi cambiarlo, rinominala nel pannello di Tailscale prima di questo passo.

## 4. Il file `.env`

Apri `.env` e compila queste righe (togliendo il `#` davanti a quelle commentate):

```
REGOLO_API_KEY=la-tua-chiave-regolo       # vuota = niente coach
TAILSCALE_FUNNEL=1
SMTP_USER=tuoindirizzo@gmail.com
SMTP_PASSWORD=le16letteredigoogle
PUBLIC_URL=https://mio-pc.tail1234.ts.net
```

Le righe `TS_AUTHKEY`, `BACKUP_S3_*`, `CLOUDFLARE_*` e `GOOGLE_*` lasciale vuote.

`TAILSCALE_FUNNEL=1` è importante: dice all'app come riconoscere chi arriva da internet. Senza, tratterebbe ogni visitatore come se fosse in casa tua: chiunque potrebbe creare l'account principale finché non c'è, e i limiti sui tentativi di accesso sbagliati non distinguerebbero i visitatori tra loro.

## 5. Avvio

```sh
docker compose up -d --build
curl http://localhost:3000/api/health      # deve rispondere {"status":"ok",...}
```

I dati vanno in `~/health-tracker-data` (database, chiavi delle notifiche, backup). Per metterli altrove: `HEALTH_TRACKER_DATA_DIR=/percorso` nel `.env`.

## 6. Il tuo account (l'amministratore)

Il primo account diventa il proprietario dell'app e l'unico che può invitare. Da internet non si può creare: crealo **dalla macchina stessa**, aprendo <http://localhost:3000/accedi>, oppure da un dispositivo collegato al tuo Tailscale aprendo l'indirizzo `ts.net`.

## 7. Invitare gli amici

Impostazioni → Account → **Invita un amico**: mandagli il link. Lo aprono, scrivono la loro email, ricevono il codice dal tuo Gmail ed entrano. Per entrare le volte dopo: email → codice.

Su iPhone: apri il link in **Safari** → Condividi → **Aggiungi alla schermata Home**. Così è un'app vera e propria e riceve anche i promemoria.

## 8. Aggiornare

Quando l'app originale riceve novità:
1. Su GitHub, nel tuo fork: **Sync fork** → Update branch.
2. Sulla macchina:
   ```sh
   cd health-tracker && git pull && docker compose up -d --build
   ```

## 9. Backup

Ogni notte alle 3 l'app copia il database in `~/health-tracker-data/backups/` e tiene le ultime 14 copie. Copia ogni tanto quella cartella anche fuori dalla macchina (un disco esterno, il cloud): se la macchina si rompe, i dati sono lì.

## Cosa non ti serve

- `docker-compose.prod.yml`, `scripts/deploy-release.sh` e i workflow GitHub `Release` e `Deploy to host`: sono il deploy automatico sul server dell'autore originale. Nel tuo fork disattiva il workflow Release (GitHub → Actions → Release → Disable workflow), altrimenti a ogni sync prova a pubblicare e fallisce.
- L'app iOS nativa (`ios/`): punta al server dell'autore originale e per farne una propria servono un Mac con Xcode e un account Apple. La PWA (punto 7) fa lo stesso.

## Privacy

Se inviti altre persone, il titolare dei loro dati (anche sanitari: peso, misure, diario) sei tu. Prima di invitarle, adatta la pagina `/privacy` (`src/web/routes/privacy.tsx` e i testi in `src/web/i18n/*/auth.ts`) e `docs/privacy/registro-trattamenti.md` con i tuoi riferimenti e i servizi che usi davvero: Google (Gmail) per le email e Tailscale per la rete al posto di Resend e Cloudflare.
