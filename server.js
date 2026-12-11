// Synergy Tool Karaoke - prenotazioni karaoke e giochi in tempo reale
// Dalla v1.80 le serate vengono salvate su file (dati-serate.json): riaprendo lo stesso codice
// si riprende la stessa serata, con la stessa lista e lo stesso QR.
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const PORT = parseInt(process.env.PORT, 10) || 3000;
const VERSION = '1.80';
// Identificativo di questo avvio del server: serve alla dashboard per capire se il server
// è stato riavviato (es. Render addormentato) e proporre il ripristino dei dati.
const BOOT = crypto.randomBytes(6).toString('hex');
// Link per le donazioni allo sviluppatore (PayPal.me, Ko-fi, Buy Me a Coffee...). Vuoto = pulsante nascosto.
const DONATE_URL = String(process.env.DONATE_URL || 'https://paypal.me/RenatoSynergyTool').trim();
const DEFAULT_PIN = '1234';
const ADMIN_PIN = String(process.env.ADMIN_PIN || DEFAULT_PIN);
const THROTTLE_K = process.env.NO_THROTTLE ? 0 : 5000; // anti-spam karaoke (ms)
const THROTTLE_G = process.env.NO_THROTTLE ? 0 : 2000; // anti-spam giochi (ms)
// Modalita' online (es. Render): indirizzo pubblico fisso da mettere nel QR
const PUBLIC_URL = (process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || '').replace(/\/+$/, '');
const ONLINE = !!PUBLIC_URL;
const PUBLIC_DIR = path.join(__dirname, 'public');
// File dove vengono salvate le serate (sul PC resta anche dopo la chiusura del programma)
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'dati-serate.json');

// ---------------------------------------------------------------- notifiche push (OPZIONALE)
// Si attiva SOLO se la libreria 'web-push' è installata e ci sono le chiavi VAPID
// (variabili d'ambiente, tipicamente online su Render). Se manca qualcosa, resta
// disattivata e l'app funziona esattamente come prima.
let webpush = null;
try { webpush = require('web-push'); } catch (e) { /* libreria assente: push disattivata */ }
const VAPID_PUBLIC = String(process.env.VAPID_PUBLIC || '').trim();
const VAPID_PRIVATE = String(process.env.VAPID_PRIVATE || '').trim();
const VAPID_SUBJECT = String(process.env.VAPID_SUBJECT || 'mailto:info@synergytool.it').trim();
let PUSH_ON = !!(webpush && VAPID_PUBLIC && VAPID_PRIVATE);
if (PUSH_ON) {
  try { webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC, VAPID_PRIVATE); }
  catch (e) { console.error('Chiavi VAPID non valide, push disattivata:', e.message); PUSH_ON = false; }
}
const pushSubs = new Map(); // endpoint -> { sub, lang }
const idSubs = new Map();   // id prenotazione/gioco -> Set(endpoint)
function linkIds(endpoint, ids) {
  if (!Array.isArray(ids)) return;
  for (const id of ids) {
    if (typeof id !== 'string') continue;
    if (!idSubs.has(id)) idSubs.set(id, new Set());
    idSubs.get(id).add(endpoint);
  }
}
function sendPushToId(id, build) {
  if (!PUSH_ON) return;
  const eps = idSubs.get(id);
  if (!eps || !eps.size) return;
  for (const ep of [...eps]) {
    const rec = pushSubs.get(ep);
    if (!rec) { eps.delete(ep); continue; }
    // Blindato: una subscription non valida non deve MAI interrompere l'azione del gestore
    try {
      const payload = JSON.stringify(build(rec.lang));
      Promise.resolve(webpush.sendNotification(rec.sub, payload)).catch((err) => {
        const sc = err && err.statusCode;
        if (sc === 404 || sc === 410) { pushSubs.delete(ep); eps.delete(ep); } // iscrizione scaduta
      });
    } catch (e) { /* iscrizione non valida: ignora, l'app continua normale */ }
  }
}

