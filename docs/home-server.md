# Server di casa: Ubuntu Server + CasaOS + app + cloud privato

Guida completa per trasformare un mini PC (qui un Beelink con AMD Ryzen 3) in un server di casa che fa girare:

- **questa app**, pubblica per te e per gli amici, tramite Tailscale Funnel;
- **Nextcloud** (file, calendario, contatti) e **Immich** (foto e video dal telefono), **privati**: li raggiungi da ovunque, ma solo dai tuoi dispositivi, tramite Tailscale. I dati stanno su un **hard disk esterno**; Immich mostra anche le foto della cartella Foto di Nextcloud, in sola lettura;
- **Homepage**, la pagina unica con tutti i servizi, e più avanti **Pocket ID**, un solo login per Immich e Nextcloud;
- **CasaOS**, un pannello web per installare e gestire le app con un clic.

```
                         internet
                            │
           ┌────────────────┴────────────────┐
   amici (browser)                  tu (telefono/PC con Tailscale)
           │ Tailscale Funnel                │ rete privata Tailscale
           ▼                                 ▼
 ┌──────────────────────── mini PC: Ubuntu Server ─────────────────────────┐
 │  Health Tracker (:3000)   CasaOS   Homepage   Nextcloud   Immich        │
 │  ◄── pubblico ──►         ◄────────── solo per te (Tailscale) ──────►   │
 │                              Docker                                     │
 └───────────────────────────────────┬─────────────────────────────────────┘
                                     │ USB
                    hard disk esterno /mnt/dati: nextcloud/  immich/
```

Regola d'oro: **su Funnel va solo questa app.** CasaOS, Nextcloud e Immich restano sulla rete privata Tailscale: da internet sono invisibili.

## Cosa serve

- Il mini PC, collegato al router **con il cavo di rete** (non wifi).
- Un hard disk (o SSD) esterno USB per foto e file, e più avanti un secondo disco per il backup.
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

## 8. L'hard disk esterno

Foto e file vanno sul disco esterno; sul disco interno restano sistema, app e database (più veloci lì).

Collega il disco e trovalo:

```sh
lsblk -o NAME,SIZE,MODEL,FSTYPE,MOUNTPOINT
```

È quello con la dimensione giusta, tipo `sdb`. **Attenzione: i passi seguenti cancellano tutto il disco.** Se ci sono dati, copiali prima altrove. Sostituisci `sdb` con il nome vero:

```sh
sudo parted /dev/sdb --script mklabel gpt mkpart dati ext4 0% 100%
sudo mkfs.ext4 -L dati /dev/sdb1
sudo mkdir -p /mnt/dati
```

Perché si monti da solo a ogni avvio, sempre nello stesso punto:

```sh
echo "LABEL=dati /mnt/dati ext4 defaults,nofail 0 2" | sudo tee -a /etc/fstab
sudo systemctl daemon-reload
sudo mount -a
df -h /mnt/dati          # deve mostrare la dimensione del disco
sudo mkdir -p /mnt/dati/nextcloud /mnt/dati/immich
```

`nofail` fa partire il server anche se il disco è scollegato (le app di foto e file in quel caso non vedranno i dati finché non lo ricolleghi e riavvii).

## 9. Nextcloud (file, calendario, contatti)

