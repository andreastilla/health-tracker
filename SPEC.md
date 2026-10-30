# Health Tracker — Modulo Nutrizione (MVP)

> Stato: MVP completo (M0–M5) · 2026-10-30

## 1. Obiettivo

Web app personale, self-hosted su un server di casa raggiungibile via Tailscale, per:

1. definire un **piano alimentare settimanale** con un target calorico e più opzioni intercambiabili per ogni pasto;
2. mantenere un **catalogo prodotti** con valori nutrizionali, anche importati da barcode;
3. tenere l'**inventario di frigo e dispensa**, aggiornato dalla spesa e scalato automaticamente quando si mangia;
4. registrare **cosa si è mangiato davvero** e riadattare il resto della giornata dopo uno sgarro.

Utente unico. Lo schema prevede comunque `user_id` sulle tabelle, così la futura distribuzione non richiede di riscrivere tutto.

### Fuori scope MVP

- Scadenze dei prodotti (si traccia solo la quantità)
- Lista della spesa generata dal piano
- Inserimento pasti tramite AI (testo o foto del piatto). Eccezione già fatta: lettura dell'etichetta nutrizionale, §5.6
- Ricette composte
- App mobile nativa (si usa la PWA dal browser)
- Altri moduli: allenamento, abitudini, salute

## 2. Stack e deploy

Tutto TypeScript, runtime **Bun**:

