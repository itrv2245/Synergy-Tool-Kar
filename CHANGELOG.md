# Novità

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
