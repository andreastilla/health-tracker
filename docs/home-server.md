# Server di casa: Ubuntu Server + CasaOS + app + cloud privato

Guida completa per trasformare un mini PC (qui un Beelink con AMD Ryzen 3) in un server di casa che fa girare:

- **questa app**, pubblica per te e per gli amici, tramite Tailscale Funnel;
- **Nextcloud** (file, calendario, contatti) e **Immich** (foto e video dal telefono), **privati**: li raggiungi da ovunque, ma solo dai tuoi dispositivi, tramite Tailscale;
- **CasaOS**, un pannello web per installare e gestire le app con un clic.

```
                         internet
                            │
           ┌────────────────┴────────────────┐
   amici (browser)                  tu (telefono/PC con Tailscale)
           │ Tailscale Funnel                │ rete privata Tailscale
           ▼                                 ▼
 ┌──────────────────────── mini PC: Ubuntu Server ─────────────────────────┐
 │  Health Tracker (:3000)   CasaOS (:80)   Nextcloud   Immich             │
 │  ◄── pubblico ──►         ◄────────── solo per te (Tailscale) ──────►   │
 │                              Docker                                     │
 └─────────────────────────────────────────────────────────────────────────┘
```

Regola d'oro: **su Funnel va solo questa app.** CasaOS, Nextcloud e Immich restano sulla rete privata Tailscale: da internet sono invisibili.

## Cosa serve

