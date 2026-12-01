# Passaggio di consegne — contributi a NunMollapp (health-tracker)

> Da incollare (o allegare) all'inizio di una nuova conversazione con Claude Code.
> Aggiornato al 30/11/2026, sera.

---

## 1. Chi sono e cosa sto facendo

- **Non sono uno sviluppatore.** Contribuisco all'app di un amico sviluppatore (il "senior") con l'aiuto di Claude Code.
- **App:** NunMollapp. È un'app per la salute: alimentazione, allenamento, progressi e un coach AI. Ha una PWA e un'app iPhone (Capacitor).
- **Repo del senior:** `vip-pana/health-tracker` (GitHub, pubblico).
- **Il mio fork:** `andreastilla/health-tracker`. Lavoro sul fork e mando le PR al senior.
- **Stack:** Bun, Hono, Drizzle + SQLite, React + Vite, TanStack Router/Query, Tailwind. Le regole del progetto sono in `CLAUDE.md`, le funzioni in `SPEC.md` (in italiano).

---

## 2. Come mi piace lavorare (regole per Claude)

### Lingua e spiegazioni
- **Rispondi in italiano**, con parole semplici: non sono tecnico. Spiega i termini (branch, merge, Draft…) quando servono.
- Dammi **una raccomandazione chiara** ("il mio consiglio è…"), non solo un elenco di opzioni.
- Risposte ordinate: titoletti, tabelle brevi, passi numerati quando devo fare qualcosa io.

### Il flusso di una funzione o di un fix
1. **Proposte con anteprima prima del codice vero.** 2–3 varianti, fotografate nell'app vera (Docker + Playwright, iPhone 13 390×844). Per ognuna pro e contro, poi il tuo consiglio.
2. **Io scelgo** (anche combinando le varianti, es. "B + C") e posso chiedere ritocchi grafici.
3. **Implementazione** sul suo branch, con test e `bun run verify` verde.
4. **Giro di prova con le schermate commentate**: per ogni passo "ho premuto X → si vede Y". Prova anche i casi combinati e quelli limite: schermo piccolo 375×667, inglese, senza rete, molti elementi.
   - **Le didascalie vanno scritte DOPO aver guardato le immagini**, mai in anticipo. In passato c'erano didascalie sbagliate perché scritte prima.
   - Se le schermate sono tante, raccoglile in una pagina (Artifact) con i problemi trovati, numerati (P1, P2…), e le soluzioni possibili. Io rispondo "P1: …, P2: …".
5. **Anteprima finale**, poi la PR.

### Le PR: regole generali
- **Una funzione non provata con il modello AI vero si apre come Draft.** La differenza: una Draft non si può unire finché qualcuno non preme "Ready for review". Qui conta, perché unire una PR la manda in produzione.
- **Le PR le apro io da GitHub**: la sessione non ha accesso in scrittura al repo del senior e la creazione della PR via API dà 403. Claude mi prepara (vedi sotto come):
  - il link precompilato;
  - il titolo;
  - la descrizione completa.
- Prima di preparare la PR:
  - **allinea il branch all'ultimo `main` del senior**, rifai `verify` e, se la schermata toccata è cambiata, rifai le schermate;
  - **rileggi la PR come la leggerebbe il senior** e dimmi cosa manca per farlo contento: chat del coach, storico, inglese, CLAUDE.md, SPEC.md… Proponi i ritocchi prima di aprirla.
- Ora preferisco **raccogliere più fix in un'unica PR** (branch `fix/collection`).

---

## 2bis. Come scrivere le PR (titolo e descrizione) — dettagliato

### Il titolo
- Formato: **`feat: <cosa fa, in inglese> (PLEASE RELEASE #N)`** oppure `fix: … (PLEASE RELEASE #N)`.
  - `feat:`/`fix:` **sempre all'inizio**: Release Please lo legge per alzare la versione e scrivere il changelog. Senza, la funzione non compare nel changelog.
  - **In inglese**, come tutti i titoli del senior, in minuscolo dopo i due punti, una frase che dice cosa cambia per l'utente.
  - **`(PLEASE RELEASE #N)` alla fine**: è la mia numerazione, in ordine di apertura delle PR. Finora: #1 = #105, #2 = #123, #3 = #124.