// ---------------------------------------------------------------- stato in memoria
const state = {
  karaoke: [],        // {id, name, song, artist, ts, order, status: waiting|done|skipped, doneAt, calledAt}
  games: [],          // {id, name, answer, ts}
  karaokeOpen: true,
  gamesOpen: true,
  gameTitle: '',
  // "Serata": ogni festa è a sé. Se event.code è vuoto, nessuna serata attiva e l'app
  // funziona come prima (compatibile). Con una serata attiva, le prenotazioni vengono
  // accettate SOLO se arrivano dal QR della serata (?e=codice) e la serata è aperta.
  // mode: 'both' (karaoke+giochi), 'karaoke' (solo karaoke), 'games' (solo giochi).
  event: { code: '', open: false, name: '', since: 0, mode: 'both' },
  sung: 0,            // contatore canzoni cantate nella serata
  restored: [],       // avvii (BOOT) già ripristinati dalla dashboard: evita doppi conteggi
};

// ---------------------------------------------------------------- archivio serate
// Ogni serata è identificata dal suo codice (la "password" del QR). Le serate non attive
// restano qui: riaprendo lo stesso codice si riprende la stessa lista.
const sessions = new Map(); // codice -> serata salvata
const MAX_SESSIONS = 50;
function currentSession() {
  return {
    event: Object.assign({}, state.event), karaoke: state.karaoke, games: state.games,
    gameTitle: state.gameTitle, karaokeOpen: state.karaokeOpen, gamesOpen: state.gamesOpen,
    sung: state.sung, restored: state.restored,
  };
}
function applySession(s) {
  state.event = Object.assign({ code: '', open: false, name: '', since: 0, mode: 'both' }, s.event || {});
  state.karaoke = Array.isArray(s.karaoke) ? s.karaoke : [];
  state.games = Array.isArray(s.games) ? s.games : [];
  state.gameTitle = typeof s.gameTitle === 'string' ? s.gameTitle : '';
  state.karaokeOpen = s.karaokeOpen !== false;
  state.gamesOpen = s.gamesOpen !== false;
  state.sung = Number.isFinite(s.sung) && s.sung > 0 ? Math.floor(s.sung) : 0;
  state.restored = Array.isArray(s.restored) ? s.restored.slice(-20) : [];
}
function stashCurrent() {
  if (!state.event.code) return;
  sessions.set(state.event.code, currentSession());
  if (sessions.size > MAX_SESSIONS) {
    const oldest = [...sessions.entries()].sort((a, b) => (a[1].event.since || 0) - (b[1].event.since || 0))[0];
    if (oldest) sessions.delete(oldest[0]);
  }
}

// ---------------------------------------------------------------- salvataggio su file
let saveTimer = null, saveWarned = false;
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 500);
}
function saveNow() {
  clearTimeout(saveTimer); saveTimer = null;
  const all = new Map(sessions);
  if (state.event.code) all.set(state.event.code, currentSession());
  const out = { version: VERSION, savedAt: Date.now(), active: state.event.code ? state.event.code : null,
    noEvent: state.event.code ? null : currentSession(), sessions: [...all.values()] };
  const tmp = DATA_FILE + '.tmp';
  fs.writeFile(tmp, JSON.stringify(out), (err) => {
    if (err) { if (!saveWarned) { saveWarned = true; console.error('Impossibile salvare le serate:', err.message); } return; }
    fs.rename(tmp, DATA_FILE, () => {});
  });
}
function loadSaved() {
  let j;
  try { j = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); } catch (e) { return; }
  if (!j || !Array.isArray(j.sessions)) return;
  for (const s of j.sessions) {
    const code = s && s.event && cleanCode(s.event.code);
    if (code) { s.event.code = code; sessions.set(code, s); }
  }
  if (j.active && sessions.has(j.active)) { applySession(sessions.get(j.active)); sessions.delete(j.active); }
  else if (j.noEvent) applySession(Object.assign({}, j.noEvent, { event: null }));
  console.log('Serate ripristinate dal file: ' + (sessions.size + (state.event.code ? 1 : 0)));
}
function cleanMode(v) { return (v === 'karaoke' || v === 'games') ? v : 'both'; }
let seq = 0;
const newId = () => (++seq).toString(36) + crypto.randomBytes(3).toString('hex');