- Il mini PC, collegato al router **con il cavo di rete** (non wifi).
- Una chiavetta USB da almeno 8 GB (verrà cancellata).
- Per l'installazione, una volta sola: un monitor (HDMI) e una tastiera collegati al mini PC.
- Il tuo PC Windows, da cui scaricare i file e poi gestire il server.
- Un account [Tailscale](https://tailscale.com) (gratis).

L'installazione **cancella il disco del mini PC**: salva prima quello che ti serve da Windows.

---

## 1. La chiavetta di installazione (dal PC Windows)

1. Scarica **Ubuntu Server 24.04 LTS** da <https://ubuntu.com/download/server>: il file `ubuntu-24.04.x-live-server-amd64.iso` (AMD64, non ARM64).
2. Scarica **Rufus** da <https://rufus.ie> e avvialo.
3. In Rufus: Dispositivo = la chiavetta, Selezione di avvio = il file `.iso`, Schema partizione = **GPT**, Sistema di destinazione = **UEFI**. Premi **Avvia** (se chiede la modalità, scegli "Immagine ISO").

## 2. Il BIOS del mini PC

1. Collega monitor, tastiera, cavo di rete e la chiavetta. Accendi e premi ripetutamente **Canc** (o **Del**) per entrare nel BIOS. Sui Beelink **F7** apre invece il menu di avvio.
2. Cerca un'opzione tipo **"Restore on AC Power Loss"** / **"Power On After Power Failure"** (spesso in *Chipset* o *Power*) e mettila su **Power On**: se salta la corrente, il server si riaccende da solo.
3. Salva ed esci (di solito **F10**), poi premi **F7** e scegli la chiavetta (la voce con "UEFI" davanti).

## 3. Installare Ubuntu Server

Si scorre con le frecce, Invio per confermare, Tab per spostarsi.

1. **Lingua**: English (consigliato: i messaggi d'errore in inglese si cercano meglio online) o Italiano.
2. **Tastiera**: Italian.
3. **Tipo di installazione**: Ubuntu Server (non la versione "minimized").
4. **Rete**: la scheda via cavo prende un indirizzo da sola. Annota l'indirizzo IP che mostra (tipo `192.168.1.50`).
5. **Proxy** e **mirror**: lascia tutto com'è.
6. **Disco**: *Use an entire disk*, con *Set up this disk as an LVM group* spuntato.
   Nella schermata riassuntiva **controlla la riga `ubuntu-lv`**: l'installatore spesso le dà solo 100 GB, lasciando il resto del disco inutilizzato. Selezionala → *Edit* → nel campo *Size* metti il valore massimo indicato → *Save*. (Se te ne accorgi dopo, il rimedio è al punto 4.)
7. **Profilo**: il tuo nome, il **nome del server** (es. `casa`: corto, minuscolo, lo userai spesso), il tuo **nome utente** e una **password robusta**.
8. **Ubuntu Pro**: *Skip for now*.
9. **SSH**: spunta **Install OpenSSH server**. Lascia vuoto l'import delle chiavi.
10. **Featured server snaps**: **non selezionare niente** (in particolare non `docker`: lo installiamo dopo nel modo giusto).
11. Attendi, poi **Reboot Now**. Quando lo chiede, togli la chiavetta e premi Invio.

Al riavvio compare `casa login:`. Da qui monitor e tastiera non servono più.

## 4. Collegarsi dal PC Windows (SSH)

Sul PC Windows apri **Terminale** (o PowerShell) e scrivi, con il tuo utente e l'IP annotato:

```sh
ssh tuoutente@192.168.1.50
```

La prima volta rispondi `yes`, poi la password (mentre la scrivi non compare niente: è normale). Da qui in poi **tutti i comandi si danno così, dal tuo PC**.

Aggiorna il sistema e controlla lo spazio:

```sh
sudo apt update && sudo apt full-upgrade -y
df -h /
```

Se `df` mostra circa 100 GB su un disco più grande, allarga il volume a tutto il disco:

```sh
sudo lvextend -l +100%FREE /dev/ubuntu-vg/ubuntu-lv
sudo resize2fs /dev/ubuntu-vg/ubuntu-lv
```

Ubuntu installa da solo gli aggiornamenti di sicurezza ogni giorno. Ogni tanto (una volta al mese) rifai `sudo apt update && sudo apt full-upgrade -y` e, se te lo chiede, `sudo reboot`.

Consigliato: nel pannello del router, **riserva un IP fisso** al mini PC (voce tipo "DHCP statico" o "prenotazione indirizzo"), così in casa ha sempre lo stesso indirizzo.

## 5. CasaOS (e Docker)

```sh
curl -fsSL https://get.casaos.io | sudo bash
```

Il comando installa CasaOS **e Docker**. Alla fine mostra l'indirizzo del pannello: apri `http://192.168.1.50` nel browser del PC e crea l'utente di CasaOS.

Permetti al tuo utente di usare Docker senza `sudo`, poi esci e rientra:

```sh
sudo usermod -aG docker $USER
exit
```

```sh
ssh tuoutente@192.168.1.50
docker compose version        # deve rispondere con una versione
```

Se `docker compose` non esiste: `sudo apt install -y docker-compose-plugin`.

## 6. Tailscale

Installalo **direttamente su Ubuntu** (non dall'app store di CasaOS: per Funnel serve quello di sistema):

```sh
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up
```

Apri il link che stampa e accedi con il tuo account Tailscale. Poi, nel pannello <https://login.tailscale.com/admin>:

1. **Machines** → il server → **⋯** → **Disable key expiry**. Importante: altrimenti dopo qualche mese il server esce da solo dalla rete e tutto smette di funzionare finché non rifai il login.
2. **Machines** → **⋯** → **Edit machine name** se vuoi cambiare il nome (diventa parte degli indirizzi).
3. **DNS**: controlla che **MagicDNS** sia attivo e attiva **HTTPS Certificates**.

Installa l'app **Tailscale** anche sul tuo telefono e sul tuo PC, con lo stesso account. Su iPhone, nelle impostazioni dell'app, attiva **VPN On Demand** così resta sempre collegata.

Da ora, da qualunque posto, il server si chiama `casa` (o `casa.tailXXXX.ts.net`, il nome completo che vedi nel pannello). Prova dal PC: `ssh tuoutente@casa`.

## 7. L'app (Health Tracker)

Segui [self-hosting.md](self-hosting.md) dal punto 1 (il codice) al punto 7. In breve, dal server:

```sh
cd ~
git clone https://github.com/andreastilla/health-tracker.git
cd health-tracker
cp .env.example .env
nano .env        # compila come nella guida; salva con Ctrl+O, Invio, esci con Ctrl+X
docker compose up -d --build
sudo tailscale funnel --bg 3000
```

Con il server su Tailscale, il tuo account principale lo crei **dal tuo PC o telefono collegati a Tailscale**, aprendo l'indirizzo `https://casa.tailXXXX.ts.net/accedi`: dalla tua rete Tailscale l'app ti riconosce come proprietario; un visitatore arrivato da internet (Funnel) non può farlo.

I dati dell'app sono in `~/health-tracker-data`.

## 8. Nextcloud (file, calendario, contatti)

1. Pannello di CasaOS (`http://casa` dal PC con Tailscale, o `http://192.168.1.50` da casa) → **App Store** → **Nextcloud** → **Install**.
2. A installazione finita, clicca l'icona: si apre sulla sua porta (tipo `http://casa:10081`). Annota la porta. Crea l'utente amministratore.
3. Se compare **"Accesso attraverso un dominio non attendibile"** quando lo apri con il nome `casa` o `casa.tailXXXX.ts.net`: Nextcloud accetta solo gli indirizzi che conosce. Va aggiunto il nome alla sua lista `trusted_domains`. Con l'immagine ufficiale di Nextcloud:
   ```sh
   docker ps --format '{{.Names}}' | grep -i nextcloud      # il nome del container
   docker exec -u www-data NOME_CONTAINER php occ config:system:set trusted_domains 1 --value=casa
   docker exec -u www-data NOME_CONTAINER php occ config:system:set trusted_domains 2 --value=casa.tailXXXX.ts.net
   ```
   (Se il container di CasaOS usa un'immagine diversa e il comando non funziona, cerca "trusted_domains" + il nome dell'immagine, o chiedi.)
4. Sul telefono e sul PC installa le app **Nextcloud** e come indirizzo del server metti `http://casa.tailXXXX.ts.net:PORTA` (con Tailscale acceso). Da lì: sincronizzazione file, e calendario/contatti via CalDAV/CardDAV.

Il traffico passa dentro Tailscale, che è già cifrato: `http` qui va bene.

## 9. Immich (foto e video)

1. CasaOS → **App Store** → **Immich** → **Install**. Annota la porta dall'icona.
2. Apri `http://casa:PORTA` e crea l'account amministratore.
3. Sul telefono installa l'app **Immich**, indirizzo `http://casa.tailXXXX.ts.net:PORTA`, entra e attiva il **backup** delle foto. Il primo caricamento richiede ore se le foto sono tante: lascia il telefono in carica sul wifi.

Immich riconosce volti e oggetti nelle foto: i primi giorni il mini PC lavora parecchio, poi si calma.

Spazio: foto e video riempiono il disco in fretta. Controlla con `df -h /` e, se serve, aggiungi un secondo SSD (molti Beelink hanno uno slot libero).

## 10. Backup: la parte che non si salta

Un server in casa è un solo disco: se si rompe, senza backup perdi tutto (foto comprese).

Dove stanno i dati:
- app: `~/health-tracker-data` (con copie notturne in `backups/`);
- CasaOS, Nextcloud, Immich: `/DATA` (in particolare `/DATA/AppData`).

La regola minima: **una copia su un disco esterno USB**, aggiornata ogni settimana. Per esempio, con il disco collegato al mini PC e montato in `/mnt/backup`:

```sh
sudo rsync -a --delete ~/health-tracker-data/ /mnt/backup/health-tracker-data/
sudo rsync -a --delete /DATA/ /mnt/backup/DATA/
```

Meglio ancora, una seconda copia fuori casa (cloud o da un parente). Per renderla automatica, chiedi: si imposta una volta sola.

## Sicurezza in breve

- **Funnel solo per l'app** (`tailscale funnel status` deve mostrare solo la porta 3000).
- Il router non deve avere porte aperte verso il mini PC: con Tailscale non servono.
- CasaOS, Nextcloud e Immich: password robuste e diverse tra loro.
- Aggiornamenti: Ubuntu da solo (sicurezza) + una volta al mese `sudo apt full-upgrade`; le app di CasaOS si aggiornano dal suo pannello.

## Comandi utili

| Cosa | Comando |
| --- | --- |
| Entrare nel server | `ssh tuoutente@casa` |
| Stato dei container | `docker ps` |
| Log dell'app | `cd ~/health-tracker && docker compose logs -f app` |
| Aggiornare l'app | `cd ~/health-tracker && git pull && docker compose up -d --build` |
| Stato di Funnel | `tailscale funnel status` |
| Spazio su disco | `df -h /` |
| Riavviare il server | `sudo reboot` |
| Spegnerlo | `sudo poweroff` |