1. Pannello di CasaOS (`http://casa` dal PC con Tailscale, o `http://192.168.1.50` da casa) → **App Store** → **Nextcloud**. Prima di installare (o dopo, da **⋯ → Settings** sull'icona), alla voce **Volumes** cambia la cartella sul server (la colonna "Host") di quella che contiene i **dati** dei file (quella collegata a `/var/www/html` o a `.../data` dentro il container) in `/mnt/dati/nextcloud`. Le altre cartelle lasciale come sono. Se la schermata non è chiara, mandami una foto prima di confermare.
2. Clicca l'icona: si apre sulla sua porta (tipo `http://casa:10081`). Annota la porta. Crea l'utente amministratore.
3. Se compare **"Accesso attraverso un dominio non attendibile"** quando lo apri con il nome `casa` o `casa.tailXXXX.ts.net`: Nextcloud accetta solo gli indirizzi che conosce. Con l'immagine ufficiale di Nextcloud:
   ```sh
   docker ps --format '{{.Names}}' | grep -i nextcloud      # il nome del container
   docker exec -u www-data NOME_CONTAINER php occ config:system:set trusted_domains 1 --value=casa
   docker exec -u www-data NOME_CONTAINER php occ config:system:set trusted_domains 2 --value=casa.tailXXXX.ts.net
   ```
   (Se il container usa un'immagine diversa e il comando non funziona, chiedi.)
4. Crea in Nextcloud una cartella **Foto**: è quella che vedrà anche Immich (punto 10).
5. Sul telefono e sul PC installa le app **Nextcloud**, indirizzo `http://casa.tailXXXX.ts.net:PORTA` (con Tailscale acceso).

Una regola: **i file di Nextcloud si aggiungono solo da Nextcloud** (app, sito, sincronizzazione), mai copiandoli a mano in `/mnt/dati/nextcloud`, altrimenti Nextcloud non li vede.

## 10. Immich (foto e video), che vede anche le foto di Nextcloud

1. CasaOS → **App Store** → **Immich**. Come per Nextcloud, alla voce **Volumes** porta la cartella degli **upload** (quella collegata a `/usr/src/app/upload` o `/data` dentro il container) su `/mnt/dati/immich`. Il database di Immich resta dov'è (disco interno).
2. Sempre nei **Volumes** del container principale di Immich (`immich-server`) **aggiungi** una cartella:
   - Host: `/mnt/dati/nextcloud/TUOUTENTE/files/Foto` (TUOUTENTE = il tuo utente di Nextcloud; controlla il percorso con `sudo ls /mnt/dati/nextcloud`)
   - Container: `/mnt/nextcloud-foto`
   - in **sola lettura** (opzione "Read only" / `:ro`).
3. Apri `http://casa:PORTA` e crea l'account amministratore.
4. **Amministrazione → Librerie esterne** (External Libraries) → crea una libreria con percorso `/mnt/nextcloud-foto` → **Scansiona**. Le foto messe in Nextcloud → Foto compaiono anche in Immich.
5. Sul telefono installa l'app **Immich**, indirizzo `http://casa.tailXXXX.ts.net:PORTA`, e attiva il **backup** delle foto. Il primo caricamento richiede ore se le foto sono tante: lascia il telefono in carica sul wifi.

Perché non ci sono conflitti: **ogni cartella ha un solo padrone che scrive**. Immich scrive solo in `/mnt/dati/immich`; Nextcloud solo in `/mnt/dati/nextcloud`; Immich legge la cartella Foto di Nextcloud ma non può modificarla (sola lettura). Quindi:
- le foto del telefono → backup con l'app **Immich**;
- documenti e tutto il resto → **Nextcloud**;
- foto che ti arrivano come file (da un amico, da una fotocamera) → nella cartella **Foto** di Nextcloud, e le vedi anche in Immich.

Immich riconosce volti e oggetti: i primi giorni il mini PC lavora parecchio, poi si calma.

## 11. Homepage, la pagina unica

1. CasaOS → **App Store** → **Homepage** → **Install**.
2. La si configura con un file di testo (`services.yaml`, nella sua cartella dentro `/DATA/AppData`), con un riquadro per servizio: Health Tracker, Immich, Nextcloud, CasaOS. Quando ci arrivi, lo scriviamo insieme in due minuti.
3. Sul telefono aprila in Safari e **Aggiungi alla schermata Home**: è la tua "app" di partenza. Metti le app Immich e Nextcloud nella stessa cartella.

## 12. Pocket ID, un solo login (più avanti)

Quando Immich e Nextcloud funzionano, Pocket ID li unisce sotto un solo accesso, con **passkey** (Face ID, impronta) al posto delle password:

1. Si installa Pocket ID e lo si raggiunge in HTTPS sulla rete Tailscale (le passkey funzionano solo su HTTPS).
2. Crei il tuo utente e registri la passkey dal telefono.
3. In Pocket ID aggiungi due "client" (Immich e Nextcloud); in Immich (**Amministrazione → Impostazioni → OAuth**) e in Nextcloud (app **OpenID Connect user backend**) inserisci i dati che ti dà.

Da lì, entrambi mostrano "Accedi con Pocket ID". È il passo più delicato della guida: fallo con calma, e chiedi pure aiuto quando ci arrivi.

## 13. Backup: la parte che non si salta

Il disco esterno con foto e file è **una sola copia**: se si rompe, senza backup perdi tutto.

Dove stanno i dati:
- app: `~/health-tracker-data` (con copie notturne in `backups/`);
- file di Nextcloud: `/mnt/dati/nextcloud`; foto di Immich: `/mnt/dati/immich`;
- configurazioni e database di CasaOS, Nextcloud, Immich, Homepage: `/DATA/AppData`.

La regola minima: **un secondo disco**, diverso da quello dei dati, con una copia aggiornata ogni settimana. Per esempio, con il secondo disco montato in `/mnt/backup`:

```sh
sudo rsync -a --delete ~/health-tracker-data/ /mnt/backup/health-tracker-data/
sudo rsync -a --delete /mnt/dati/ /mnt/backup/dati/
sudo rsync -a --delete /DATA/ /mnt/backup/DATA/
```

Per i database di Nextcloud e Immich la copia è sicura solo con le app ferme (da CasaOS: Stop, poi copia, poi Start). Meglio ancora una terza copia fuori casa. Per rendere tutto automatico, chiedi: si imposta una volta sola.

## Sicurezza in breve

- **Funnel solo per l'app** (`tailscale funnel status` deve mostrare solo la porta 3000).
- Il router non deve avere porte aperte verso il mini PC: con Tailscale non servono.
- CasaOS, Nextcloud, Immich e Homepage: password robuste e diverse tra loro (o, più avanti, Pocket ID).
- Aggiornamenti: Ubuntu da solo (sicurezza) + una volta al mese `sudo apt full-upgrade`; le app di CasaOS si aggiornano dal suo pannello.

## Comandi utili

| Cosa | Comando |
| --- | --- |
| Entrare nel server | `ssh tuoutente@casa` |
| Stato dei container | `docker ps` |
| Log dell'app | `cd ~/health-tracker && docker compose logs -f app` |
| Aggiornare l'app | `cd ~/health-tracker && git pull && docker compose up -d --build` |
| Stato di Funnel | `tailscale funnel status` |
| Spazio su disco | `df -h / /mnt/dati` |
| Riavviare il server | `sudo reboot` |
| Spegnerlo | `sudo poweroff` |