// Codice serata leggibile (niente caratteri ambigui come O/0, I/1)
function newEventCode() {
  const AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  const buf = crypto.randomBytes(5);
  for (let i = 0; i < 5; i++) s += AB[buf[i] % AB.length];
  return s;
}
function cleanCode(v) { return (typeof v === 'string' ? v : '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12); }
// Ritorna un messaggio d'errore se la serata attiva non consente questa prenotazione, altrimenti null.
// kind = 'karaoke' | 'games'
function eventGateError(b, kind) {
  if (!state.event.code) return null; // nessuna serata attiva: comportamento classico
  if (!state.event.open) return 'La serata è chiusa: le prenotazioni non sono più accettate.';
  if (cleanCode(b.e) !== state.event.code) return 'QR non valido per questa serata. Inquadra il QR aggiornato mostrato dal gestore.';
  if (kind === 'karaoke' && state.event.mode === 'games') return 'Questa serata è dedicata solo ai giochi: il karaoke non è attivo.';
  if (kind === 'games' && state.event.mode === 'karaoke') return 'Questa serata è dedicata solo al karaoke: i giochi non sono attivi.';
  return null;
}

// ---------------------------------------------------------------- utilità
function lanAddresses() {
  const out = [];
  for (const [ifname, list] of Object.entries(os.networkInterfaces())) {
    for (const a of list || []) {
      if (a.family !== 'IPv4' && a.family !== 4) continue;
      if (a.internal) continue;
      if (a.address.startsWith('169.254.')) continue; // indirizzo "finto" senza rete
      out.push({ ip: a.address, name: ifname });
    }
  }
  const score = (ip) => (ip.startsWith('192.168.') ? 0 : ip.startsWith('10.') ? 1 : /^172\.(1[6-9]|2\d|3[01])\./.test(ip) ? 2 : 3);
  out.sort((a, b) => score(a.ip) - score(b.ip));
  return out;
}

function clean(v, max) {
  if (typeof v !== 'string') return '';
  return v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

function sendJson(res, code, data) {
  const body = JSON.stringify(data);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}

function readBody(req, max) {
  max = max || 10000;
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (c) => {
      data += c;
      if (data.length > max) { data = ''; req.destroy(); }
    });
    req.on('end', () => {
      try { resolve(JSON.parse(data || '{}')); } catch { resolve({}); }
    });
    req.on('error', () => resolve({}));
  });
}

function isAdmin(req, url) {
  const pin = req.headers['x-admin-pin'] || url.searchParams.get('pin') || '';
  const a = Buffer.from(String(pin));
  const b = Buffer.from(ADMIN_PIN);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// Anti-spam semplice: un invio ogni pochi secondi per indirizzo
const lastPost = new Map();
function tooFast(req, kind, ms) {
  const fwd = ONLINE ? String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() : '';
  const key = kind + '|' + (fwd || req.socket.remoteAddress || '');
  const now = Date.now();
  const prev = lastPost.get(key) || 0;
  if (now - prev < ms) return true;
  lastPost.set(key, now);
  return false;
}

// ---------------------------------------------------------------- tempo reale (Server-Sent Events)
const adminClients = new Set();
const publicClients = new Set();

function karaokeSorted() {
  return [...state.karaoke].sort((a, b) => a.order - b.order);
}

function adminSnapshot() {
  return {
    karaoke: karaokeSorted(),
    games: state.games,
    karaokeOpen: state.karaokeOpen,
    gamesOpen: state.gamesOpen,
    gameTitle: state.gameTitle,
    event: { code: state.event.code, open: state.event.open, name: state.event.name, since: state.event.since, mode: state.event.mode },
    sung: state.sung,
    boot: BOOT,
    version: VERSION,
  };
}

function publicSnapshot() {
  // Al cliente mandiamo solo l'ordine della coda (id), non i dati degli altri
  const sorted = karaokeSorted();
  return {
    karaokeOpen: state.karaokeOpen,
    gamesOpen: state.gamesOpen,
    gameTitle: state.gameTitle,
    // quali schede sono attive per questa serata (il cliente mostra solo quelle)
    eventMode: state.event.code ? state.event.mode : 'both',
    queue: sorted.filter((k) => k.status === 'waiting').map((k) => k.id),
    done: sorted.filter((k) => k.status === 'done').map((k) => k.id),
    skipped: sorted.filter((k) => k.status === 'skipped').map((k) => k.id),
    // chi e' stato chiamato dal gestore: {id: orario della chiamata}
    called: Object.fromEntries(sorted.filter((k) => k.status === 'waiting' && k.calledAt).map((k) => [k.id, k.calledAt])),
    gameIds: state.games.map((g) => g.id),
    // risposte segnate come "Indovinato" dal gestore: [{id, name, at}]
    winners: state.games.filter((g) => g.wonAt).sort((a, b) => a.wonAt - b.wonAt).map((g) => ({ id: g.id, name: g.name, at: g.wonAt })),
    sung: state.sung, // canzoni cantate nella serata
    version: VERSION,
  };
}

function push(set, data) {
  const msg = 'data: ' + JSON.stringify(data) + '\n\n';
  for (const res of set) res.write(msg);
}

function broadcast() {
  scheduleSave();
  push(adminClients, adminSnapshot());
  push(publicClients, publicSnapshot());
}

function openStream(req, res, set, snapshot) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Content-Encoding': 'identity',
    'Cache-Control': 'no-store, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.write('retry: 2000\n\n');
  res.write('data: ' + JSON.stringify(snapshot()) + '\n\n');
  set.add(res);
  req.on('close', () => set.delete(res));
}