- **Server**: Bun + Hono (API JSON sotto `/api`), che in produzione serve anche la SPA già buildata. Un processo solo.
- **DB**: SQLite tramite `bun:sqlite` + Drizzle ORM (schema e migrazioni in TS). File su bind mount, il backup è una copia del file.
- **Web**: React + Vite, TanStack Router e Query, Tailwind con componenti propri leggeri (`src/web/components/ui.tsx`).
- **Tipi condivisi** tra server e client (Hono RPC client), quindi niente contratti duplicati.
- **Deploy**: Docker Compose sul server di casa, esposto con `tailscale serve` (l'HTTPS serve per fotocamera/barcode e PWA).
- PWA installabile sulla home del telefono.

## 3. Concetti

| Concetto | Significato |
| --- | --- |
| **Prodotto** | *Cosa è* un alimento: valori per 100 g/ml, barcode, formato. |
| **Stock** | *Quanto ne ho*: quantità presente in frigo, dispensa o freezer. |
| **Piano** | *Cosa dovrei mangiare*: target calorico + pasti + opzioni. |
| **Diario** | *Cosa ho mangiato davvero*, giorno per giorno. |

## 4. Modello dati

### products
| Campo | Note |
| --- | --- |
| `name`, `brand` | |
| `barcode` | nullable, unique |
| `source` | `openfoodfacts` \| `manual` |
| `base_unit` | `g` \| `ml` |
| `kcal`, `protein`, `carbs`, `fat` | per 100 base_unit |
| `fiber`, `sugar`, `salt` | per 100, nullable |
| `piece_label`, `piece_size` | es. "vasetto" = 125 g, "uovo" = 60 g; nullable |
| `package_size` | quantità di una confezione in base_unit, nullable |
| `image_url` | da Open Food Facts, nullable |

### stock_items
| Campo | Note |
| --- | --- |
| `product_id` | una riga per prodotto e per luogo |
| `location` | `frigo` \| `dispensa` \| `freezer` |
| `quantity` | in base_unit |

Ogni variazione dello stock genera una riga in **stock_movements** (`product_id`, `location`, `delta`, `reason`: `spesa` \| `consumo` \| `rettifica`, `diary_entry_id` nullable). Serve a capire *cosa abbiamo usato, come e perché*, e permette di annullare un consumo.

### plans
| Campo | Note |
| --- | --- |
| `name` | es. "Dieta autunno" |
| `kcal_target` | target del giorno normale |
| `training_kcal_delta` | aggiunta nei giorni di allenamento (es. +200), default 0 |
| `protein_target`, `carbs_target`, `fat_target` | grammi, nullable |
| `is_active` | un solo piano attivo |

### meal_slots
Pasti **fissi** nell'MVP, in quest'ordine: colazione, spuntino, pranzo, merenda, cena. Sono un enum nel codice, non una tabella; diventeranno configurabili in futuro.

### meal_options
Appartengono a un piano (`plan_id`). Opzioni **intercambiabili** di uno slot, valide per qualsiasi giorno della settimana (es. "Pranzo A — pasta e tonno"). I totali di kcal e macro sono calcolati dagli item.

### meal_option_items
`meal_option_id`, `product_id`, `quantity` (in base_unit; la UI accetta anche "2 uova", convertito tramite `piece_size`).

### plan_schedule
Suggerimento settimanale: `plan_id`, `weekday` (1–7), `meal_slot`, `meal_option_id`. Indica l'opzione proposta di default (es. "lunedì pranzo = A") ma **non vincola**: nella giornata si può sempre scegliere un'altra opzione. Una cella vuota significa nessun suggerimento.

### body_weights
`date` (unique), `weight_kg`, `note` nullable. Al massimo una pesata al giorno: se ne inserisci un'altra, sovrascrive.

### diary_days
`date`, `day_type` (`normale` \| `allenamento`), che determina il target del giorno. `kcal_target` è uno snapshot del target del piano attivo, aggiornato a ogni modifica della giornata: lo storico resta corretto anche se il piano cambia dopo.

### diary_entries
| Campo | Note |
| --- | --- |
| `date`, `meal_slot_id` | |
| `kind` | `product` \| `quick` |
| `product_id`, `quantity` | per `kind = product` |
| `label` | per `quick`, es. "Pizza margherita fuori" |
| `meal_option_id` | se l'entry viene da un'opzione del piano, nullable |
| `kcal`, `protein`, `carbs`, `fat` | **snapshot** al momento dell'inserimento: correggere un prodotto in seguito non riscrive lo storico |
| `label` | per `product` è lo snapshot del nome del prodotto |
| `stock_shortfall` | quantità che non si è potuta scalare dallo stock ("stock non allineato") |

## 5. Flussi principali

### 5.1 Spesa → stock (con barcode)
1. "Aggiungi spesa" → fotocamera → scansione barcode (modalità a raffica: un prodotto dopo l'altro).
2. Barcode già nel catalogo → si chiede solo la quantità (confezioni o grammi).
3. Barcode nuovo → lookup su Open Food Facts → anteprima dei dati → conferma e salvataggio nel catalogo.
4. Non trovato su OFF → form manuale precompilato con il barcode.
5. Prodotti freschi senza barcode → ricerca nel catalogo per nome, oppure creazione manuale.
6. Conferma → stock aumentato + `stock_movements` con reason `spesa`.

### 5.2 Costruzione del piano
1. Imposta il target calorico (e l'eventuale delta per l'allenamento).
2. Per ogni slot crea N opzioni, aggiungendo prodotti del catalogo con le quantità.
3. Ogni opzione mostra kcal e macro. La vista del piano mostra il **range giornaliero** possibile (combinazione minima e massima delle opzioni) rispetto al target.
4. Si possono duplicare opzioni.
5. Griglia settimanale (giorni × pasti) per assegnare l'opzione suggerita a ogni cella. Il totale kcal di ogni giorno si confronta con il target.

### 5.3 Giornata ("Oggi") — la schermata principale
- In alto: target del giorno (con il toggle normale/allenamento), kcal consumate, kcal rimanenti, barre dei macro.
- Pesata del giorno: input rapido in alto, se oggi non c'è ancora.
- Per ogni slot: in evidenza l'opzione suggerita da `plan_schedule`, le altre si aprono a tendina. Un tap su "Mangiato" e l'opzione si espande in `diary_entries`.
  - Prima di confermare si possono modificare le quantità o togliere/aggiungere prodotti (es. 100 g invece di 80 g).
- **Fuori piano / sgarro**: si aggiunge un prodotto del catalogo oppure un *quick entry* (nome + kcal, macro facoltativi), che non tocca lo stock.
- **Riadattamento**: dopo ogni inserimento le kcal rimanenti si ricalcolano. Per gli slot non ancora consumati, le opzioni sono ordinate per quanto si adattano al rimanente, e quelle che sforano sono evidenziate.
- Le entry si possono modificare o cancellare; lo stock viene corretto di conseguenza.

### 5.4 Consumo → stock
- Confermare una `diary_entry` di tipo `product` scala lo stock (prima dal frigo, poi dalla dispensa, poi dal freezer) e crea un `stock_movement` di tipo `consumo`.
- Se lo stock non basta, la quantità viene portata a 0 e il prodotto è segnalato ("stock non allineato"), senza bloccare l'inserimento.
- Cancellare un'entry ripristina lo stock.

### 5.6 Lettura etichetta nutrizionale (AI)
Per i prodotti che mancano su Open Food Facts, o che ci sono ma senza valori: nel form prodotto si scatta una foto all'etichetta, e kcal, macro, fibre, zuccheri e sale per 100 g/ml vengono compilati in automatico. L'utente controlla e salva.
- Provider: **Regolo** (UE, zero data retention), API compatibile con OpenAI, come in wealth-tracker.
- Modello: `qwen3.5-122b` con ragionamento disattivato. Benchmark del 2026-10-29 su etichette reali (italiana pulita, francese sfocata, portoghese ruotata, più una foto senza tabella): 20/20 campi corretti in ~1 s, stabile su 3 run. Con il ragionamento attivo stessa accuratezza ma ~17 s. Gli altri modelli Regolo non erano accessibili con la chiave attuale.
- Il server non salva nulla: restituisce solo i valori. Se l'etichetta non è leggibile risponde `found: false`, senza inventare numeri.

### 5.5 Inventario
- Lista raggruppata per luogo: quantità, numero di confezioni equivalenti, filtro "in esaurimento".
  - "In esaurimento" guarda il totale del prodotto su tutti i luoghi: sotto 1/4 di confezione, oppure al massimo un pezzo, altrimenti ≤ 100 g/ml. Le righe a 0 compaiono solo in questo filtro (come "Finito").
- Rettifica manuale della quantità (crea un movimento di tipo `rettifica`).
- Storico dei movimenti per prodotto.

## 6. Schermate

1. **Oggi**: diario + piano del giorno (home)
2. **Piano**: target, slot, opzioni
3. **Inventario**: stock + storico dei movimenti
4. **Catalogo**: prodotti, ricerca, modifica
5. **Scanner**: spesa con barcode
6. **Storico**: calendario/settimana con kcal reali vs target, grafico del peso (media mobile a 7 giorni)

## 7. Milestone

| # | Contenuto | Risultato |
| --- | --- | --- |
| M0 ✅ | Scaffold progetto, Docker, Tailscale, PWA shell | App vuota raggiungibile dal telefono |
| M1 ✅ | Catalogo + integrazione Open Food Facts + scanner | Scansiono un prodotto e lo salvo |
| M2 ✅ | Stock + flusso spesa + movimenti | Il frigo è in app |
| M3 ✅ | Piano: target, opzioni, griglia settimanale dei suggerimenti | La dieta è in app |
| M4 ✅ | Oggi: diario, consumo opzioni, sgarri, riadattamento, scalo dello stock, pesata | Uso quotidiano |
| M5 ✅ | Storico settimanale + grafico del peso | Vedo l'aderenza al piano |

## 8. Decisioni

- Pasti fissi (5) nell'MVP, configurabili in futuro.
- Suggerimento settimanale (`plan_schedule`) non vincolante.
- Peso corporeo nell'MVP. La tabella `body_weights` appartiene al core, perché la useranno anche gli altri moduli.
- Stack TS + Bun. In futuro anche `wealth-tracker` migrerà a TS.
- La schermata Scanner è il flusso spesa: ogni prodotto trovato (o creato) passa alla scelta di quantità e luogo; "Salta" lo lascia solo in catalogo. La quantità si inserisce in confezioni, pezzi o g/ml.
- Ogni movimento registra anche il luogo, così una rettifica o un consumo si possono annullare sul ripiano giusto.
- Eliminare un prodotto dal catalogo elimina anche il suo stock e i suoi movimenti, e lo toglie dalle opzioni del piano.
- Riadattamento: le kcal rimanenti si dividono tra gli slot ancora vuoti in proporzione alla media delle loro opzioni; le opzioni si ordinano per distanza da quella quota. Un'opzione "sfora" se, anche scegliendo l'opzione più leggera in tutti gli altri slot ancora vuoti, si supera il target. In evidenza resta l'opzione suggerita dalla griglia (o, se manca, la più adatta).
- Modificare la quantità di un'entry di prodotto riscala lo snapshot in proporzione e riscala lo stock; cancellarla rimette lo stock sugli stessi ripiani da cui era stato preso e cancella i movimenti di consumo.
- Storico: un giorno è "in target" se le kcal stanno entro ±10% del target; il giorno in corso non conta nell'aderenza. La media mobile del peso è su 7 giorni di calendario (non 7 pesate), quindi i buchi pesano meno.
- Il primo piano creato diventa attivo; eliminando il piano attivo diventa attivo quello aggiornato più di recente.
- Nella griglia settimanale un giorno è "in linea" se il totale sta entro ±5% del target.
