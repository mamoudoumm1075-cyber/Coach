/* Audio : voix ElevenLabs via ton serveur Cloudflare (si configuré), sinon voix et reconnaissance du navigateur.
   Chaque fonction dit honnêtement si elle n’est pas disponible : l’appli bascule alors en mode texte. */

/* ---------- Serveur voix (facultatif) ---------- */
let server = null;
let serverDownUntil = 0, sttDownUntil = 0, sttReason = '';
export let lastServerError = '';
export function setVoiceServer(url, code) {
  url = String(url || '').trim().replace(/\/+$/, '');
  server = url && code ? { url, code: String(code) } : null;
  serverDownUntil = sttDownUntil = 0;
  sttReason = '';
  lastServerError = '';
}
const serverOn = () => !!server && Date.now() > serverDownUntil;
function serverFailed(e) { serverDownUntil = Date.now() + 120000; lastServerError = e; }
/* 'elevenlabs' | 'secours' (serveur en panne, voix du navigateur) | 'navigateur' (aucun serveur) */
export function voiceMode() { return server ? (serverOn() ? 'elevenlabs' : 'secours') : 'navigateur'; }

/* Délai maximal : sur un réseau faible, une requête sans réponse bloquerait la lecture ou le micro */
async function call(srv, path, opts = {}, ms = 12000) {
  let r;
  const ab = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const t = ab ? setTimeout(() => ab.abort(), ms) : 0;
  try { r = await fetch(srv.url + path, { ...opts, signal: ab ? ab.signal : undefined, headers: { ...(opts.headers || {}), 'X-LQ-Code': srv.code } }); }
  catch (e) { throw new Error('reseau'); }
  finally { clearTimeout(t); }
  if (!r.ok) {
    let o = {};
    try { o = await r.json() || {}; } catch (x) { /* rien */ }
    throw Object.assign(new Error(o.error || 'serveur'), { status: o.status });
  }
  return r;
}
/* Test depuis le profil, avec l’adresse et le code tapés (pas encore enregistrés) */
export async function pingServer(url, code) {
  const r = await call({ url: String(url).trim().replace(/\/+$/, ''), code }, '/ping');
  return r.json();
}
export const SERVER_ERRORS = {
  code: 'Code secret refusé : vérifie qu’il est identique à ACCESS_CODE dans Cloudflare.',
  config: 'Le serveur n’a pas ses secrets : ajoute ELEVENLABS_API_KEY et ACCESS_CODE dans Cloudflare.',
  limite: 'Limite du jour atteinte : la voix du navigateur prend le relais jusqu’à demain.',
  elevenlabs: 'ElevenLabs a refusé la demande : vérifie la clé et les crédits restants.',
  reseau: 'Serveur injoignable : vérifie l’adresse (elle commence par https://) et ta connexion.',
  route: 'Adresse incorrecte : colle l’adresse du Worker, sans rien après.',
  serveur: 'Le serveur a rencontré une erreur. Réessaie plus tard.'
};

/* ---------- Déblocage du son (indispensable sur iPhone) ----------
   - mode silencieux : Safari 17+ laisse sortir le son d’une appli qui le demande (audioSession « playback »)
   - Web Audio et la voix du navigateur doivent être lancés une première fois pendant un toucher
   - après une mise en veille, le son est suspendu : on le relance au retour et au toucher suivant */
let actx = null, unlocked = false;
function audioCtx() {
  if (!actx) { const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext); if (AC) try { actx = new AC(); } catch (e) { actx = null; } }
  return actx;
}
/* Mode « lecture » (son malgré le mode silencieux) ; pendant le micro, mode « lecture et enregistrement »,
   sinon iOS refuse le micro (« Aucun micro détecté ») */