// "battito" per tenere vive le connessioni sui telefoni
setInterval(() => {
  for (const set of [adminClients, publicClients]) for (const res of set) res.write(': ping\n\n');
}, 20000);

// ---------------------------------------------------------------- file statici
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
};

function serveStatic(res, pathname) {
  const routes = { '/': 'index.html', '/admin': 'admin.html', '/qr': 'qr.html' };
  const rel = routes[pathname] || pathname.replace(/^\/+/, '');
  const file = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!file.startsWith(PUBLIC_DIR + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Pagina non trovata'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(buf);
  });
}

function info() {
  return { version: VERSION, defaultPin: ADMIN_PIN === DEFAULT_PIN, donateUrl: /^https:\/\//.test(DONATE_URL) ? DONATE_URL : '', port: PORT, publicUrl: PUBLIC_URL ? PUBLIC_URL + '/' : '', addresses: ONLINE ? [] : lanAddresses(), vapidPublicKey: PUSH_ON ? VAPID_PUBLIC : '' };
}

// ---------------------------------------------------------------- API
async function handleApi(req, res, url) {
  const p = url.pathname;
  const m = req.method;

  // --- pubblico
  if (m === 'GET' && p === '/api/stream') return openStream(req, res, publicClients, publicSnapshot);
  if (m === 'GET' && p === '/api/state') return sendJson(res, 200, publicSnapshot());
  if (m === 'GET' && p === '/api/info') return sendJson(res, 200, info());

  if (m === 'POST' && p === '/api/karaoke') {
    const b = await readBody(req);
    const name = clean(b.name, 40);
    const song = clean(b.song, 80);
    const artist = clean(b.artist, 60);
    const gErr = eventGateError(b, 'karaoke');
    if (gErr) return sendJson(res, 403, { error: gErr });
    if (!state.karaokeOpen) return sendJson(res, 403, { error: 'Le prenotazioni karaoke sono chiuse in questo momento.' });
    if (!name || !song) return sendJson(res, 400, { error: 'Nome e titolo del brano sono obbligatori.' });
    if (tooFast(req, 'k', THROTTLE_K)) return sendJson(res, 429, { error: 'Aspetta qualche secondo prima di inviare di nuovo.' });
    if (state.karaoke.length >= 1000) return sendJson(res, 503, { error: 'Lista piena, chiedi al gestore.' });
    const now = Date.now();
    const item = { id: newId(), name, song, artist, ts: now, order: now, status: 'waiting', doneAt: null, calledAt: null };
    state.karaoke.push(item);
    broadcast();
    return sendJson(res, 200, { ok: true, item: { id: item.id, name, song, artist, ts: now } });
  }

  if (m === 'POST' && p === '/api/games') {
    const b = await readBody(req);
    const name = clean(b.name, 40);
    const answer = clean(b.answer, 200);
    const gErr = eventGateError(b, 'games');
    if (gErr) return sendJson(res, 403, { error: gErr });
    if (!state.gamesOpen) return sendJson(res, 403, { error: 'Le risposte sono chiuse in questo momento.' });
    if (!name || !answer) return sendJson(res, 400, { error: 'Nome e soluzione sono obbligatori.' });
    if (tooFast(req, 'g', THROTTLE_G)) return sendJson(res, 429, { error: 'Aspetta qualche secondo prima di inviare di nuovo.' });
    if (state.games.length >= 2000) return sendJson(res, 503, { error: 'Lista piena, chiedi al gestore.' });
    const item = { id: newId(), name, answer, ts: Date.now(), wonAt: null };
    state.games.push(item);
    broadcast();
    return sendJson(res, 200, { ok: true, item });
  }

  // registrazione per le notifiche push (facoltativa)
  if (m === 'POST' && p === '/api/subscribe') {
    if (!PUSH_ON) return sendJson(res, 200, { ok: false, push: false });
    const b = await readBody(req);
    const sub = b && b.subscription;
    if (!sub || typeof sub.endpoint !== 'string' || !sub.endpoint) return sendJson(res, 400, { error: 'subscription mancante' });
    if (pushSubs.size > 5000 && !pushSubs.has(sub.endpoint)) return sendJson(res, 503, { error: 'Troppe iscrizioni' });
    const lang = b.lang === 'en' ? 'en' : 'it';
    pushSubs.set(sub.endpoint, { sub, lang });
    linkIds(sub.endpoint, b.ids);
    return sendJson(res, 200, { ok: true, push: true });
  }

  // --- admin
  if (!p.startsWith('/api/admin/')) return sendJson(res, 404, { error: 'Non trovato' });
  if (!isAdmin(req, url)) return sendJson(res, 401, { error: 'PIN errato' });

  if (m === 'GET' && p === '/api/admin/stream') return openStream(req, res, adminClients, adminSnapshot);
  if (m === 'GET' && p === '/api/admin/state') return sendJson(res, 200, adminSnapshot());
  if (m === 'GET' && p === '/api/admin/info') {
    return sendJson(res, 200, info());
  }
  if (m !== 'POST') return sendJson(res, 404, { error: 'Non trovato' });

  const b = await readBody(req, p === '/api/admin/event/restore' ? 3000000 : 10000);
  const item = b.id ? state.karaoke.find((k) => k.id === b.id) : null;
  const wasDone = !!(item && item.status === 'done');

  switch (p) {
    case '/api/admin/karaoke/done':
      if (!item) break;
      if (!wasDone) state.sung++;
      item.status = 'done'; item.doneAt = Date.now(); item.calledAt = null;
      break;
    case '/api/admin/karaoke/call':
      // "Tocca a te!": il telefono del cliente vibra e mostra l'avviso
      if (!item || item.status !== 'waiting') break;
      item.calledAt = Date.now();
      sendPushToId(item.id, (lang) => lang === 'en'
        ? { title: '🎤 Your turn to sing!', body: (item.song ? '🎵 ' + item.song + ' — ' : '') + 'go to the host now!', tag: 'call-' + item.id, url: '/' }
        : { title: '🎤 Tocca a te, canta!', body: (item.song ? '🎵 ' + item.song + ' — ' : '') + 'vai dal gestore, tocca a te!', tag: 'call-' + item.id, url: '/' });
      break;
    case '/api/admin/karaoke/uncall':
      if (!item) break;
      item.calledAt = null;
      break;
    case '/api/admin/karaoke/skip':
      if (!item) break;
      item.status = 'skipped'; item.calledAt = null;
      break;
    case '/api/admin/karaoke/recall': {
      // torna in cima alla coda, pronto per essere richiamato
      if (!item) break;
      const waiting = state.karaoke.filter((k) => k.status === 'waiting');
      const minOrder = waiting.length ? Math.min(...waiting.map((k) => k.order)) : Date.now();
      item.order = minOrder - 1;
      if (wasDone) state.sung = Math.max(0, state.sung - 1);
      item.status = 'waiting'; item.doneAt = null; item.calledAt = null;
      break;
    }
    case '/api/admin/karaoke/requeue':
      // annulla "fatto": rimette in coda nella sua posizione originale
      if (!item) break;
      if (wasDone) state.sung = Math.max(0, state.sung - 1);
      item.status = 'waiting'; item.doneAt = null;
      break;
    case '/api/admin/karaoke/move': {
      // sposta su/giù di una posizione nella coda di attesa
      if (!item || item.status !== 'waiting') break;
      const waiting = state.karaoke.filter((k) => k.status === 'waiting').sort((a, c) => a.order - c.order);
      const i = waiting.indexOf(item);
      const j = b.dir === 'up' ? i - 1 : i + 1;
      if (j < 0 || j >= waiting.length) break;
      const other = waiting[j];
      [item.order, other.order] = [other.order, item.order];
      break;
    }
    case '/api/admin/karaoke/delete':
      // eliminare un "cantato" è una correzione: il contatore scende
      if (wasDone) state.sung = Math.max(0, state.sung - 1);
      state.karaoke = state.karaoke.filter((k) => k.id !== b.id);
      break;
    case '/api/admin/karaoke/clear':
      if (b.scope === 'done') state.karaoke = state.karaoke.filter((k) => k.status !== 'done');
      else { state.karaoke = []; state.sung = 0; }
      break;
    case '/api/admin/karaoke/open':
      state.karaokeOpen = !!b.open;
      break;
    case '/api/admin/games/win': {
      // "Indovinato!": il telefono di chi ha risposto festeggia
      const g = state.games.find((x) => x.id === b.id);
      if (!g) break;
      g.wonAt = b.won === false ? null : Date.now();
      if (g.wonAt) sendPushToId(g.id, (lang) => lang === 'en'
        ? { title: '🏆 Congrats!', body: 'You guessed it! See the host', tag: 'win-' + g.id, url: '/' }
        : { title: '🏆 Complimenti!', body: 'Hai indovinato! Passa dal gestore', tag: 'win-' + g.id, url: '/' });
      break;
    }
    case '/api/admin/games/delete':
      state.games = state.games.filter((g) => g.id !== b.id);
      break;
    case '/api/admin/games/clear':
      state.games = [];
      if (typeof b.title === 'string') state.gameTitle = clean(b.title, 80);
      break;
    case '/api/admin/games/open':
      state.gamesOpen = !!b.open;
      break;
    case '/api/admin/games/title':
      state.gameTitle = clean(b.title, 80);
      break;
    case '/api/admin/event/new': {
      // Apre o RIPRENDE una serata. Il codice è la "password" del QR:
      //  - stesso codice di una serata già esistente -> la riprende (stessa lista, stesso QR)
      //  - codice nuovo (o vuoto = casuale)          -> serata nuova
      //  - fresh = true                              -> stesso codice ma lista svuotata
      let code = cleanCode(b.code);
      if (code.length < 3) code = newEventCode();
      const mode = cleanMode(b.mode);
      const fresh = b.fresh === true;
      let resumed = false;
      if (code === state.event.code && !fresh) {
        resumed = true; // è già la serata attiva: la riapre soltanto
      } else if (code !== state.event.code && sessions.has(code) && !fresh) {
        stashCurrent();
        applySession(sessions.get(code));
        sessions.delete(code);
        resumed = true;
      } else {
        const adopt = !state.event.code && !fresh; // prenotazioni arrivate senza serata attiva: non buttarle
        stashCurrent();
        sessions.delete(code);
        if (adopt) {
          state.event = { code, open: true, name: '', since: Date.now(), mode };
        } else {
          applySession({ event: { code, open: true, name: '', since: Date.now(), mode } });
        }
      }
      state.event.code = code;
      state.event.open = true;
      state.event.mode = mode;
      if (typeof b.name === 'string' && b.name.trim()) state.event.name = clean(b.name, 40);
      if (!state.event.since) state.event.since = Date.now();
      broadcast();
      return sendJson(res, 200, { ok: true, event: state.event, resumed });
    }
    case '/api/admin/event/restore': {
      // La dashboard rimanda i dati che aveva salvato nel browser (dopo un riavvio del server).
      // Unione per id: niente doppioni anche se il ripristino arriva da due dispositivi.
      if (!state.event.code || cleanCode(b.code) !== state.event.code) return sendJson(res, 409, { error: 'Serata diversa' });
      const num = (v) => (Number.isFinite(v) ? v : null);
      const okId = (v) => typeof v === 'string' && /^[a-z0-9]{1,40}$/.test(v);
      const kIds = new Set(state.karaoke.map((k) => k.id));
      for (const k of (Array.isArray(b.karaoke) ? b.karaoke : []).slice(0, 1000)) {
        if (!k || !okId(k.id) || kIds.has(k.id) || state.karaoke.length >= 1000) continue;
        const name = clean(k.name, 40), song = clean(k.song, 80);
        if (!name || !song) continue;
        const status = ['waiting', 'done', 'skipped'].includes(k.status) ? k.status : 'waiting';
        const ts = num(k.ts) || Date.now();
        state.karaoke.push({ id: k.id, name, song, artist: clean(k.artist, 60), ts, order: num(k.order) || ts, status, doneAt: status === 'done' ? (num(k.doneAt) || ts) : null, calledAt: null });
        kIds.add(k.id);
      }
      const gIds = new Set(state.games.map((g) => g.id));
      for (const g of (Array.isArray(b.games) ? b.games : []).slice(0, 2000)) {
        if (!g || !okId(g.id) || gIds.has(g.id) || state.games.length >= 2000) continue;
        const name = clean(g.name, 40), answer = clean(g.answer, 200);
        if (!name || !answer) continue;
        state.games.push({ id: g.id, name, answer, ts: num(g.ts) || Date.now(), wonAt: num(g.wonAt) });
        gIds.add(g.id);
      }
      state.games.sort((a, c) => a.ts - c.ts);
      if (!state.gameTitle && typeof b.gameTitle === 'string') state.gameTitle = clean(b.gameTitle, 80);
      // contatore: somma quello salvato una sola volta per ogni avvio precedente
      const fromBoot = typeof b.boot === 'string' ? b.boot.slice(0, 20) : '';
      if (fromBoot && fromBoot !== BOOT && !state.restored.includes(fromBoot)) {
        const add = Number.isFinite(b.sung) ? Math.max(0, Math.min(100000, Math.floor(b.sung))) : 0;
        state.sung += add;
        state.restored.push(fromBoot);
        if (state.restored.length > 20) state.restored.shift();
      }
      break;
    }
    case '/api/admin/event/close':
      // Chiude la serata: il QR/codice non è più valido, nessuna nuova prenotazione.
      if (state.event.code) state.event.open = false;
      break;
    case '/api/admin/event/reopen':
      // Riapre la serata in corso con lo stesso codice/QR.
      if (state.event.code) state.event.open = true;
      break;
    default:
      return sendJson(res, 404, { error: 'Non trovato' });
  }
  broadcast();
  return sendJson(res, 200, { ok: true });
}

// ---------------------------------------------------------------- avvio
loadSaved();
// salva anche alla chiusura (Ctrl+C / spegnimento del servizio)
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { try { saveNowSync(); } catch (e) {} process.exit(0); });
function saveNowSync() {
  const all = new Map(sessions);
  if (state.event.code) all.set(state.event.code, currentSession());
  fs.writeFileSync(DATA_FILE, JSON.stringify({ version: VERSION, savedAt: Date.now(), active: state.event.code || null,
    noEvent: state.event.code ? null : currentSession(), sessions: [...all.values()] }));
}

