# 🎤 Synergy Tool Karaoke

**Karaoke & Giochi per la tua serata musicale**

![Versione](https://img.shields.io/badge/versione-1.80-ff3d9a) ![Licenza](https://img.shields.io/badge/licenza-MIT-7c5cff) ![Gratis](https://img.shields.io/badge/prezzo-gratis-2fd27f)

### [⬇️ Scarica l'ultima versione](https://github.com/itrv2245/Synergy-Tool-Kar/releases/latest)

**Parte della suite gratuita [Synergy Tool](https://github.com/itrv2245/SynergyTool)**

Webapp gratuita per gestire una serata musicale nel locale:

- **Karaoke**: i clienti inquadrano un QR code e prenotano il brano dal telefono. Il gestore vede le richieste in tempo reale, in ordine di arrivo.
- **Giochi**: i clienti inviano la soluzione del gioco in corso. Il gestore vede chi ha risposto e in che ordine.

Niente app da installare per i clienti, niente database, niente costi.

---

## 📸 Screenshot

**Lato cliente (smartphone)**

| Prenotazione | "Tocca a te!" | Vittoria al gioco |
|---|---|---|
| ![Prenotazione](shot-guest-booking.png) | ![Tocca a te](shot-guest-yourturn.png) | ![Complimenti](shot-guest-win.png) |

**Dashboard gestore (PC)**

| Coda karaoke | Giochi |
|---|---|
| ![Coda karaoke](shot-host-karaoke.png) | ![Giochi](shot-host-games.png) |

---

## ✨ Funzioni

### Lato cliente (smartphone)
- Accesso immediato tramite QR code
- Due schede sempre visibili, **Karaoke** e **Giochi**, senza ricaricare la pagina
- Karaoke: nome e titolo del brano (obbligatori), cantante originale (facoltativo)
- Posizione in coda aggiornata in tempo reale ("sei il 3°", "sei il prossimo!")
- Quando il gestore preme **Chiama**, il telefono vibra, suona e mostra a tutto schermo **"Tocca a te!"** (la vibrazione funziona su Android; su iPhone ci sono suono e avviso visivo)
- Giochi: invio della soluzione con orario di arrivo
- Se il gestore segna la risposta come **Indovinato**, il telefono festeggia con vibrazione, fanfara e "Complimenti!"
- Il nome viene ricordato dal telefono

### Lato gestore (laptop e smartphone)
- Dashboard protetta da PIN
- Coda karaoke in ordine di invio, con il **prossimo** evidenziato
- **📣 Chiama**: fa vibrare e suonare il telefono del cliente, con avviso "Tocca a te!" (si può richiamare di nuovo)
- **✓ Cantato**: la prenotazione viene barrata e il nome evidenziato
- **↷ Assente**: la persona passa tra i "da richiamare"; **In cima alla coda** la rimette prima di tutti
- Frecce per spostare le prenotazioni, eliminazione singola
- Pulsanti **Togli i cantati** e **Svuota tutto**
- Apertura e chiusura delle prenotazioni e delle risposte
- Giochi: risposte in ordine cronologico, ricerca che evidenzia le risposte giuste
- **🏆 Indovinato** su ogni risposta: festeggia il vincitore sul suo telefono (si può annullare)
- **Nuovo gioco**: svuota le risposte e assegna un nome al round
- **🎟️ Serata**: ogni festa è separata, con il suo QR. **Nuova serata** crea un codice/QR dedicato; **Chiudi serata** lo blocca (vedi sotto)
- QR code integrato, con una pagina pronta da stampare o proiettare

### Tecnologia
- Node.js **senza dipendenze esterne**
- Aggiornamenti in tempo reale (Server‑Sent Events)
- Dati **solo in memoria**: alla chiusura del programma si cancella tutto (pensato per la singola serata)

---

## 🔑 Primo accesso del gestore

- Dashboard: aggiungi **`/admin`** all'indirizzo dell'app (es. `http://192.168.1.10:3000/admin` oppure `https://tuo-servizio.onrender.com/admin`)
- **PIN predefinito: `1234`**
- Cambialo subito con uno tuo:
  - sul PC: apri `AVVIA-SERATA.bat` con il Blocco note e modifica la riga `set ADMIN_PIN=1234`
  - online (Render): imposta la variabile d'ambiente `ADMIN_PIN`
- Finché usi il PIN predefinito, la dashboard mostra un avviso

## 🚀 Come usarla

### Opzione A: sul PC del locale (Wi‑Fi)
1. Installa [Node.js](https://nodejs.org) (versione LTS)
2. Scarica lo zip dall'[ultima release](https://github.com/itrv2245/Synergy-Tool-Kar/releases/latest) ed estrailo
3. Collega il PC al Wi‑Fi del locale
4. Doppio clic su **`AVVIA-SERATA.bat`**. Se Windows chiede il permesso del Firewall, consenti l'accesso alle **reti private**
5. Si apre la dashboard del gestore (PIN predefinito: `1234`, modificabile in `AVVIA-SERATA.bat`)
6. Premi **QR clienti** e fai inquadrare il codice

> I telefoni dei clienti devono essere collegati allo **stesso Wi‑Fi** del PC.

### Opzione B: online gratis (senza Wi‑Fi nel locale)
Pubblicata su [Render](https://render.com) (piano gratuito), la webapp ha un indirizzo fisso tipo `https://nome-del-locale.onrender.com`. I clienti usano i dati mobili e puoi stampare il QR una volta sola e lasciarlo sui tavoli.

**Metodo veloce (consigliato)**

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/itrv2245/Synergy-Tool-Kar)

1. Crea un account gratuito su [Render](https://render.com) (puoi entrare con Google o GitHub; non serve la carta di credito)
2. Clicca il pulsante **Deploy to Render** qui sopra
3. In **Blueprint Name** scrivi un nome a piacere (serve solo a te, es. `karaoke-bar-mario`)
4. Nel campo **ADMIN_PIN** scrivi il PIN segreto del gestore
5. Clicca **Deploy** e aspetta 2-3 minuti, finché compare **Live**
6. Il tuo indirizzo è quello scritto sotto il nome del servizio, es. `https://synergy-tool-karaoke-abcd.onrender.com` (Render aggiunge da solo qualche lettera per renderlo unico)

> 💡 Vuoi un indirizzo con il nome del tuo locale? Usa il **metodo manuale** qui sotto: nel campo **Name** scrivi es. `karaoke-bar-mario` e l'indirizzo sarà `https://karaoke-bar-mario.onrender.com`.

**Metodo manuale**
1. Fai il **Fork** di questo repository sul tuo account GitHub
2. Su Render: **New → Web Service** → scegli il tuo fork
3. In **Name** scrivi il nome del locale: diventa il tuo indirizzo
4. Language **Node**, Build command `npm install`, Start command `node server.js`, piano **Free**, regione **Frankfurt**
5. In **Environment Variables** aggiungi `ADMIN_PIN` con il tuo PIN segreto
6. Clicca **Deploy Web Service**

**Dopo la pubblicazione**
- Dashboard gestore: `https://<tuo-indirizzo>.onrender.com/admin`
- Nella dashboard premi **QR clienti** → **Schermo intero / stampa**: il QR punta già al tuo indirizzo, stampalo e mettilo sui tavoli
- Il QR non cambia mai, finché non cambi il nome del servizio

> ⚠️ Sul piano gratuito il servizio si "addormenta" dopo 15 minuti senza visite: la prima apertura può richiedere fino a un minuto e i dati si azzerano. Apri la dashboard gestore 5 minuti prima della serata e **lasciala aperta**: mantiene il servizio sveglio.

---

## 🔗 Indirizzi

| Pagina | Indirizzo |
|---|---|
| Clienti | `/` |
| Gestore | `/admin` |
| QR da stampare | `/qr` |

## ⚙️ Impostazioni (variabili d'ambiente)

| Variabile | Predefinito | Descrizione |
|---|---|---|
| `ADMIN_PIN` | `1234` | PIN della dashboard gestore |
| `PORT` | `3000` | Porta del server |
| `PUBLIC_URL` | *(auto su Render)* | Indirizzo pubblico da usare nel QR |
| `DONATE_URL` | `https://paypal.me/RenatoSynergyTool` | Link del pulsante "Dona" |

---

## ❤️ Sostieni il progetto

Synergy Tool Karaoke è gratuita e lo resterà. Se ti è utile, puoi offrire un caffè allo sviluppatore:

[![Dona con PayPal](https://img.shields.io/badge/Dona-PayPal-0070ba?logo=paypal)](https://paypal.me/RenatoSynergyTool)

## 📝 Novità

Vedi [CHANGELOG.md](CHANGELOG.md).

## 📄 Licenza

Software gratuito e open source, rilasciato con licenza [MIT](LICENSE).

Creato da **Renato** · Synergy Tool

---

## 🎟️ Serate (ogni festa è separata)

Dalla **v1.60** ogni festa può avere il suo **QR dedicato**, così le prenotazioni di una serata non si mescolano con quelle di un'altra e i link vecchi smettono di funzionare.

**Dalla v1.80** il codice della serata funziona come una password: riaprendo la serata con **lo stesso codice** ritrovi la stessa lista, il contatore delle canzoni cantate e **lo stesso QR** (puoi stamparlo giorni prima). Le serate sono salvate nel file `dati-serate.json`; online su Render gratuito, se il server si riavvia, la dashboard propone di ripristinare i dati che aveva salvato.

Nel pannello **🎟️ Serata** della dashboard:
- **🎟️ Apri / riprendi serata** — scrivi il codice (es. `25DIC`): se esiste già **riprende quella serata** (stessa lista, stesso QR), se è nuovo crea una serata nuova (vuoto = codice casuale). Puoi aprirla anche **giorni prima** per stampare il QR. Spunta **Ricomincia da zero** per riusare un codice svuotando la lista.
- **🔒 Chiudi serata** — blocca il codice/QR: nessuno può più prenotare (**🔓 Riapri** per riaprirla).

Quando apri una serata scegli anche **cosa è attivo**: **🎤🧩 Karaoke + Giochi**, **🎤 Solo Karaoke** oppure **🧩 Solo Giochi**. Il cliente vede solo le schede abilitate.

Le prenotazioni (karaoke e giochi) vengono accettate **solo** se arrivano dal QR della serata attiva. Se non apri nessuna serata, l'app funziona come prima.

> 💡 I dati stanno in memoria: se il servizio si riavvia (es. Render che si "addormenta"), la serata attiva si perde. Basta ripremere **Nuova serata** con **lo stesso codice** stampato e il QR torna valido — per questo conviene usare un codice tuo e memorabile quando la prepari in anticipo.

---

## 🔔 Notifiche push (avviso a schermo spento) — solo online

Dalla **v1.50** l'app può avvisare il cliente **anche a schermo spento/bloccato** (telefono in stand-by, non spento del tutto), tramite le notifiche push del browser. Toccando la notifica si apre la pagina a tutto schermo.

**Requisiti e limiti (importanti):**
- Funziona **solo sulla versione online (HTTPS)**, es. su Render. In locale (http) i browser disattivano le notifiche push, quindi lì resta il comportamento classico (pagina aperta).
- **Android:** funziona bene (notifica + vibrazione). Il cliente deve dare una volta il permesso "Consenti notifiche".
- **iPhone:** funziona **solo** se il cliente **aggiunge la pagina alla schermata Home** (Condividi → "Aggiungi a Home"), requisito di Apple (iOS 16.4+).
- Se le chiavi VAPID non sono impostate, la push resta **disattivata** e l'app funziona esattamente come prima.

**Attivazione (su Render):** imposta queste variabili d'ambiente:

| Variabile | Descrizione |
|---|---|
| `VAPID_PUBLIC` | chiave pubblica VAPID |
| `VAPID_PRIVATE` | chiave privata VAPID |
| `VAPID_SUBJECT` | facoltativo, es. `mailto:info@synergytool.it` |

Le chiavi si generano una volta con: `node -e "console.log(require('web-push').generateVAPIDKeys())"`.