let micActive = false;
function setSession(type) {
  try { if (navigator.audioSession && navigator.audioSession.type !== type) navigator.audioSession.type = type; } catch (e) { /* non pris en charge */ }
}
function setPlayback() { if (!micActive) setSession('playback'); }
function micStart(type = 'play-and-record') { micActive = true; setSession(type); }
function micEnd() { micActive = false; setPlayback(); }
export function unlockAudio(event) {
  if (micActive || event?.target?.closest?.('[data-act="mic"], [data-act="testInput"]')) return;
  setPlayback();
  const c = audioCtx();
  if (c && c.state !== 'running') c.resume().catch(() => {});
  if (unlocked) return;
  unlocked = true;
  if (c) {
    try { const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, 22050); s.connect(c.destination); s.start(0); } catch (e) { /* rien */ }
    loadSfx();
  }
  /* la voix du navigateur se « réveille » avec une première phrase muette pendant le toucher */
  if (browserTTS()) try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; window.speechSynthesis.speak(u); } catch (e) { /* rien */ }
}
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => { stopSpeaking(); stopListening(); });
  setPlayback();
  for (const ev of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(ev, unlockAudio, true);
  /* appli quittée ou téléphone verrouillé : on coupe la voix et le micro (sinon Safari les laisse bloqués au retour) */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { stopSpeaking(); stopListening(); return; }
    if (actx && actx.state !== 'running') actx.resume().catch(() => {});
    try { const sy = window.speechSynthesis; if (sy && (sy.speaking || sy.pending)) sy.cancel(); } catch (e) { /* rien */ }
  });
}
/* Message honnête quand le son ne sort pas */
export const SOUND_HELP = 'Pas de son ? Sur iPhone, coupe le mode silencieux (bouton sur le côté) et monte le volume, puis touche à nouveau « Écouter ».';

/* Cache : en mémoire pour la séance, et dans le téléphone pour ne jamais payer deux fois la même phrase */
const mem = new Map();
const CACHE = 'lq-voix';
function voiceBuffer(text, slot, rate) {
  const voice = slot % 2 === 0 ? 'a' : 'b', speed = rate <= 0.8 ? 0.85 : rate >= 1 ? 1.1 : 1;
  const k = voice + '|' + speed + '|' + text;
  if (!mem.has(k)) {
    if (mem.size > 80) mem.delete(mem.keys().next().value);
    const p = fetchVoice(k, text, voice, speed);
    mem.set(k, p);
    p.catch(() => mem.delete(k));
  }
  return mem.get(k);
}
async function fetchVoice(k, text, voice, speed) {
  const req = new Request('https://lq-voix.invalid/' + encodeURIComponent(k));
  let store = null;
  try { store = typeof caches !== 'undefined' ? await caches.open(CACHE) : null; } catch (e) { store = null; }
  if (store) { const hit = await store.match(req); if (hit) return hit.arrayBuffer(); }
  const r = await call(server, '/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, voice, speed }) });
  const buf = await r.arrayBuffer();
  if (store) try { await store.put(req, new Response(buf.slice(0), { headers: { 'Content-Type': 'audio/mpeg' } })); } catch (e) { /* stockage plein : tant pis */ }
  return buf;
}

let gen = 0, src = null;
async function playBuffer(buf, g) {
  const c = audioCtx();
  if (!c) throw new Error('audio');
  if (c.state !== 'running') await Promise.race([c.resume(), new Promise(r => setTimeout(r, 600))]);
  if (c.state !== 'running') throw new Error('audio');
  const data = await new Promise((ok, ko) => c.decodeAudioData(buf.slice(0), ok, ko));
  if (g !== gen) return null;
  return new Promise(res => {
    const s = c.createBufferSource();
    s.buffer = data;
    s.connect(c.destination);
    /* filet : si le son est suspendu (téléphone verrouillé, appel), « onended » n’arrive jamais */
    const guard = setTimeout(() => { if (s.onended) s.onended(); }, data.duration * 1000 + 1500);
    s.onended = () => { clearTimeout(guard); s.onended = null; if (src === s) src = null; res(g === gen ? true : null); };
    src = s;
    s.start();
  });
}

/* ---------- Voix du navigateur ---------- */
let voices = [];
let ttsBroken = false;
function loadVoices() {
  try { voices = window.speechSynthesis.getVoices().filter(v => /^en(-|_|$)/i.test(v.lang)); } catch (e) { voices = []; }
}
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = loadVoices;
}
function browserTTS() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window && !ttsBroken;
}

export function ttsAvailable() { return serverOn() || browserTTS(); }
export function voiceCount() { return voices.length; }