const server = http.createServer((req, res) => {
  let url;
  try { url = new URL(req.url, 'http://localhost'); } catch { res.writeHead(400); return res.end(); }
  if (url.pathname.startsWith('/api/')) {
    handleApi(req, res, url).catch((e) => { console.error(e); sendJson(res, 500, { error: 'Errore del server' }); });
  } else if (req.method === 'GET') {
    serveStatic(res, url.pathname);
  } else {
    res.writeHead(405); res.end();
  }
});
server.keepAliveTimeout = 65000;

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') {
    console.error(`\n  La porta ${PORT} e' gia' in uso: probabilmente il programma e' gia' aperto in un'altra finestra.\n`);
  } else {
    console.error(e);
  }
  process.exit(1);
});

server.listen(PORT, '0.0.0.0', () => {
  if (ONLINE) {
    console.log(`Synergy Tool Karaoke v${VERSION} online su ${PUBLIC_URL} (porta ${PORT})`);
    return;
  }
  const ips = lanAddresses();
  const line = '='.repeat(60);
  console.log('\n' + line);
  console.log('  SYNERGY TOOL KARAOKE  v' + VERSION + '');
  console.log(line);
  console.log(`  Dashboard gestore (su questo PC):  http://localhost:${PORT}/admin`);
  console.log(`  PIN gestore: ${ADMIN_PIN}`);
  if (ips.length) {
    console.log('\n  Indirizzo per i clienti (stessa rete Wi-Fi):');
    for (const a of ips) console.log(`     http://${a.ip}:${PORT}    (${a.name})`);
  } else {
    console.log('\n  ATTENZIONE: nessuna rete trovata. Collega il PC al Wi-Fi del locale e riavvia.');
  }
  console.log('\n  QR code da mostrare/stampare:  http://localhost:' + PORT + '/qr');
  console.log('\n  Per chiudere: chiudi questa finestra (le serate restano salvate: riapri lo stesso codice per riprenderle).');
  console.log(line + '\n');
});
