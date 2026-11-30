# Provare l'app con GitHub Codespaces

Questa cartella esiste solo sul branch `prova` del fork: serve a provare le modifiche prima di mandarle come PR. Non va nelle PR.

## Aprire l'app

1. Sul fork, **Code → Codespaces → Create codespace on `prova`** (le volte dopo: riapri quello che c'è già, così ritrovi i dati).
2. Nel terminale in basso scrivi `bash .devcontainer/avvia.sh` e premi Invio (la prima volta ci vogliono alcuni minuti; le volte dopo, meno).
3. Quando l'app è partita compare un avviso sulla porta 3000: **Open in Browser**. Oppure scheda **Porte / Ports** → link della porta 3000.
4. Alla prima apertura crei il tuo account: un'email qualsiasi e le due caselle.

## Comandi utili (nel terminale del codespace)

| Comando | A cosa serve |
| --- | --- |
| `bash .devcontainer/seed.sh` | riempie il tuo account con dati finti (peso, piano, diario, allenamenti) |
| `bash .devcontainer/code.sh` | mostra l'ultimo codice per entrare (senza servizio email non arriva per posta) |
| `bash .devcontainer/avvia.sh` | avvia l'app (e scarica l'ultima versione del branch) |

## Da sapere

- Il link della porta 3000 lo vedi solo tu (serve il tuo account GitHub). Per farlo provare ad altri: scheda Porte → tasto destro sulla porta → *Port Visibility → Public*.
- Dopo 30 minuti senza usarlo il codespace si spegne da solo: i dati restano.
- Il coach AI è spento (serve una chiave a pagamento).