/* Deux voix différentes pour les dialogues quand l’appareil en propose plusieurs */
/* Voix les plus naturelles d’abord (voix améliorées d’Apple, voix Google, voix installées sur l’appareil) */
const voiceRank = v => (/premium|enhanced|natural|neural/i.test(v.name) ? 0 : /google|samantha|daniel|karen|moira|serena|alex|aaron|nicky/i.test(v.name) ? 1 : v.localService ? 2 : 3);
function pickVoice(slot) {
  if (!voices.length) loadVoices();
  if (!voices.length) return null;
  const us = voices.filter(v => /en-US/i.test(v.lang)), gb = voices.filter(v => /en-GB/i.test(v.lang));
  const pool = slot % 2 === 0 ? (us.length ? us : voices) : (gb.length ? gb : voices.length > 1 ? [voices[1]] : voices);
  return pool.slice().sort((a, b) => voiceRank(a) - voiceRank(b))[0];
}

let cancelAt = 0;
export function stopSpeaking() {
  gen++;
  try { if (src) { src.stop(); src = null; } } catch (e) { /* rien */ }
  try { const sy = window.speechSynthesis; if (sy.speaking || sy.pending) { sy.cancel(); cancelAt = Date.now(); } } catch (e) { /* rien */ }
}

/* Résultat d’une lecture : true (lue), false (échec : son bloqué ou indisponible), null (interrompue par l’appli) */
async function browserSpeak(text, slot, rate, g) {
  if (!browserTTS()) return false;
  /* Safari perd une phrase lancée juste après une annulation : on laisse passer un instant */
  const wait = 120 - (Date.now() - cancelAt);
  if (wait > 0) await new Promise(r => setTimeout(r, wait));
  if (g !== gen) return null;
  return new Promise(resolve => {
    try {
      const sy = window.speechSynthesis;
      const u = new SpeechSynthesisUtterance(text);
      u.lang = slot % 2 === 0 ? 'en-US' : 'en-GB';
      const v = pickVoice(slot);
      if (v) u.voice = v;
      u.rate = rate;
      let done = false;
      const end = ok => { if (done) return; done = true; clearTimeout(guard); resolve(g !== gen ? null : ok); };
      u.onend = () => end(true);
      u.onerror = e => end(e && (e.error === 'interrupted' || e.error === 'canceled') ? null : false);
      /* filet de sécurité : certains navigateurs n’annoncent jamais la fin d’une phrase */
      /* (certains lisent la phrase sans aucun événement : on considère qu’elle est passée) */
      const guard = setTimeout(() => end(true), 2500 + (text.length * 110) / rate);
      if (sy.paused) sy.resume();
      sy.speak(u);
    } catch (e) { ttsBroken = true; resolve(false); }
  });
}

/* Une lecture demandée par un bouton remplace la précédente (plusieurs appuis rapides = une seule voix) */
export function speak(text, opts) {
  stopSpeaking();
  return speakOne(text, opts);
}
async function speakOne(text, { slot = 0, rate = 0.9 } = {}) {
  const g = gen;
  if (serverOn()) {
    try { return await playBuffer(await voiceBuffer(text, slot, rate), g); }
    catch (e) { if (g !== gen) return null; if (SERVER_ERRORS[e.message]) serverFailed(e.message); }
  }
  return browserSpeak(text, slot, rate, g);
}

/* Lit une suite de répliques [locuteur, texte] en alternant les voix */
export async function speakLines(lines, rate) {
  stopSpeaking();
  const g = gen;
  const slots = {};
  let n = 0;
  for (const [who] of lines) if (!(who in slots)) slots[who] = n++;
  /* le serveur prépare toutes les répliques en même temps : pas d’attente entre deux voix */
  if (serverOn()) for (const [who, text] of lines) voiceBuffer(text, slots[who], rate).catch(() => {});
  for (const [who, text] of lines) {
    const ok = await speakOne(text, { slot: slots[who], rate });
    if (g !== gen) return null;
    if (ok !== true) return ok;
    await new Promise(r => setTimeout(r, 250));
  }
  return true;
}

/* ---------- Micro ---------- */
function browserSTT() { return typeof window !== 'undefined' && !!(window.SpeechRecognition || window.webkitSpeechRecognition); }
const canRecord = () => typeof window !== 'undefined' && typeof MediaRecorder !== 'undefined' && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
export function sttAvailable() { return micByServer() || browserSTT(); }
/* Avec le serveur, on enregistre puis on transcrit : un second appui sur le micro termine la phrase */
export function micByServer() { return serverOn() && Date.now() > sttDownUntil && canRecord(); }

