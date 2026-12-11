# Novità

## v1.80 (dicembre 2026)

- **Il codice serata diventa la "password" della serata.** Con **🎟️ Apri / riprendi serata** scrivi un codice (es. `25DIC`):
  - **stesso codice = stessa serata**: ritrovi la stessa lista, lo stesso contatore e **lo stesso QR**. Puoi stampare il QR giorni prima e riaprire la serata il giorno della festa;
  - **codice nuovo = serata nuova** (vuoto = codice casuale, come prima);
  - casella **"Ricomincia da zero"** se vuoi riusare un codice svuotando la sua lista.
  - Le serate non vengono più cancellate quando ne apri un'altra: puoi passare da una all'altra.
- **Le serate vengono salvate su file** (`dati-serate.json`): sul PC restano anche dopo aver chiuso e riaperto il programma.
- **Copia di sicurezza nella dashboard (utile su Render gratuito).** Se il server online si addormenta o si riavvia e perde i dati, la dashboard del gestore ne ha una copia e propone **"Ripristinare i dati della serata?"** (prenotazioni, risposte e contatore). Le prenotazioni dei clienti mantengono lo stesso stato sui loro telefoni.
- **Nuovo contatore 🎤 Canzoni cantate** nella dashboard: sale a ogni **✓ Cantato**, scende se annulli o elimini un cantato, **non** si azzera con "Togli i cantati" (si azzera solo con "Svuota tutto" o "Ricomincia da zero"). Anche i clienti vedono "Stasera sono state cantate N canzoni".
- Compatibile con le versioni precedenti: i QR già stampati con `?e=CODICE` restano validi, basta riaprire la serata con lo stesso codice.

## v1.70 (dicembre 2026)

- **Scelta delle schede all'avvio della serata.** Quando premi **Nuova serata** scegli cosa è attivo: **🎤🧩 Karaoke + Giochi**, **🎤 Solo Karaoke** oppure **🧩 Solo Giochi**. Il cliente vede solo le schede abilitate e il server rifiuta gli invii del tipo disattivato.
- **Notifica di chiamata più chiara.** La notifica "Tocca a te!" ora riporta anche il titolo del brano e resta in evidenza finché non viene toccata (toccandola si apre la schermata intera). Nota: per limite dei browser, una web app non può forzare la propria schermata sopra un'altra app aperta — la notifica di sistema è il modo corretto per avvisare in quel caso.

## v1.60 (dicembre 2026)

Novità: **gestione "Serata"** — ogni festa è separata, con il suo QR dedicato.

- Nuovo pannello **🎟️ Serata** nella dashboard del gestore con due pulsanti:
  - **🎟️ Nuova serata**: crea un codice/QR nuovo per la festa e svuota la lista. Puoi aprirla anche giorni prima per stampare il QR. Puoi scegliere un codice personalizzato (es. `25DIC`) o lasciarlo generare a caso.
  - **🔒 Chiudi serata**: blocca il codice/QR della serata; da quel momento non si può più prenotare (con **🔓 Riapri** per riaprirla).
- Le prenotazioni (karaoke e giochi) vengono accettate **solo** se arrivano dal QR della serata attiva: i link/QR delle serate precedenti **smettono di funzionare**. Niente più scherzi da chi non è alla festa in corso.
- Il QR della dashboard e la pagina `/qr` includono in automatico il codice della serata.
- Compatibile all'indietro: se non apri nessuna serata, l'app funziona esattamente come prima.
- Invariate tutte le altre funzioni (coda in tempo reale, "Tocca a te!", giochi, **notifiche push** a schermo spento).

## v1.10 (dicembre 2026)

Prima versione pubblica di **Synergy Tool Karaoke**, parte della suite gratuita Synergy Tool.

### Karaoke
- Prenotazione dal telefono tramite QR code: nome, titolo del brano e cantante originale (facoltativo)
- Coda in tempo reale sulla dashboard del gestore, in ordine di invio
- Il cliente vede la sua posizione in coda e **"Sei il prossimo!"** quando è il primo
- **📣 Chiama**: il telefono del cliente vibra (Android), suona e mostra **"Tocca a te!"** a tutto schermo
- **✓ Cantato** (barrato ed evidenziato), **↷ Assente** (da richiamare), **In cima alla coda**, frecce su/giù

### Giochi
- Invio delle soluzioni in ordine di arrivo, con nome del round
- **🏆 Indovinato**: il telefono del vincitore festeggia con vibrazione, fanfara e "Complimenti!"; gli altri vedono chi ha indovinato
- Ricerca che evidenzia le risposte giuste, **Nuovo gioco** e **Svuota risposte**

### Generale
- Pulsante **❤️ Dona** nella dashboard del gestore e link discreto "Offri un caffè" in fondo alla pagina dei clienti
- Funziona sul PC del locale (Wi-Fi) oppure online gratis su Render (QR fisso da stampare)
- Dati solo in memoria, nessun database
- Aggiornamenti in tempo reale, con controllo di riserva ogni 3 secondi se la connessione si blocca