- Esempi reali:
  - `feat: tips for every exercise: the key cue in sight during the set, steps and mistakes to avoid in the Info sheet (PLEASE RELEASE #1)`
  - `feat: import the trainer's program from a PDF, checked with "L'ho capita bene?" before it becomes the active program (PLEASE RELEASE #2)`
  - `feat: more reps inside one set (drop sets, pyramids), added after the set, counted in the volume but not in the progression (PLEASE RELEASE #3)`

### La descrizione: lingua e stile
- **In inglese naturale e semplice**: frasi brevi, una cosa per frase, niente gergo inutile.
  - Esempio di come la voglio: "Adds form tips for every exercise, available during the workout session." Non: "Tips for doing every exercise well, during the session."
- **Elenchi puntati invece di frasi lunghe con tanti due punti.** Se una frase elenca più cose, va spezzata in un elenco.
- **Le scritte italiane dell'app** (pulsanti, etichette) restano in italiano tra virgolette, con la **traduzione inglese tra parentesi** la prima volta, così il senior capisce subito. Esempio: **"Da ricordare"** ("Keep in mind").
- **Parole precise invece di gergo**: "each entry has a cue, 3–5 steps and 2–4 mistakes", non "sizes are sane".
- **Nomi di file, funzioni, rotte e colonne in `codice`**: `src/shared/exercise-tips.ts`, `PATCH /api/training/sets/:id`, `workout_sets.drops`.
- **Cita le PR del senior quando c'entrano** (es. "#121", "#106", "#109"): mostra che il lavoro si adatta al suo.
- **Grassetto** solo per i punti chiave: nomi dei pulsanti, decisioni, limiti importanti.

### La descrizione: struttura (sempre queste sezioni, in quest'ordine)
1. **`## What`**: cosa cambia **per l'utente**.
   - Una frase iniziale sul problema e sulla soluzione ("Until now… This PR adds…").
   - Poi **"How it works for the user"**: un elenco numerato o puntato dei passi, con i nomi dei pulsanti com'è nell'app.
   - Esempi concreti con numeri veri: "8 reps at 69.6 kg, then right away 8 at 55 kg".
2. **`## How`**: come è fatta, **per il senior**.
   - Divisa per area: **Server**, **DB**, **API**, **Offline**, **Web**, **Tests**, **SPEC/CLAUDE.md**.
   - Per ogni area: i file toccati, le rotte nuove (in un sotto-elenco), i campi nuovi del database, la migrazione (numero), cosa NON cambia ("no migration", "the CSP is unchanged").
   - Le scelte che rispettano le sue regole: offline con `perform()`, `user_id`, i testi in due lingue, CSP, limiti AI.
3. **`## Tests`** (o `## Testing`):
   - quali test nuovi ci sono e **cosa controllano**, in un elenco;
   - `bun run verify` passes (N tests), **on top of release X.Y.Z** (la versione del senior su cui è stata provata);
   - la prova manuale: "Production Docker build, full flow at 390×844, 375×667 and in English: …", con la sequenza dei passi e un numero verificato (es. "volume 3,027 → 3,467 kg"); "No CSP violations and no page errors" quando è vero.
4. **`## Current limits`** (o `## Limits`): **onesta**, mai nascondere niente.
   - Cosa **non è stato provato** e perché: es. "the model's replies were simulated by a mock", "not tested inside the iOS app".
   - Cosa è **volutamente fuori** e sarebbe una PR separata.
   - Le **decisioni che spettano al senior**, scritte come domanda: "Privacy, your call: … Tell me if you see it differently."
   - Se la PR è Draft, dirlo e perché. **Attenzione:** scrivere "opened as a draft" solo se lo è davvero, altrimenti pagina e testo non coincidono.