/* Une seule tâche micro à la fois. Annuler (navigation) n’est pas valider (2e appui). */
let job = null;
export function stopListening() { job?.cancel(); }
export function finishListening() { job?.finish?.(); }
async function withMic(fn) {
  stopListening();
  stopSpeaking();
  const task = { cancelled: false, cancel() {
    this.cancelled = true;
    this.abort?.();
  } };
  job = task;
  micStart();
  try { return await fn(task); }
  finally { if (job === task) { job = null; micEnd(); } }
}
const cancelled = () => new Error('aborted');
function check(task) { if (task.cancelled) throw cancelled(); }
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
function micError(e) {
  if (['NotAllowedError', 'SecurityError'].includes(e.name)) return new Error('not-allowed');
  if (['NotFoundError', 'OverconstrainedError'].includes(e.name)) return new Error('audio-capture');
  return new Error('mic-busy');
}

export function listen({ lang = 'en-US', maxMs = 45000, onPhase = () => {}, enough = () => false, terms = [] } = {}) {
  const srv = micByServer() ? server : null;
  if (srv) sttReason = '';
  return withMic(async task => {
    if (srv) {
      try { return await record(task, srv, maxMs, onPhase, terms); }
      catch (e) {
        check(task);
        if (SERVER_ERRORS[e.message] || ['format', 'taille'].includes(e.message)) {
          /* Un refus de transcrire ne coupe pas les voix, qui passent par un autre modèle. */
          if (['elevenlabs', 'limite', 'format', 'taille'].includes(e.message)) sttDownUntil = Date.now() + 120000;
          else serverFailed(e.message);
          sttReason = serverDetail(e);
          throw Object.assign(new Error('server'), { detail: sttReason });
        }
        throw e;
      }
    }
    try { return await browserListen(task, lang, maxMs, onPhase, enough); }
    catch (e) {
      /* Le micro du navigateur ne donne rien non plus : rappeler pourquoi le serveur a été mis de côté. */
      if (sttReason && ['no-start', 'no-speech', 'service-not-allowed', 'network', 'unavailable'].includes(e.message)) e.detail = sttReason;
      if (e.message !== 'audio-capture') throw e;
      onPhase('opening');
      await delay(300);
      check(task);
      setSession('auto');
      return browserListen(task, lang, maxMs, onPhase, enough);
    }
  });
}

/* Le moteur du téléphone s’arrête à la première pause. Tant que le joueur n’a pas touché « Terminer »,
   on rouvre l’écoute et on met les morceaux bout à bout. */
const FIRST_WORDS = 15000, PAUSE = 3000;
function browserListen(task, lang, maxMs, onPhase, enough) {
  return new Promise((resolve, reject) => {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!R) return reject(new Error('unavailable'));
    let rec, live = false, done = false, started = false, ended = false, sure = true;
    let said = '', last = '', words = '', isFinal = false, timeout, guard, quiet, again;
    const all = () => [said, words].filter(Boolean).join(' ');
    const mute = () => { if (rec) rec.onresult = rec.onend = rec.onerror = rec.onstart = rec.onaudiostart = rec.onspeechstart = null; live = false; };
    function finish(reason, abort = false) {
      if (done) return;
      done = true;
      for (const t of [timeout, guard, quiet, again]) clearTimeout(t);
      task.abort = task.finish = null;
      mute();
      if (abort) try { rec.abort(); } catch {}
      if (words && !isFinal) sure = false;
      const text = all();
      if (reason) reject(new Error(reason));
      /* Safari iOS peut ne jamais marquer un résultat « final » : si l’écoute a été terminée (2e appui, délai), les derniers mots comptent */
      else if (text && (sure || ended)) resolve(text);
      else reject(Object.assign(new Error(text ? 'partial' : started ? 'no-speech' : 'no-start'), { heard: text }));
    }
    /* Fin d’un morceau décidée par le moteur, pas par le joueur. */
    function pause() {
      if (done) return;
      if (ended || !all() || (isFinal && enough(all()))) return finish();
      mute();
      clearTimeout(guard); guard = 0;
      if (words) {
        if (!isFinal) sure = false;
        said = all(); last = words; words = ''; isFinal = false;
        clearTimeout(quiet);
        quiet = setTimeout(() => finish(null, true), PAUSE);
      }
      onPhase('pause', said);
      clearTimeout(again);
      again = setTimeout(open, 150);
    }
    task.abort = () => finish('aborted', true);
    task.finish = () => {
      if (done || ended) return;
      ended = true;
      onPhase('transcription');
      if (!live) return finish();
      clearTimeout(guard);
      guard = setTimeout(() => finish(null, true), 2000);
      try { rec.stop(); } catch { finish(null, true); }
    };
    function open() {
      if (done) return;
      rec = new R();
      rec.lang = lang;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.continuous = false;
      rec.onstart = () => { if (!started) onPhase('ready'); };
      rec.onaudiostart = () => { started = true; if (!said) onPhase('listening'); };
      rec.onspeechstart = () => { started = true; if (!said) onPhase('voice'); };
      rec.onresult = e => {
        /* Une hypothèse remplace la précédente. Safari peut fournir une liste non itérable. */
        const list = Array.from(e.results || []);
        words = list.map(r => r[0]?.transcript || '').join(' ').trim();
        /* Même morceau redonné après la réouverture : une répétition, pas la suite de la phrase. */
        if (said && words.toLowerCase() === last.toLowerCase()) { words = ''; return; }
        /* Un morceau confirmé suffit : la suite, même provisoire, vient de la même phrase. */
        isFinal = isFinal || list.some(r => r.isFinal !== false && r[0]?.transcript?.trim());
        if (words) {
          onPhase('words', all());
          clearTimeout(quiet);
          quiet = setTimeout(() => finish(null, true), PAUSE + 1000);
        }
        if (ended) return;
        clearTimeout(guard); guard = 0;
        /* Tout est confirmé mais le moteur ne se ferme pas. S’il reste du provisoire, le joueur parle encore. */
        if (words && list.every(r => r.isFinal !== false)) guard = setTimeout(() => { try { rec.abort(); } catch {} pause(); }, 1500);
      };
      rec.onerror = e => {
        // Certains moteurs coupent le flux après avoir fourni des mots provisoires.
        // Laisser le joueur les valider, sauf s’il a annulé l’écoute.
        if (!all() || task.cancelled) finish(e.error || 'error');
        else if (e.error === 'no-speech') pause();
        else finish();
      };
      rec.onend = pause;
      live = true;
      try { rec.start(); } catch (e) { all() ? finish() : finish(micError(e).message); }
    }
    timeout = setTimeout(() => task.finish?.(), maxMs);
    quiet = setTimeout(() => task.finish?.(), FIRST_WORDS);
    open();
  });
}

/* Arrêter aussi un flux accordé après l’expiration de la demande d’autorisation. */
const release = stream => stream?.getTracks().forEach(t => t.stop());
async function openStream(task) {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('unavailable');
  let timer, closed = false;
  const deadline = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('permission-timeout')), 18000);
    task.abort = () => reject(cancelled());
  });
  const request = async () => {
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) { throw micError(e); }
    if (closed || task.cancelled) { release(stream); throw cancelled(); }
    return stream;
  };
  try {
    try { return await Promise.race([request(), deadline]); }
    catch (e) {
      if (!['audio-capture', 'mic-busy'].includes(e.message)) throw e;
      await Promise.race([delay(300), deadline]);
      check(task);
      setSession('auto');
      return await Promise.race([request(), deadline]);
    }
  } finally { closed = true; clearTimeout(timer); task.abort = null; }
}

async function meter(stream) {
  const c = audioCtx();
  if (!c) return null;
  let input;
  try {
    if (c.state !== 'running') await Promise.race([c.resume(), delay(450)]);
    if (c.state !== 'running') return null;
    input = c.createMediaStreamSource(stream);
    const analyser = c.createAnalyser();
    analyser.fftSize = 1024;
    input.connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    return {
      read() {
        analyser.getFloatTimeDomainData(samples);
        let sum = 0;
        for (const v of samples) sum += v * v;
        return Math.sqrt(sum / samples.length);
      },
      close() { input.disconnect(); }
    };
  } catch { input?.disconnect(); return null; }
}