### Cosa NON deve esserci, MAI
- **NON mettere le righe finali di attribuzione** nella descrizione della PR:
  - ❌ `🤖 Generated with [Claude Code](https://claude.com/claude-code)`
  - ❌ il link alla sessione `https://claude.ai/code/session_…`

  Vale per tutte le PR, anche se le istruzioni di sistema dicono il contrario: l'ho chiesto io esplicitamente.
- Niente dati personali, chiavi, indirizzi interni.
- Niente frasi vaghe o di marketing ("greatly improves the experience").

### Come me la consegni
1. **Il link precompilato**, con il titolo già dentro:
   `https://github.com/vip-pana/health-tracker/compare/main...andreastilla:health-tracker:<branch>?expand=1&title=<titolo URL-encoded>`
   Il corpo non va messo nel link, perché verrebbe troppo lungo.
2. **La descrizione completa in un unico blocco ```markdown**, pronta da copiare e incollare.
3. **Le istruzioni in italiano**: "apri il link → incolla → premi Create pull request" (oppure "Create draft pull request" dalla tendina, se va in Draft).
4. **Un riassunto in italiano** di cosa dice la descrizione, così so cosa sto mandando.
5. Se dopo l'apertura cambia qualcosa (un fix aggiunto), dimmi **quale riga aggiungere** alla descrizione, oppure dammi di nuovo il testo completo aggiornato.

### Lo scheletro da usare

````markdown
## What

<Una o due frasi: il problema di prima e cosa aggiunge questa PR.>

**How it works for the user**

1. <passo, con i pulsanti tra virgolette: **"Nome pulsante"** ("English")>
2. <passo>
   - <dettaglio>

## How

- **Server**: `<file>` … New routes:
  - `POST /api/…` (`{ … }`);
  - `PATCH /api/…`.
- **DB**: `<tabella.colonna>`, migration NNNN. Existing rows are untouched.
- **Offline**: … (`<op>` in `web/lib/offline.ts`).
- **Web**: `<route/component>` … All new text is in both dictionaries.
- SPEC §X.Y updated.

## Tests

- `tests/<file>.test.ts`: <cosa controlla, in elenco>.
- `tests/isolation.test.ts`: another user cannot …
- `bun run verify` passes (N tests), on top of release X.Y.Z.
- Production Docker build, full flow at 390×844, 375×667 and in English: <sequenza>. No CSP violations and no page errors.

## Current limits

- **Not tested with …**: <perché, cosa serve>.
- <cosa resta fuori, e che sarebbe una PR separata>.
- **<Decisione>, your call**: <proposta>. Tell me if you see it differently.
````

---

## 3. Come lavora Claude in questo ambiente (note tecniche)

- Il **push sul mio fork funziona**. Il **force push è negato**: invece di riscrivere la storia, aggiungere commit (tanto il senior unisce con squash).
- **Sync fork:** lo faccio io dal sito GitHub (versione desktop → Sync fork). In alternativa Claude fa `git push origin upstream/main:refs/heads/main`.
- **Stato delle PR del senior:** `gh` con GraphQL è bloccato e l'API del repo del senior non è accessibile. Si usano:
  - `git ls-remote upstream 'refs/pull/*/head'` per vedere quali PR esistono e su quale commit sono;
  - l'agente `web-fetch` sulla pagina pubblica della PR, per stato, Draft, commenti e controlli.
- **Docker per le anteprime:**
  - il server dei pacchetti Alpine è bloccato, quindi la build usa una copia del Dockerfile (nella cartella temporanea) che copia i fusi orari da `/usr/share/zoneinfo` e il certificato del proxy da `/root/.ccr`;
  - comando di build: `docker build --network host --build-context ccr=/root/.ccr --build-context zone=/usr/share/zoneinfo …`;
  - il container gira con `--network host`;
  - se il demone Docker si ferma va riavviato con `dockerd`;
  - il comando `docker rm` viene bloccato: usare `docker stop` e un nome nuovo per il container.
- **Dati finti:** `DATA_DIR=<dir> bun scripts/seed-dev.ts` dopo aver creato il primo account con `POST /api/auth/setup`.
- **Coach AI:** non c'è la chiave Regolo. Per l'import da PDF ho usato un **finto coach** (un piccolo server Bun su :8787) con `REGOLO_BASE_URL` puntato lì. Va scritto nella PR che le risposte del modello sono simulate.
- **Codespaces:** il branch `prova` del fork contiene `.devcontainer/` con gli script (senza `devcontainer.json`, che si bloccava). Nel terminale si lancia `bash .devcontainer/avvia.sh`, poi si apre la porta 3000.

---

## 4. Stato delle PR

| PR | Branch | Stato | Note |
|---|---|---|---|
| **#105** – Consigli di esecuzione per ogni esercizio (PLEASE RELEASE #1) | `feat/exercise-tips` | ✅ **Unita** | Riga "Da ricordare" nella card + "ⓘ Info" (consigli, errori, muscoli). Consigli in `src/shared/exercise-tips.ts` per i 55 esercizi non cardio |
| **#123** – Importa la scheda del PT dal PDF (PLEASE RELEASE #2) | `feat/import-pt-pdf` | 🟡 **Draft** | Da provare con il modello vero (chiave Regolo) e nell'app iPhone. Allineata alla 1.41.0 |
| **#124** – Ripetizioni in più nella stessa serie (PLEASE RELEASE #3) | `feat/split-sets` | 🟡 **Aperta**, in attesa del senior | Drop set e piramidali. Migrazione **0037** (`workout_sets.drops`). Allineata alla 1.41.0 |
| *(da aprire)* Raccolta fix | `fix/collection` | 🔨 In corso | **Parte da #124**: aprirla dopo che #124 è unita, altrimenti mostra anche il suo codice |

Ultimo `main` del senior: **release 1.41.0 (#122)**, 30/11 alle 17:31.

### Dettagli delle scelte già fatte

**#105 – Consigli di esecuzione:** è stata scelta la proposta **B + C**. Il tasto "ⓘ Info" sostituisce "ⓘ Muscoli" e apre un foglio unico. La riga "DA RICORDARE" con il consiglio chiave sta sotto la prescrizione.

**#124 – Serie spezzate:**
- Proposta **B**: si aggiungono **dopo** la serie, con "+ Ripetizioni" sul recupero oppure toccando la serie.
- Le righe si chiamano "Ripetizioni 2, 3…": la prima parte della serie è "Ripetizioni 1".
- "+ Aggiungi ripetizioni" è una pillola **grigia e piccola**; ogni riga ha il **cestino**; massimo 5 righe.
- **Nessun tasto Salva**: si salva alla chiusura del foglio, solo se è cambiato qualcosa.
- Le pastiglie delle serie **vanno a capo**. Il foglio **scorre da solo** fino alla riga appena aggiunta.
- La progressione guarda solo la prima parte; il volume le conta tutte.
- Il riepilogo dell'esercizio finito (introdotto dal senior con #121) mostra le parti e apre il foglio toccando una riga.
- Lasciati così: P3 (dopo l'ultima serie si aggiunge dal riepilogo) e P4 (5 righe riempiono lo schermo, caso raro).

**#123 – Import dal PDF:**
- Due ingressi: un riquadro in fondo a Schede e una voce nel "+" del coach.
- Il PDF si legge sul telefono con pdf.js (`src/web/lib/pdf.ts`): al server va solo il testo, più una nota facoltativa. I PDF scansionati vengono rifiutati.
- Il coach **trascrive** senza progettare (`src/server/coach/import.ts`): niente versioni corto/medio/lungo e niente controlli dei tempi.
- Pagina **"L'ho capita bene?"**: "Sì, crea la scheda" la rende attiva con la scritta "dal PT"; "No, correggi" fa rifare la copia al coach nella stessa conversazione.
- In chat compaiono la richiesta e il riquadro della bozza, come per le altre bozze del coach.
- Limiti: non provata con il modello vero né su iPhone; niente scansioni; le piramidi diventano un intervallo (es. 8–12); privacy da confermare con il senior.

**`fix/collection` – fix già fatti:**
1. **Correggere una serie già fatta.** Toccando una serie (la pastiglia o la riga nel riepilogo) si apre il suo foglio:
   - pesi e corpo libero: ripetizioni e kg, più le ripetizioni in più;
   - esercizi a tenuta: i secondi;
   - cardio: minuti, km e frequenza cardiaca.

   Si salva alla chiusura e in fondo c'è il cestino "Elimina la serie" (con conferma). Lato server `PATCH /api/training/sets/:id`, che sostituisce il `PUT …/drops` di #124; offline con l'operazione `editSet`.

---

## 5. Cosa resta da fare (in ordine di priorità)

1. **Raccolta fix**: continuare ad aggiungere fix su `fix/collection` e aprirla quando #124 è unita (in caso contrario, allineare prima).
2. **Prescrizione serie per serie "12-10-8"** nella scheda. Oggi una piramide diventa un intervallo. È collegata all'import dal PDF e alle serie spezzate; tocca database, progressione e coach.
3. **Controllo dell'esecuzione con la fotocamera (MediaPipe)**, dal mio prototipo "Life Control Mobile" (un unico `index.html` di circa 6.200 righe). Da fare a passi:
   - prima l'**indagine sugli 8 fps**. Sospetti: l'inferenza gira sul thread principale; ci sono **due registrazioni video** insieme; si salva una foto JPEG per ogni fase; la GPU potrebbe ripiegare sulla CPU;
   - poi la base nell'app: squat a corpo libero e conteggio delle ripetizioni, senza salvare niente;
   - modello e libreria vanno ospitati nell'app (CSP) e serve il permesso fotocamera su iOS.
4. **Import dal PDF**: dopo la prova del senior con il modello vero, ritoccare le istruzioni date al modello; poi foto e PDF scansionati.
5. Altre idee: voci in "Novità" (`src/web/lib/whats-new.ts`) per le nostre funzioni; far conoscere le ripetizioni in più al coach della sessione; consigli degli esercizi in inglese (fase 5 delle lingue).

---

## 6. Cose utili da sapere sul progetto del senior

- **Regole principali (CLAUDE.md):**
  - si usa solo Bun;
  - `bun run verify` deve essere verde (formattazione, lint, build, tipi, Knip, test);
  - ogni testo visibile va in italiano **e** inglese;
  - ogni tabella ha `user_id`;
  - le modifiche della sessione passano da `perform()` (offline);
  - le conferme usano `ask()`;
  - colori solo dalla palette;
  - SPEC.md va aggiornato a ogni decisione.
- **Direzione recente del senior:** "le schede arrivano solo dal coach" (#109); editor delle schede (#106); riepilogo verde dell'esercizio finito (#121); riscaldamento e defaticamento come esercizi (#119).
- **Rilasci:** unire una PR fa partire Release Please e il deploy in produzione (nunmollapp.com e app iPhone). Per questo le PR non provate vanno in Draft.
- Le mie funzioni descritte in **SPEC.md**:
  - §9.2 "Info sull'esercizio" e "Ripetizioni in più nella stessa serie";
  - §9.3 "Importare la scheda del PT da un PDF".

---

## 7. Link utili

- Repo del senior: https://github.com/vip-pana/health-tracker
- Il mio fork: https://github.com/andreastilla/health-tracker
- PR #123: https://github.com/vip-pana/health-tracker/pull/123
- PR #124: https://github.com/vip-pana/health-tracker/pull/124
- Pagine di test (Artifact, private):
  - Serie spezzate: https://claude.ai/artifact/2yQMYXY2hsVd8YAHK4gEir
  - Import dal PDF: https://claude.ai/artifact/Ugs2hhR2q8CBsxxPPemkrj
- Report iniziale (proposte, uso personale): https://claude.ai/artifact/2EvSTMeDDqpTsa2EKroc8Y

---

## 8. Come ripartire in una nuova conversazione

1. Incolla questo file.
2. Chiedi a Claude di:
   - clonare il fork (`andreastilla/health-tracker`) e aggiungere `upstream` = `vip-pana/health-tracker`;
   - controllare lo stato di #123 e #124 e degli ultimi commit del senior;
   - riprendere dal branch `fix/collection` (o dal prossimo punto della sezione 5).