/* Test indépendant de la transcription. Aucune sauvegarde, aucun appel réseau. */
export function testInput(onLevel) {
  return withMic(async task => {
    let stream, m;
    try {
      stream = await openStream(task);
      check(task);
      m = await meter(stream);
      check(task);
      if (!m) throw new Error('no-meter');
      let peak = 0;
      for (let i = 0; i < 50; i++) {
        check(task);
        const rms = m.read();
        peak = Math.max(peak, rms);
        onLevel(Math.min(1, rms * 14));
        await delay(80);
      }
      check(task);
      return peak;
    } finally { release(stream); m?.close(); }
  });
}

/* Essai volontaire sur cet appareil. Aucune transcription, aucun appel serveur. */
export function canSample() { return canRecord(); }
export function localSample(onPhase) {
  return withMic(task => capture(task, 6000, onPhase, false));
}

const SILENCE = 7000;
async function capture(task, maxMs, onPhase, autoEnd) {
  let stream, rec, m, timer, guard, closed = false;
  const chunks = [];
  try {
    stream = await openStream(task);
    check(task);
    try { rec = new MediaRecorder(stream); } catch { throw new Error('unavailable'); }
    await new Promise((resolve, reject) => {
      rec.ondataavailable = e => { if (e.data?.size) chunks.push(e.data); };
      rec.onerror = () => reject(new Error('mic-busy'));
      rec.onstop = resolve;
      task.abort = () => reject(cancelled());
      task.finish = () => {
        if (guard) return;
        guard = setTimeout(() => reject(new Error('mic-busy')), 2000);
        try { rec.stop(); } catch { reject(new Error('mic-busy')); }
      };
      rec.onstart = () => onPhase('record');
      try { rec.start(250); } catch { return reject(new Error('mic-busy')); }
      const start = Date.now();
      /* La mesure du volume arrive après : attendre ferait perdre le premier mot. */
      meter(stream).then(x => { if (closed) x?.close(); else m = x; });
      let lastSound = 0, noise = 1, waiting = false;
      timer = setInterval(() => {
        if (guard) return;
        const now = Date.now();
        if (m) {
          const rms = m.read();
          onPhase('level', Math.min(1, rms * 14));
          /* Seuil relatif au bruit de la pièce : une voix douce n’est pas un silence. */
          noise = Math.min(rms, noise * 1.01);
          if (rms > Math.max(0.003, Math.min(0.02, noise * 2.2))) lastSound = now;
        }
        if (now - start >= maxMs) return task.finish();
        if (!autoEnd || !m) return;
        /* Arrêt automatique seulement après un long silence, annoncé avant. */
        const left = (lastSound ? lastSound + SILENCE : start + 20000) - now;
        if (left <= 0) return task.finish();
        if (left < 3000 && !waiting) { waiting = true; onPhase('silence'); }
        else if (left > 3000 && waiting) { waiting = false; onPhase('record'); }
      }, 100);
    });
  } finally {
    closed = true;
    clearInterval(timer); clearTimeout(guard);
    task.abort = task.finish = null;
    if (rec && rec.state !== 'inactive') try { rec.stop(); } catch {}
    release(stream); m?.close();
    if (job === task) micEnd();
  }
  check(task);
  /* Le volume seul ne doit pas faire rejeter une voix basse avant la transcription. */
  const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
  if (!blob.size) throw new Error('no-speech');
  return blob;
}

async function record(task, srv, maxMs, onPhase, terms) {
  const blob = await capture(task, maxMs, onPhase, true);
  check(task);
  onPhase('transcription');
  const r = await call(srv, '/stt' + (terms.length ? '?mots=' + encodeURIComponent(terms.join('|')) : ''), { method: 'POST', headers: { 'Content-Type': blob.type.split(';')[0] }, body: blob }, 40000);
  const { text } = await r.json();
  check(task);
  if (!text?.trim()) throw new Error('no-speech');
  return text.trim();
}

function serverDetail(e) {
  if (e.message === 'elevenlabs') {
    if ([401, 403].includes(e.status)) return 'ElevenLabs refuse la clé pour le micro (code ' + e.status + '). Active « Speech to Text » sur ta clé.';
    if ([400, 404, 422].includes(e.status)) return 'ElevenLabs refuse la transcription (code ' + e.status + '). Dans Cloudflare, règle STT_MODEL sur scribe_v2.';
    return 'ElevenLabs n’a pas transcrit ta phrase' + (e.status ? ' (code ' + e.status + ')' : '') + '. Vérifie tes crédits, puis réessaie.';
  }
  if (e.message === 'limite') return 'Limite du micro atteinte : attends un peu ou reviens demain. Tu peux répondre par écrit.';
  if (e.message === 'format' || e.message === 'taille') return 'Le serveur n’a pas accepté l’enregistrement (' + e.message + '). Réessaie avec une phrase courte.';
  return SERVER_ERRORS[e.message];
}
export const sttMessage = e => e.detail || STT_ERRORS[e.message];
export const STT_ERRORS = {
  'aborted': 'Écoute annulée. Tu peux recommencer.',
  'permission-timeout': 'Autorisation en attente. Vérifie la demande du micro et réessaie.',
  'no-meter': 'Le micro a pu s’ouvrir mais la mesure du niveau est indisponible.',
  'no-start': 'L’écoute n’a pas démarré. Essaie le test du micro ou ouvre le jeu dans Safari.',
  'partial': 'La transcription est incomplète. Réessaie ou dicte ta phrase au clavier.',
  'not-allowed': 'Le micro est refusé. Autorise-le dans les réglages du navigateur, ou réponds par écrit.',
  'service-not-allowed': 'La reconnaissance vocale n’est pas autorisée ici (fréquent dans une appli installée sur iPhone). Réponds par écrit, ou configure le serveur voix dans le profil.',
  'no-speech': 'Aucun mot reconnu. Essaie le test du micro ou la dictée du clavier en anglais.',
  'network': 'La reconnaissance vocale a besoin d’internet. Réponds par écrit.',
  'audio-capture': 'Le service vocal n’a pas pu ouvrir le micro. Essaie le test du micro.',
  'mic-busy': 'Le micro n’a pas pu démarrer (il est peut-être utilisé par une autre appli). Réessaie, ou réponds par écrit.',
  'unavailable': 'La reconnaissance vocale n’existe pas dans ce navigateur. Réponds par écrit.',
  'server': 'Le serveur voix n’a pas répondu (ou la limite du jour est atteinte). Réessaie : l’appli repasse sur le micro du navigateur s’il existe, sinon réponds par écrit.'
};

/* ---------- Bruitages (générés avec ElevenLabs) ---------- */
const SFX = { ok: 'son-juste', ko: 'son-faux', combo: 'son-combo', win: 'son-victoire', time: 'son-temps', mic: 'son-micro' };
const cache = {}, sfxBuf = {};
let sfxLoading = null;
const sfxUrl = file => (typeof window !== 'undefined' && window.__LQ_SONS && window.__LQ_SONS[file]) || 'sons/' + file + '.mp3';
/* Bruitages décodés une fois dans Web Audio : fiables sur iPhone une fois le son débloqué */
function loadSfx() {
  const c = audioCtx();
  if (!c || sfxLoading) return sfxLoading;
  sfxLoading = Promise.all(Object.entries(SFX).map(async ([k, f]) => {
    try { const ab = await (await fetch(sfxUrl(f))).arrayBuffer(); sfxBuf[k] = await new Promise((ok, ko) => c.decodeAudioData(ab, ok, ko)); } catch (e) { /* secours : élément audio */ }
  }));
  return sfxLoading;
}
export let soundOn = true;
export function setSound(v) { soundOn = !!v; }
export function sfx(name) {
  if (!soundOn) return;
  const c = actx;
  if (c && sfxBuf[name]) {
    try {
      if (c.state !== 'running') c.resume().catch(() => {});
      const s = c.createBufferSource(), gain = c.createGain();
      s.buffer = sfxBuf[name];
      gain.gain.value = 0.6;
      s.connect(gain); gain.connect(c.destination);
      s.start();
      return;
    } catch (e) { /* secours ci-dessous */ }
  }
  if (typeof Audio === 'undefined') return;
  try {
    /* version fichier unique : les sons sont intégrés au HTML (window.__LQ_SONS) */
    const embedded = typeof window !== 'undefined' && window.__LQ_SONS && window.__LQ_SONS[SFX[name]];
    const a = cache[name] || (cache[name] = new Audio(embedded || 'sons/' + SFX[name] + '.mp3'));
    a.currentTime = 0;
    a.volume = 0.6;
    a.play().catch(() => {});
  } catch (e) { /* rien */ }
}
