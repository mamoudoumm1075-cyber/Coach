/* Moteur de jeu : fait jouer une suite de cartes (quête, session, boss, évaluation…) puis affiche le bilan. */
import { ctx } from './ctx.js';
import { esc, icon, portrait, bar, toast, pl, watchSound } from './ui.js';
import { recordAnswer, recordToeic, checkTyped, wordMatch, normalize, shuffle, levelInfo, srsReview, SKILL_LABEL, today } from './logic.js';
import { speak, speakLines, stopSpeaking, ttsAvailable, sttAvailable, listen, stopListening, finishListening, micByServer, sttMessage, sfx, SOUND_HELP } from './audio.js';
import { VOCAB_BY_ID, DECODE_BY_ID } from '../data/codex.js';
import { EXPR_BY_ID, NOTIONS, evalLibre } from '../data/parcours.js';
import { DIALOGUES, CHARACTERS, DIALOGUE_ART } from '../data/world.js';
import { TENSE_BY_ID } from '../data/tenses.js';
import { PARTS } from '../data/toeic.js';
import { IRR_BY_ID, learnWord, ITEMS, notionKeys, rememberToeic } from './content.js';
import { openWordSheet, openTenseSheet, openDecodeSheet, openCodexSheet, wordEntryHTML } from './codexview.js';

let R = null;
const layer = () => document.getElementById('play');

/* ---------- Démarrage ---------- */
/* opts : { mode, title, subtitle, noHelp, seconds, boss: { name, pass }, pass, onDone(summary) → infos de bilan } */
export function startRun(cards, opts) {
  stopListening();
  stopSpeaking();
  const S = ctx.S;
  R = {
    cards: cards.filter(Boolean), i: opts.start || 0, results: opts.results || [], opts, t0: Date.now(), xp0: S.xp, lvl0: levelInfo(S.xp).level,
    learned: [], reviewed: [], cur: null, dl: 0, ended: false, combo: 0
  };
  if (opts.boss) {
    const n = R.cards.length;
    /* needed : bonnes réponses pour abattre le boss (Tour des examens) ; sinon le seuil de réussite */
    R.needed = opts.boss.needed || Math.ceil(n * opts.boss.pass);
    R.allowed = n - R.needed;
    R.hearts = R.allowed + 1;
  }
  if (opts.seconds) {
    R.deadline = Date.now() + opts.seconds * 1000;
    R.timer = setInterval(tick, 500);
  }
  const el = layer();
  el.hidden = false;
  document.body.classList.add('playing');
  render();
}

function tick() {
  if (!R || R.ended) return;
  const left = Math.max(0, Math.round((R.deadline - Date.now()) / 1000));
  const t = document.getElementById('runTimer');
  if (t) { t.textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'); t.classList.toggle('urgent', left <= 30); }
  if (left <= 0) { sfx('time'); finish('time'); }
}

function closeRun() {
  stopSpeaking(); stopListening();
  if (R && R.timer) clearInterval(R.timer);
  R = null;
  const el = layer();
  el.hidden = true;
  el.className = 'play';
  el.innerHTML = '';
  document.body.classList.remove('playing');
}

/* ---------- Rendu ---------- */
/* Vies : des cœurs, ou un cœur et un nombre quand il y en a beaucoup (tests blancs) */
function heartsHTML(cls) {
  const max = R.allowed + 1;
  if (max > 6) return `<div class="hearts compact ${cls}" aria-label="${R.hearts} vies restantes"><span class="on">${icon('heart', 18)}</span><b>${R.hearts}</b></div>`;
  return `<div class="hearts ${cls}" aria-label="${R.hearts} vies restantes">${Array.from({ length: max }, (_, k) => `<span class="${k < R.hearts ? 'on' : ''}">${icon('heart', 18)}</span>`).join('')}</div>`;
}
function bossHp() {
  const tot = R.opts.boss.needed || R.cards.length;
  return Math.max(0, 100 - (R.results.filter(r => r.ok).length / tot) * 100);
}
function header() {
  const n = R.cards.length, pct = n ? (R.i / n) * 100 : 0;
  const boss = R.opts.boss;
  return `<header class="run-head">
    <button class="icon-btn" data-act="quit" aria-label="Quitter">${icon('x')}</button>
    <div class="run-title"><span>${esc(R.opts.title)}</span><div class="run-progress">${bar(pct, 'thin')}<small>${Math.min(R.i + 1, n)}/${n}</small></div></div>
    ${R.opts.seconds ? `<span id="runTimer" class="timer">${icon('clock', 16)} --:--</span>` : ''}
    ${R.opts.noHelp ? '' : `<button class="icon-btn" data-act="codex" aria-label="Ouvrir le Codex">${icon('codex')}</button>`}
  </header>
  ${boss ? `<div class="boss-bar ${R.bossDown ? 'down' : ''}"><div><b>${esc(boss.name)}${R.bossDown ? ' · vaincu' : ''}</b>${bar(bossHp(), 'danger')}</div>
    ${heartsHTML('')}</div>` : ''}`;
}

function render() {
  if (!R) return;
  if (R.i >= R.cards.length) return finish('done');
  let card = R.cards[R.i];
  /* filet de sécurité : un exercice raté arrivé comme carte de révision est rejoué comme exercice */
  if (card.kind === 'recall' && card.id.startsWith('q:') && ITEMS[card.id.slice(2)]) card = R.cards[R.i] = { kind: 'item', item: ITEMS[card.id.slice(2)] };
  /* parcours : retrouver l’ordre des choix et les aides déjà ouvertes */
  const garde = R.opts.track ? R.opts.track.lire(R.i) : {};
  R.cur = { ecoutes: 0, ...garde, card, answered: false, at: Date.now() };
  /* décor : illustration du dialogue, sinon celle de la mission ou du boss */
  if (card.item?.part && R.opts.mode !== 'placement') rememberToeic(ctx.S, card.item);
  const bg = card.art || (card.kind === 'dialogue' ? (DIALOGUE_ART[card.id] || R.opts.bg) : R.opts.bg);
  const el = layer();
  el.classList.toggle('scene-on', !!bg);
  el.classList.toggle('dialogue-on', card.kind === 'dialogue' || !!card.art);
  el.classList.toggle('boss-on', !!R.opts.boss);
  el.style.setProperty('--scene', bg ? `url(${bg})` : 'none');
  el.style.setProperty('--hue', (R.opts.hue || 0) + 'deg');
  let body = '';
  if (card.kind === 'stage') body = stageHTML(card);
  else if (card.kind === 'dialogue') { R.dl = 0; body = dialogueHTML(card); }
  else if (card.kind === 'learn') body = learnHTML(card);
  else if (card.kind === 'expr') body = exprHTML(card);
  else if (card.kind === 'recall') body = recallHTML(card);
  else body = itemHTML(card.item);
  layer().innerHTML = header() + `<main class="run-body card-in" id="runBody">${body}</main><footer class="run-foot" id="runFoot">${footInitial(card)}</footer>`;
  bindCard(card);
  memo();
  if (R.opts.seconds) tick();
  if (R.opts.boss && R.i === 0 && !R.introShown) {
    R.introShown = true;
    const intro = document.createElement('div');
    intro.className = 'boss-intro';
    intro.setAttribute('aria-hidden', 'true');
    intro.innerHTML = `<span>Combat</span><b>${esc(R.opts.boss.name)}</b><small>${R.allowed + 1} vie${R.allowed ? 's' : ''} · ${Math.round(R.opts.boss.pass * 100)} % pour vaincre</small>`;
    el.appendChild(intro);
    setTimeout(() => intro.remove(), 2200);
  }
  const h = layer().querySelector('.run-body h2, .run-body .prompt');
  if (h) h.setAttribute('tabindex', '-1');
}

function footInitial(card) {
  if (card.kind === 'stage') return `<button class="btn primary" data-act="next">Commencer</button>`;
  if (card.kind === 'learn' || card.kind === 'expr') return `<button class="btn primary" data-act="next">J’ai compris, continuer</button>`;
  if (card.kind === 'dialogue' || card.kind === 'recall') return '';
  const it = card.item;
  if (it.type === 'type') return `<button class="btn primary" data-act="checkType">Valider</button>`;
  if (it.type === 'order') return `${R.opts.track ? '<button class="btn ghost" data-act="jsp">Je ne sais pas</button>' : ''}<button class="btn ghost" data-act="orderReset">Effacer</button><button class="btn primary" data-act="checkOrder" disabled>Valider</button>`;
  if (it.type === 'speak') return `<button class="btn ghost" data-act="skipSpeak">Passer</button>`;
  if (R.opts.track) return `<button class="btn ghost" data-act="jsp">Je ne sais pas</button>`;
  return '';
}

/* --- Étapes --- */
function stageHTML(c) {
  return `<section class="stage-card"><span class="chip gold">${icon('clock', 14)} ${c.mins} min</span><h2>${esc(c.title)}</h2><p>${esc(c.text)}</p></section>`;
}

/* --- Phrase anglaise cliquable (chaque mot ouvre le Codex) --- */
export function clickable(en) {
  return String(en).split(/(\s+)/).map(tok => {
    if (/^\s+$/.test(tok)) return tok;
    const m = tok.match(/^([“"(]*)([A-Za-z’'\-]+)([^A-Za-z’'\-]*)$/);
    if (!m) return esc(tok);
    return `<span class="wt">${esc(m[1])}<button class="w" data-w="${esc(m[2])}">${esc(m[2])}</button>${esc(m[3])}</span>`;
  }).join('');
}

/* --- Dialogues --- */
function dialogueHTML(card) {
  const lines = DIALOGUES[card.id] || [];
  const show = lines.slice(0, R.dl + 1);
  const frMode = ctx.S.settings.fr;
  const html = show.map((ln, k) => {
    if (!Array.isArray(ln)) {
      const ch = (R.cur.choices || {})[k], done = !!ch;
      /* ordre mélangé une seule fois : la bonne réplique n’est pas toujours la première */
      const order = (R.cur.dlgOrder = R.cur.dlgOrder || {})[k] = R.cur.dlgOrder[k] || shuffle(ln.options.map((_, j) => j));
      return `<div class="choice-block"><p class="prompt">${esc(ln.choice)}</p>
        <div class="options">${order.map(j => [ln.options[j], j]).map(([o, j]) => `<button class="opt ${done ? (o[1] ? 'good' : (ch.j === j ? 'bad' : '')) : ''}" data-act="dlgChoice" data-k="${k}" data-j="${j}" ${done ? 'disabled' : ''}>${esc(o[0])}</button>`).join('')}</div>
        ${done ? `<p class="fb ${ln.options[ch.j][1] ? 'ok' : 'ko'}">${esc(ln.options[ch.j][2])}</p>` : ''}</div>`;
    }
    const [who, en, fr, dec] = ln;
    const ch = CHARACTERS[who] || CHARACTERS.hero;
    return `<div class="line ${who === 'shadow' ? 'enemy' : ''} ${k === show.length - 1 ? 'last' : 'past'}">${portrait(ch, 48)}<div class="bubble" style="--who:${ch.color || '#FF6B9A'}">
      <span class="who">${esc(ch.name)}</span>
      <p class="en">${clickable(en)}</p>
      <details class="fr" ${frMode === 'beaucoup' ? 'open' : ''}><summary>Traduction</summary><p>${esc(fr)}</p></details>
      <div class="line-actions"><button class="mini" data-act="sayLine" data-k="${k}">${icon('speaker', 16)} Écouter</button>
      ${dec ? `<button class="mini" data-act="decode" data-id="${dec}">${icon('eye', 16)} Décoder</button>` : ''}</div>
    </div></div>`;
  }).join('');
  return `<section class="dialogue"><p class="hint">Touche un mot anglais pour l’ouvrir dans le Codex.</p>${html}</section>`;
}
function dialogueFoot(card) {
  const lines = DIALOGUES[card.id] || [];
  const ln = lines[R.dl];
  if (ln && !Array.isArray(ln) && !(R.cur.choices && R.cur.choices[R.dl])) return '';
  if (R.dl >= lines.length - 1) return `<button class="btn primary" data-act="next">Continuer</button>`;
  return `<button class="btn primary" data-act="dlgNext">Suite</button>`;
}

/* --- Apprendre un mot --- */
function learnHTML(card) {
  const v = VOCAB_BY_ID[card.id];
  learnWord(ctx.S, 'v:' + v.id);
  if (!R.learned.includes(v.id)) R.learned.push(v.id);
  ctx.save();
  return `<section class="learn"><span class="chip violet">Nouveau mot · ajouté à tes révisions</span>${wordEntryHTML(v, { compact: false, noAdd: true })}</section>`;
}

/* --- Expression du parcours --- */
function exprHTML(card) {
  const x = EXPR_BY_ID[card.id];
  learnWord(ctx.S, 'p:' + x.id);
  ctx.save();
  return `<section class="learn"><span class="chip violet">Nouvelle expression · ajoutée à tes révisions</span>
    <h2 class="big-word">${esc(x.en)}</h2><p>${esc(x.fr)}</p><button class="btn listen" data-act="sayText" data-t="${esc(x.ex)}">${icon('speaker')} Écouter l’exemple</button>
    <p class="example en">${clickable(x.ex)}</p><p class="muted">${esc(x.exFr)}</p></section>`;
}
/* Parcours : enregistre l’écran en cours (ordre, aides ouvertes, nombre d’écoutes) */
function memo() { if (R && R.opts.track && !R.cur.answered) R.opts.track.garder(R.i, R.cur, R.cur.card.item); }

/* --- Réactivation (mot ou verbe irrégulier) --- */
function recallHTML(card) {
  const id = card.id;
  if (id.startsWith('c:')) {
    const c = ctx.S.carnet.find(x => x.id === id.slice(2));
    if (!c) return `<p>Mot retiré du carnet.</p><button class="btn primary" data-act="next">Continuer</button>`;
    return `<section class="recall"><p class="prompt">Mot de ton carnet : que veut-il dire ? Réponds dans ta tête avant de regarder.</p>
      <h2 class="big-word">${esc(c.en)}</h2><button class="mini" data-act="sayText" data-t="${esc(c.en)}">${icon('speaker', 16)} Écouter</button>
      <div id="reveal" hidden><div class="answer-box"><b>${esc(c.fr || 'Pas de traduction notée : ajoute-la dans ton carnet.')}</b></div>
      <p class="prompt">Tu le savais ?</p><div class="grade">
      <button class="btn bad" data-act="grade" data-g="ko">Non</button><button class="btn ghost" data-act="grade" data-g="hard">J’hésitais</button><button class="btn good" data-act="grade" data-g="ok">Oui</button></div></div>
      <button class="btn primary wide" id="revealBtn" data-act="reveal">Voir la réponse</button></section>`;
  }
  if (id.startsWith('p:')) {
    const x = EXPR_BY_ID[id.slice(2)];
    if (!x) return `<p>Expression introuvable.</p><button class="btn primary" data-act="next">Continuer</button>`;
    return `<section class="recall"><p class="prompt">Comment dis-tu ça en anglais ? Réponds dans ta tête avant de regarder.</p>
      <h2 class="big-word">${esc(x.fr)}</h2>
      <div id="reveal" hidden><div class="answer-box"><b class="en">${esc(x.en)}</b><p class="en">${esc(x.ex)}</p><button class="mini" data-act="sayText" data-t="${esc(x.ex)}">${icon('speaker', 16)} Écouter</button></div>
      <p class="prompt">Tu le savais ?</p><div class="grade">
      <button class="btn bad" data-act="grade" data-g="ko">Non</button><button class="btn ghost" data-act="grade" data-g="hard">J’hésitais</button><button class="btn good" data-act="grade" data-g="ok">Oui</button></div></div>
      <button class="btn primary wide" id="revealBtn" data-act="reveal">Voir la réponse</button></section>`;
  }
  if (id.startsWith('v:')) {
    const v = VOCAB_BY_ID[id.slice(2)];
    if (!v) return `<p>Mot introuvable.</p><button class="btn primary" data-act="next">Continuer</button>`;
    return `<section class="recall"><p class="prompt">Que veut dire ce mot ? Réponds dans ta tête avant de regarder.</p>
      <h2 class="big-word">${esc(v.en)}</h2><button class="mini" data-act="sayText" data-t="${esc(v.en)}">${icon('speaker', 16)} Écouter</button>
      <p class="example en">${clickable(v.ex)}</p>
      <div id="reveal" hidden><div class="answer-box"><b>${v.senses.map(s => esc(s[0]) + (s[1] ? ` <small>(${esc(s[1])})</small>` : '')).join(' · ')}</b><p>${esc(v.exFr)}</p></div>
      <p class="prompt">Tu le savais ?</p><div class="grade">
      <button class="btn bad" data-act="grade" data-g="ko">Non</button><button class="btn ghost" data-act="grade" data-g="hard">J’hésitais</button><button class="btn good" data-act="grade" data-g="ok">Oui</button></div></div>
      <button class="btn primary wide" id="revealBtn" data-act="reveal">Voir la réponse</button></section>`;
  }
  const r = IRR_BY_ID[id.slice(2)];
  if (!r) return `<p>Verbe introuvable.</p><button class="btn primary" data-act="next">Continuer</button>`;
  return `<section class="recall"><p class="prompt">Verbe irrégulier : donne le prétérit et le participe passé dans ta tête.</p>
    <h2 class="big-word">${esc(r.inf)}</h2><p class="muted">${esc(r.fr)}</p>
    <div id="reveal" hidden><div class="answer-box"><b>${esc(r.inf)} → ${esc(r.past)} → ${esc(r.pp)}</b><p class="en">${esc(r.ex)}</p><p>${esc(r.exFr)}</p></div>
    <p class="prompt">Tu le savais ?</p><div class="grade">
    <button class="btn bad" data-act="grade" data-g="ko">Non</button><button class="btn ghost" data-act="grade" data-g="hard">J’hésitais</button><button class="btn good" data-act="grade" data-g="ok">Oui</button></div></div>
    <button class="btn primary wide" id="revealBtn" data-act="reveal">Voir la réponse</button></section>`;
}

/* --- Exercices --- */
function itemHTML(it) {
  const listening = it.type === 'listen';
  const textMode = listening && !ttsAvailable();
  R.cur.textMode = textMode;
  let h = `<section class="item">`;
  if (it.part) h += `<span class="chip blue">${esc(PARTS[it.part].name)}</span>`;
  if (it.tense && TENSE_BY_ID[it.tense] && !R.opts.noHelp) h += ` <button class="chip violet as-btn" data-act="tense" data-id="${it.tense}">${esc(TENSE_BY_ID[it.tense].name)}</button>`;
  h += `<p class="prompt">${esc(it.prompt)}</p>`;
  if (it.img) h += `<figure class="toeic-photo"><img decoding="async" src="${esc(it.img)}" alt="${esc(it.alt || 'Photo')}"></figure>`;
  if (listening) {
    if (textMode) h += `<div class="notice">L’audio n’est pas disponible sur cet appareil : l’exercice passe en mode texte. Il compte alors comme de la lecture, pas de l’écoute.</div><pre class="passage">${esc(it.transcript)}</pre>`;
    else h += `<button class="btn listen" data-act="play">${icon('speaker')} ${R.opts.track ? 'Réécouter' : 'Écouter'}</button>${R.opts.track ? aidesEcoute(it) : ''}`;
    if (it.question) h += `<p class="question">${esc(it.question)}</p>`;
  }
  if (it.type === 'decode') {
    const d = DECODE_BY_ID[it.decode];
    h += `<p class="sentence en">${clickable(d.en)}</p>`;
  }
  if (it.passage) h += `<pre class="passage">${esc(it.passage)}</pre>`;
  if (it.text) h += `<p class="sentence en">${clickable(it.text).replace(/___/g, '<span class="gap">_____</span>')}</p>`;
  if (['qcm', 'listen', 'decode'].includes(it.type)) {
    R.cur.order = memeOrdre(it.options.length) || shuffle(it.options.map((_, k) => k));
    const letters = 'ABCD';
    h += `<div class="options">${R.cur.order.map((k, pos) => `<button class="opt" data-act="pick" data-k="${k}">${it.audioOptions && !textMode ? `<b>${letters[pos]}</b>` : esc(it.options[k])}</button>`).join('')}</div>`;
  }
  if (it.type === 'type') h += `<label class="field"><span>Ta réponse</span><input id="typeIn" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"></label>`;
  if (it.type === 'order') {
    const o = memeOrdre(it.words.length);
    R.cur.words = o ? o.map(k => ({ w: it.words[k], k })) : shuffle(it.words.map((w, k) => ({ w, k })));
    R.cur.built = [];
    h += `<p class="muted">${esc(it.fr || '')}</p><div class="built" id="built" aria-live="polite"></div><div class="chips" id="chips">${R.cur.words.map(o => `<button class="wchip" data-act="orderAdd" data-k="${o.k}">${esc(o.w)}</button>`).join('')}</div>`;
  }
  if (it.type === 'speak') h += speakHTML(it);
  h += `<div id="fb"></div></section>`;
  return h;
}

/* Ordre gardé par le parcours, s’il correspond encore à l’exercice */
function memeOrdre(n) {
  const o = R.cur.ordre;
  return Array.isArray(o) && o.length === n && new Set(o).size === n && o.every(k => k >= 0 && k < n) ? o : null;
}
/* Aides à l’écoute : un mot, puis le texte. Lire avant de répondre compte comme de la lecture. */
function aidesEcoute(it) {
  const c = R.cur;
  return `<div id="aides" class="pc-aides">${it.mot ? (c.mot ? `<p class="hint"><b class="en">${esc(it.mot[0])}</b> · ${esc(it.mot[1])}</p>` : `<button class="mini" data-act="aideMot">Aide sur un mot</button>`) : ''}
    ${c.texte ? `<p class="hint">${c.muet ? 'Le son n’est pas sorti. ' : ''}Texte affiché : cette réponse compte comme de la lecture.</p><pre class="passage">${esc(it.transcript)}</pre>` : `<button class="mini" data-act="aideTexte">Voir le texte</button>`}</div>`;
}
function majAides(it) { const a = document.getElementById('aides'); if (a) a.outerHTML = aidesEcoute(it); memo(); }
/* Aides à la parole : consigne et début de phrase selon le niveau, puis indice et modèle à la demande */
function aidesParole(it) {
  const c = R.cur, n = R.opts.track ? R.opts.track.aide(it) : 1, simple = (NOTIONS[it.notion] || {}).simple;
  let h = '';
  if (n >= 2 && simple) h += `<p class="hint">Exemple plus simple : <b class="en">${esc(simple[0])}</b> ${esc(simple[1])}</p>`;
  if (n >= 1) h += `<p class="hint">Pour commencer : <b class="en">${esc(it.start)}</b></p>`;
  else if (!it.immediat) h += `<p class="hint">Va plus loin : ajoute un détail avec « and », « but » ou « because ».</p>`;
  if (c.indice) h += `<p class="hint">Indice : ${esc(it.indice)}</p>`;
  if (c.modele) h += `<p class="hint">Modèle : <b class="en">${esc(it.model)}</b></p><button class="mini" data-act="sayText" data-t="${esc(it.model)}">${icon('speaker', 16)} Écouter le modèle</button>`;
  else h += `<button class="mini" data-act="${c.indice ? 'aideModele' : 'aideIndice'}">${c.indice ? 'Voir une phrase modèle' : 'Un indice'}</button>`;
  return `<div id="aides" class="pc-aides">${h}</div>`;
}
/* Première lecture sans texte. Si le son ne sort pas, le texte prend le relais. */
function ecouter(it) {
  const cur = R.cur;
  cur.ecoutes++;
  memo();
  return Promise.resolve(playItem(it)).then(ok => {
    if (ok === false && R && R.cur === cur && !cur.answered && !cur.texte) { cur.texte = cur.muet = true; majAides(it); }
    return ok;
  });
}

function speakHTML(it) {
  const stt = sttAvailable();
  R.cur.stt = stt;
  let h = '';
  if (it.mode === 'repeat') {
    h += `<p class="sentence en">${clickable(it.target)}</p><p class="muted">${esc(it.fr)}</p>
      <button class="btn listen" data-act="sayText" data-t="${esc(it.target)}">${icon('speaker')} Écouter le modèle</button>`;
  } else if (it.must) {
    const qui = CHARACTERS[it.qui];
    if (it.question) h += `${qui ? `<div class="pc-qui">${portrait(qui, 44)}<b>${esc(qui.name)}</b></div>` : ''}<p class="sentence en">${clickable(it.question)}</p><button class="btn listen" data-act="sayText" data-t="${esc(it.question)}">${icon('speaker')} Écouter la question</button>`;
    h += `<p>${esc(it.fr)}</p>${aidesParole(it)}`;
  } else {
    if (it.question) h += `<p class="sentence en">${clickable(it.question)}</p><button class="btn listen" data-act="sayText" data-t="${esc(it.question)}">${icon('speaker')} Écouter la question</button>`;
    h += `<p class="muted">${esc(it.fr)}</p>`;
    if (it.checks && it.checks.length) h += `<p class="hint">Ta réponse devrait contenir : ${it.checks.map(c => esc(c[1])).join(' · ')}</p>`;
  }
  if (stt) h += `<div class="mic-zone"><button class="mic" data-act="mic" aria-label="Parler">${icon('mic', 34)}</button><span role="status" id="micState">Appuie pour parler en anglais</span><progress id="recordLevel" aria-label="Niveau du micro" max="1" value="0" hidden></progress><button class="btn ghost" id="micKeep" data-act="micKeep" hidden>Valider ces mots</button></div>
    <details class="alt"><summary>Écrire ou dicter au clavier</summary><p class="hint">Tu peux utiliser le micro du clavier anglais. Cette réponse compte à l’écrit.</p><label class="field"><span>Ta réponse écrite</span><input lang="en-US" id="speakIn" autocomplete="off" autocapitalize="sentences"></label><button class="btn ghost" data-act="speakText">Valider l’écrit</button></details>`;
  else h += `<div class="notice">Micro indisponible sur ce navigateur : mode texte. Ta prononciation n’est pas évaluée, seulement ta phrase.</div>
    <p class="hint">Tu peux utiliser le micro du clavier anglais. Cette réponse compte à l’écrit.</p><label class="field"><span>Ta réponse écrite</span><input lang="en-US" id="speakIn" autocomplete="off" autocapitalize="sentences"></label><button class="btn primary" data-act="speakText">Valider</button>`;
  return h;
}

/* ---------- Événements ---------- */
function bindCard(card) {
  const el = layer();
  el.onclick = e => {
    const b = e.target.closest('[data-act], .w');
    if (!b || !el.contains(b)) return;
    if (b.classList.contains('w')) return openWordSheet(b.dataset.w);
    handle(b.dataset.act, b, card);
  };
  const inp = el.querySelector('#typeIn');
  /* clavier : Entrée valide (sans activer aussi le bouton qui reçoit le focus) ; Entrée suivante : passe à la suite */
  if (inp) { inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !R.cur.answered) { e.preventDefault(); R.cur.kb = true; handle('checkType', null, card); } }); setTimeout(() => inp.focus(), 50); }
  const sIn = el.querySelector('#speakIn');
  if (sIn) sIn.addEventListener('focus', () => { if (R?.cur.listening) stopListening(); });
  if (sIn) sIn.addEventListener('keydown', e => { if (e.key === 'Enter' && !R.cur.answered) { e.preventDefault(); R.cur.kb = true; handle('speakText', null, card); } });
  if (card.kind === 'item' && card.item.type === 'listen' && !R.cur.textMode) {
    const cur = R.cur;
    /* lecture automatique, seulement si la question est toujours affichée et sans réponse */
    setTimeout(() => { if (R && R.cur === cur && !cur.answered) R.opts.track ? ecouter(card.item) : playItem(card.item); }, 350);
  }
  if (card.kind === 'dialogue') {
    document.getElementById('runFoot').innerHTML = dialogueFoot(card);
    /* la première réplique est lue elle aussi (les suivantes le sont à chaque « Suite ») */
    const first = (DIALOGUES[card.id] || [])[0], cur = R.cur;
    if (Array.isArray(first) && R.opts.autoplay !== false) setTimeout(() => { if (R && R.cur === cur && R.dl === 0) speakLines([[first[0], first[1]]], ctx.S.settings.rate); }, 350);
  }
}

/* Boutons qui font avancer : un double appui (fréquent au doigt) ne doit pas sauter la carte suivante */
const ADVANCE = ['next', 'continue', 'dlgNext', 'endNow'];
function handle(act, b, card) {
  const it = card.item;
  if (ADVANCE.includes(act)) {
    /* (les tests automatisés, qui cliquent très vite, peuvent régler ce délai via window.__LQ_GUARD_MS) */
    if (Date.now() - (R.cur.at || 0) < (window.__LQ_GUARD_MS ?? 350)) return;
    R.cur.at = Date.now();
  }
  switch (act) {
    case 'quit':
      /* boss déjà abattu : quitter garde la victoire */
      if (R.bossDown) return finish('done');
      if (R.opts.onQuit) { const suite = R.opts.onQuit; compterTemps(); ctx.save(); closeRun(); suite(); return ctx.refresh(); }
      if (R.results.length && !confirm('Quitter ? Les réponses données sont gardées, mais la quête ne sera pas validée.')) return;
      ctx.save(); closeRun(); ctx.refresh(); return;
    case 'codex': return openCodexSheet();
    case 'tense': return openTenseSheet(b.dataset.id);
    case 'decode': return openDecodeSheet(b.dataset.id);
    case 'next': R.i++; return render();
    case 'play': return watchSound(R.opts.track ? ecouter(it) : playItem(it), SOUND_HELP);
    case 'jsp': if (R.cur.answered) return; return it.options ? pick(it, -1) : resolveItem(it, false, '(je ne sais pas)', it.answer);
    case 'aideMot': R.cur.mot = true; return majAides(it);
    case 'aideTexte': R.cur.texte = true; return majAides(it);
    case 'aideIndice': case 'aideModele': R.cur[act === 'aideIndice' ? 'indice' : 'modele'] = true; b.closest('#aides').outerHTML = aidesParole(it); return memo();
    case 'heardYes': if (R.cur.answered || !R.cur.heard) return; R.cur.sur = true; return evaluateSpeech(it, R.cur.heard, false);
    case 'heardNo': R.cur.heard = ''; document.getElementById('fb').innerHTML = ''; document.getElementById('micState').textContent = 'Touche le micro et redis ta phrase. Rien n’a été compté.'; return;
    case 'sayText': return watchSound(speak(b.dataset.t, { rate: ctx.S.settings.rate }), SOUND_HELP);
    case 'sayLine': { const ln = DIALOGUES[card.id][+b.dataset.k]; return watchSound(speakLines([[ln[0], ln[1]]], ctx.S.settings.rate), SOUND_HELP); }
    case 'dlgNext': R.dl++; return rerenderDialogue(card);
    case 'dlgChoice': {
      const k = +b.dataset.k, j = +b.dataset.j, ln = DIALOGUES[card.id][k];
      R.cur.choices = R.cur.choices || {};
      if (R.cur.choices[k]) return;
      R.cur.choices[k] = { j };
      const ok = ln.options[j][1];
      answer({ id: 'dlg-' + card.id + '-' + k, skill: 'reflexes', prompt: ln.choice, tags: [] }, ok, ln.options[j][0], ln.options.filter(o => o[1]).map(o => o[0]).join(' / '));
      return rerenderDialogue(card);
    }
    case 'reveal': document.getElementById('reveal').hidden = false; b.remove(); return;
    case 'grade': return gradeRecall(card, b.dataset.g);
    case 'pick': return pick(it, +b.dataset.k);
    case 'checkType': {
      if (R.cur.answered) return;
      const v = document.getElementById('typeIn').value;
      if (!v.trim()) return toast('Écris ta réponse d’abord.');
      const ok = checkTyped(v, it.answer);
      document.getElementById('typeIn').disabled = true;
      return resolveItem(it, ok, v, it.answer[0]);
    }
    case 'orderAdd': {
      if (R.cur.answered || b.disabled) return;
      const k = +b.dataset.k;
      R.cur.built.push(k);
      b.disabled = true;
      document.getElementById('built').innerHTML = R.cur.built.map(x => `<span class="wchip on">${esc(it.words[x])}</span>`).join(' ');
      layer().querySelector('[data-act="checkOrder"]').disabled = R.cur.built.length !== it.words.length;
      return;
    }
    case 'orderReset':
      if (R.cur.answered) return;
      R.cur.built = [];
      document.getElementById('built').innerHTML = '';
      layer().querySelectorAll('#chips .wchip').forEach(x => { x.disabled = false; });
      layer().querySelector('[data-act="checkOrder"]').disabled = true;
      return;
    case 'checkOrder': {
      if (R.cur.answered) return;
      const given = R.cur.built.map(x => it.words[x]).join(' ');
      return resolveItem(it, normalize(given) === normalize(it.answer), given, it.answer);
    }
    case 'mic': return doMic(it, b);
    case 'micKeep': if (R.cur.answered || !R.cur.heard) return; return evaluateSpeech(it, R.cur.heard, false);
    case 'speakText': {
      if (R.cur.answered) return;
      const v = (document.getElementById('speakIn') || {}).value || '';
      if (!v.trim()) return toast('Écris ta réponse d’abord.');
      return evaluateSpeech(it, v, true);
    }
    case 'skipSpeak':
      if (R.cur.answered) return;
      return resolveItem(it, false, '(passé)', it.target || it.model, { skipped: true });
    case 'continue': R.i++; return render();
    case 'endNow': return finish('quit');
  }
}

function rerenderDialogue(card) {
  document.getElementById('runBody').innerHTML = dialogueHTML(card);
  document.getElementById('runFoot').innerHTML = dialogueFoot(card);
  const lines = DIALOGUES[card.id];
  const ln = lines[R.dl];
  if (Array.isArray(ln) && R.opts.autoplay !== false) speakLines([[ln[0], ln[1]]], ctx.S.settings.rate);
  const last = layer().querySelector('.dialogue > :last-child');
  if (last) last.scrollIntoView({ behavior: 'smooth', block: 'end' });
}

function playItem(it) {
  if (!it.audioOptions) return speakLines(it.audio, ctx.S.settings.rate);
  /* Partie 2 : les réponses sont lues dans l’ordre affiché (A, B, C) */
  const opts = R.cur.order.map((k, pos) => ['opt', 'ABCD'[pos] + '. ' + it.options[k]]);
  return speakLines([...it.audio, ...opts], ctx.S.settings.rate);
}

function gradeRecall(card, g) {
  if (R.cur.answered) return;
  R.cur.answered = true;
  const S = ctx.S;
  srsReview(S, card.id, g);
  R.reviewed.push({ id: card.id, g });
  const label = card.id.startsWith('p:') ? (EXPR_BY_ID[card.id.slice(2)] || {}).en : card.id.startsWith('v:') ? (VOCAB_BY_ID[card.id.slice(2)] || {}).en : card.id.startsWith('c:') ? (S.carnet.find(c => c.id === card.id.slice(2)) || {}).en : (IRR_BY_ID[card.id.slice(2)] || {}).inf;
  answer({ id: card.id, skill: 'grammar', prompt: 'Révision : ' + (label || 'élément retiré'), tags: ['revision'] }, g === 'ok', g === 'ok' ? 'su' : g === 'hard' ? 'hésitation' : 'pas su', 'à retenir');
  next();
}

function pick(it, k) {
  if (R.cur.answered) return;
  const ok = k === it.answer;
  layer().querySelectorAll('.opt').forEach(o => {
    const kk = +o.dataset.k;
    o.disabled = true;
    if (kk === it.answer) o.classList.add('good');
    else if (kk === k) o.classList.add('bad');
    if (it.audioOptions && !R.cur.textMode) o.innerHTML = `<b>${o.textContent}</b> ${esc(it.options[kk])}`;
  });
  resolveItem(it, ok, k < 0 ? '(je ne sais pas)' : it.options[k], it.options[it.answer], k < 0 ? {} : { chosen: k });
}

/* Enregistre une réponse et met à jour les compteurs du jeu */
/* Retour visuel : éclair, texte qui s’envole (+XP, combo, dégâts) */
function fx(kind, text, where) {
  const el = layer();
  if (!el || el.hidden) return;
  const f = document.createElement('div');
  f.className = 'fx-flash ' + kind;
  el.appendChild(f);
  setTimeout(() => f.remove(), 650);
  if (text) {
    const t = document.createElement('div');
    t.className = 'fx-float ' + kind + (where ? ' at-' + where : '');
    t.textContent = text;
    el.appendChild(t);
    setTimeout(() => t.remove(), 1300);
  }
}
function answer(meta, ok, given, expected) {
  const S = ctx.S;
  const skill = meta.textMode && meta.skill === 'listening' ? 'reading' : meta.skill;
  let gain = 0;
  if (R.opts.mode !== 'placement' && !meta.skipped) {
    gain = recordAnswer(S, { skill, ok, tags: meta.tags, itemId: meta.id, prompt: meta.prompt, given, expected, tense: meta.tense, notions: notionKeys({ ...meta, skill }) });
    /* révision espacée des exercices : un exercice raté revient demain, puis de plus en plus tard */
    if (meta.id && ITEMS[meta.id] && (!ok || S.srs['q:' + meta.id])) srsReview(S, 'q:' + meta.id, ok ? 'ok' : 'ko');
  }
  if (meta.part && R.opts.mode !== 'placement' && !meta.textMode) recordToeic(S, meta.part, ok);
  R.results.push({ id: meta.id, ok, given, expected, skill, written: !!meta.written, tags: meta.tags || [], prompt: meta.prompt, explain: meta.explain, part: meta.part, tense: meta.tense, skipped: meta.skipped });
  if (R.opts.track) {
    const it = ITEMS[meta.id], c = R.cur;
    const mode = meta.written ? 'ecrit' : !it || it.type === 'order' ? 'repete' : it.type === 'speak' ? (it.must && !it.immediat ? 'parle' : 'repete') : skill === 'listening' ? 'ecoute' : 'lecture';
    R.suivi = R.opts.track.repondre(R.i, it, meta.id, { ok, mode: it && it.immediat ? 'repete' : mode, aide: !!(c.mot || c.indice || c.modele), ecoutes: c.ecoutes, passe: meta.skipped });
    if (R.suivi.suite) R.cards.splice(R.i + 1, 0, R.suivi.suite);
  }
  if (ok) { R.combo++; sfx(R.combo >= 3 ? 'combo' : 'ok'); } else { R.combo = 0; sfx('ko'); }
  const body = document.getElementById('runBody');
  if (body) { body.classList.remove('card-in', 'jolt'); void body.offsetWidth; if (!ok) body.classList.add('jolt'); }
  if (R.opts.boss) {
    const dmg = Math.round(100 / R.cards.length);
    fx(ok ? 'boss-hit' : 'player-hit', ok ? '−' + dmg + ' %' : '−1 vie', 'boss');
  } else fx(ok ? 'ok' : 'ko', ok ? (gain ? '+' + gain + ' XP' : 'Bien joué') + (R.combo >= 3 ? ' · combo ×' + R.combo : '') : null);
  if (R.opts.boss && !ok && !R.bossDown) {
    R.hearts--;
    const bb = layer().querySelector('.hearts');
    if (bb) bb.outerHTML = heartsHTML('shake');
  }
  if (R.opts.boss && ok) {
    const bar0 = layer().querySelector('.boss-bar .bar span');
    if (bar0) bar0.style.width = bossHp() + '%';
    /* Tour des examens : le boss tombe dès que le seuil est atteint, le test continue pour l’analyse */
    if (R.opts.boss.needed && !R.bossDown && R.results.filter(r => r.ok).length >= R.opts.boss.needed) {
      R.bossDown = true;
      const bb = layer().querySelector('.boss-bar');
      if (bb) { bb.classList.add('down'); const nm = bb.querySelector('b'); if (nm) nm.textContent = R.opts.boss.name + ' · vaincu'; }
      setTimeout(() => fx('boss-down', 'VAINCU !', 'boss'), 350);
      toast('Boss vaincu ! Termine le test pour ton analyse complète, ou quitte : la victoire est acquise.');
    }
    const bossBox = layer().querySelector('.boss-bar');
    if (bossBox) { bossBox.classList.remove('hit'); void bossBox.offsetWidth; bossBox.classList.add('hit'); }
  }
  ctx.save();
}

function resolveItem(it, ok, given, expected, extra = {}) {
  if (R.cur.answered) return;
  R.cur.answered = true;
  if (it.type === 'speak') {
    if (R.cur.listening) stopListening();
    layer().querySelectorAll('[data-act="mic"], [data-act="micKeep"], [data-act="speakText"], #speakIn').forEach(b => { b.disabled = true; });
    const msg = document.getElementById('micState');
    if (msg) msg.textContent = '';
    const keep = document.getElementById('micKeep');
    if (keep) keep.hidden = true;
  }
  const sansTexte = !!R.cur.texte || R.cur.textMode;
  /* une réponse libre du parcours n’est pas recopiée dans la sauvegarde */
  if (it.type === 'speak' && it.notion && !extra.skipped) given = '(réponse libre)';
  answer({ id: it.id, skill: extra.written ? 'grammar' : it.skill, tags: it.tags, prompt: it.prompt + (it.text ? ' ' + it.text : '') + (it.question ? ' ' + it.question : ''), part: it.part, tense: it.tense, explain: it.explain, textMode: sansTexte, skipped: extra.skipped, written: extra.written }, ok, given, expected);
  let fb = `<div class="feedback ${ok ? 'ok' : 'ko'}" role="status"><h3>${ok ? icon('check') + ' Bonne réponse' : icon('x') + (extra.skipped ? ' Passé' : ' Pas tout à fait')}</h3>`;
  if (!ok && expected && it.type !== 'speak') fb += `<p>Réponse attendue : <b class="en">${esc(expected)}</b></p>`;
  if (it.explain) fb += `<p>${esc(it.explain)}</p>`;
  if (!ok && it.why && extra.chosen !== undefined && it.why[extra.chosen]) fb += `<p class="why">Pourquoi ta réponse ne marche pas : ${esc(it.why[extra.chosen])}</p>`;
  if (R.opts.track && it.suite) fb += sansTexte ? '' : `<p class="hint">Le texte viendra après la question suivante, sur le même message.</p>`;
  else if (it.type === 'listen' && !R.cur.textMode) fb += `<details><summary>Transcription</summary><pre class="passage">${esc(it.transcript)}</pre></details>`;
  if (it.type === 'decode' || it.decode) fb += `<button class="mini" data-act="decode" data-id="${it.decode}">${icon('eye', 16)} Voir la phrase décodée</button>`;
  if (it.tense && !ok && !R.opts.noHelp) fb += ` <button class="mini" data-act="tense" data-id="${it.tense}">Revoir la fiche ${esc(TENSE_BY_ID[it.tense] ? TENSE_BY_ID[it.tense].name : '')}</button>`;
  if (extra.html) fb += extra.html;
  if (R.suivi && R.suivi.suite) fb += `<p class="hint">On réessaie juste après, avec une autre question.</p>`;
  if (R.suivi && R.suivi.aide) fb += `<p class="hint">${R.suivi.aide === 'plus' ? 'La prochaine fois, un exemple plus simple t’attend.' : 'Deux réussites sans indice, deux jours différents : l’aide diminue.'}</p>`;
  R.suivi = null;
  fb += `</div>`;
  document.getElementById('fb').innerHTML = fb;
  const isLast = R.i >= R.cards.length - 1;
  const bossDead = R.opts.boss && R.hearts <= 0;
  document.getElementById('runFoot').innerHTML = bossDead ? `<button class="btn primary" data-act="endNow">Voir le bilan</button>` : `<button class="btn primary" data-act="continue">${isLast ? 'Terminer' : 'Continuer'}</button>`;
  /* réponse validée au clavier : le champ est désactivé, Entrée doit pouvoir passer à la suite */
  if (R.cur.kb) document.querySelector('#runFoot .btn').focus({ preventScroll: true });
  document.getElementById('fb').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function next() { R.i++; render(); }

/* ---------- Oral ---------- */
async function doMic(it, btn) {
  const cur = R.cur;
  if (cur.answered) return;
  if (cur.listening) { finishListening(); return; }
  const gone = () => !R || R.cur !== cur || R.ended || cur.answered;
  cur.listening = true;
  cur.byServer = micByServer();
  const st = document.getElementById('micState');
  const input = document.getElementById('speakIn');
  const meter = document.getElementById('recordLevel');
  const model = layer().querySelector('[data-act="sayText"]');
  if (model) model.disabled = true;
  const alt = layer().querySelector('details.alt');
  if (alt) alt.open = false;
  const display = (phase, value) => {
    if (gone()) return;
    if (phase === 'level') { meter.hidden = false; meter.value = value; return; }
    const colors = ['listening', 'voice', 'words', 'record', 'pause', 'silence'];
    btn.classList.toggle('rec', colors.includes(phase));
    const busy = ['opening', 'transcription'].includes(phase);
    btn.disabled = busy;
    btn.setAttribute('aria-label', busy ? 'Micro en attente' : 'Terminer ma réponse');
    const messages = {
      opening: 'Ouverture du micro…',
      ready: 'Service démarré. Dis ta phrase en anglais.',
      listening: 'Micro ouvert. Parle en anglais.',
      voice: 'Voix détectée…',
      record: 'J’écoute… prends ton temps, puis appuie de nouveau quand tu as fini.',
      silence: 'Je n’entends plus rien. Continue, ou appuie pour terminer.',
      pause: value + ' … Continue, ou appuie pour terminer.',
      transcription: 'Transcription en cours…'
    };
    st.textContent = phase === 'words' ? value : messages[phase];
  };
  const keep = document.getElementById('micKeep');
  keep.hidden = true;
  cur.heard = '';
  display('opening');
  try {
    const text = await listen({ lang: 'en-US', onPhase: display,
      /* phrase à répéter entièrement retrouvée : inutile d’attendre la suite */
      enough: heard => it.mode === 'repeat' && wordMatch(heard, it.target).ratio === 1 });
    if (gone()) return;
    st.textContent = '';
    evaluateSpeech(it, text, false);
  } catch (e) {
    if (gone()) return;
    st.textContent = sttMessage(e) || 'La reconnaissance vocale a échoué. Réessaie ou utilise la dictée.';
    /* mots entendus mais jamais confirmés par le moteur : au joueur de décider */
    if (e.heard) { cur.heard = e.heard; st.textContent = '« ' + e.heard + ' » · ' + st.textContent; keep.hidden = false; keep.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
    if (alt && e.message !== 'aborted') alt.open = true;
  } finally {
    cur.listening = false;
    btn.classList.remove('rec');
    btn.disabled = cur.answered;
    btn.setAttribute('aria-label', 'Parler');
    if (model) model.disabled = false;
    meter.hidden = true;
    if (input && cur.answered) input.disabled = true;
  }
}

function evaluateSpeech(it, text, written) {
  const how = written ? 'Ta réponse écrite' : 'Ce que la reconnaissance vocale a compris';
  let ok, html = `<p>${how} : <b class="en">« ${esc(text)} »</b></p>`;
  if (it.mode === 'repeat') {
    const m = wordMatch(text, it.target);
    ok = m.ratio >= 0.8;
    if (!ok && !written && it.notion && !R.cur.sur) return confirmer(text);
    html += `<p>Mots retrouvés : ${Math.round(m.ratio * 100)} %${m.missing.length ? ' · manquants : <b class="en">' + esc(m.missing.join(', ')) + '</b>' : ''}</p>`;
    html += written ? `<p class="hint">Mode écrit : la prononciation n’est pas évaluée.</p>` : `<p class="hint">C’est la reconnaissance vocale ${R.cur.byServer ? 'd’ElevenLabs' : 'du navigateur'} : elle vérifie les mots compris, elle n’analyse pas ton accent.</p>`;
  } else if (it.must) {
    const v = evalLibre(it, text);
    ok = v.ok;
    if (!ok && !written && !R.cur.sur) return confirmer(text);
    if (!ok) html += `<p>Un point à corriger : ${esc(v.tip)}</p>`;
    else if (v.court && !it.immediat) html += `<p>C’est juste. Pour t’entraîner, essaie aussi en phrase complète.</p>`;
    html += `<p>${ok ? 'Autre façon de le dire' : 'Exemple'} : <b class="en">${esc(it.model)}</b> <button class="mini" data-act="sayText" data-t="${esc(it.model)}">${icon('speaker', 14)}</button></p>`;
  } else {
    const plain = text.toLowerCase().replace(/[‘’]/g, "'");
    const res = (it.checks || []).map(([re, label]) => [new RegExp(re, 'i').test(plain) || new RegExp(re, 'i').test(normalize(text)), label]);
    ok = text.trim().split(/\s+/).length >= 3 && res.every(r => r[0]);
    html += `<ul class="checks">${res.map(([v, l]) => `<li class="${v ? 'ok' : 'ko'}">${icon(v ? 'check' : 'x', 16)} ${esc(l)}</li>`).join('')}${text.trim().split(/\s+/).length < 3 ? `<li class="ko">${icon('x', 16)} Une phrase d’au moins 3 mots</li>` : ''}</ul>`;
    html += `<p>Exemple de réponse naturelle : <b class="en">${esc(it.model)}</b> <button class="mini" data-act="sayText" data-t="${esc(it.model)}">${icon('speaker', 14)}</button></p>`;
    html += `<p class="hint">La vérification automatique se limite aux éléments ci-dessus : elle ne juge ni l’accent ni toutes les fautes possibles. Compare avec l’exemple.</p>`;
  }
  resolveItem(it, ok, text, it.target || it.model, { html, written });
}

/* La machine a peut-être mal entendu : le joueur confirme avant que la réponse compte. */
function confirmer(text) {
  R.cur.heard = text;
  document.getElementById('fb').innerHTML = `<div class="feedback" role="status"><h3>As-tu bien dit ça ?</h3><p class="en">« ${esc(text)} »</p>
    <div class="grade pc-sur"><button class="btn ghost" data-act="heardNo">Non, réessayer</button><button class="btn primary" data-act="heardYes">Oui, corriger</button></div></div>`;
  document.getElementById('fb').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
/* Parcours interrompu : le temps et l’XP de ce passage restent dans la journée */
function compterTemps() {
  const S = ctx.S, d = today(), day = S.days[d] || (S.days[d] = { mins: 0, xp: 0, done: false });
  day.mins += Math.round((Date.now() - R.t0) / 60000);
  day.xp += S.xp - R.xp0;
}

/* ---------- Fin et bilan ---------- */
function finish(reason) {
  if (!R || R.ended) return;
  R.ended = true;
  if (R.timer) clearInterval(R.timer);
  stopSpeaking(); stopListening();
  const S = ctx.S;
  /* temps écoulé : les questions restantes comptent comme non répondues */
  if (reason === 'time') for (let k = R.i + (R.cur && R.cur.answered ? 1 : 0); k < R.cards.length; k++) {
    const c = R.cards[k];
    if (c.kind === 'item') R.results.push({ id: c.item.id, ok: false, given: '(temps écoulé)', expected: c.item.options ? c.item.options[c.item.answer] : '', skill: c.item.skill, tags: c.item.tags || [], prompt: c.item.prompt, explain: c.item.explain, part: c.item.part, unanswered: true });
  }
  const graded = R.opts.boss || R.opts.mode === 'quest' ? R.results : R.results.filter(r => !r.skipped);
  const okN = graded.filter(r => r.ok).length;
  const mins = Math.max(1, Math.round((Date.now() - R.t0) / 60000));
  const d = today();
  const day = S.days[d] || (S.days[d] = { mins: 0, xp: 0, done: false });
  day.mins += mins;
  const summary = { reason, okN, total: graded.length, pct: graded.length ? okN / graded.length : 0, results: R.results, mins, seconds: Math.round((Date.now() - R.t0) / 1000), learned: R.learned, reviewed: R.reviewed, heartsLeft: R.hearts, bossDown: !!R.bossDown, planned: R.cards.length };
  const info = (R.opts.onDone && R.opts.onDone(summary)) || {};
  day.xp += S.xp - R.xp0;
  ctx.afterRun();
  ctx.save();
  const lvl = levelInfo(S.xp);
  if (lvl.level > R.lvl0 || info.win) sfx('win');
  layer().innerHTML = bilanHTML(summary, info, lvl);
  layer().onclick = e => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const a = b.dataset.act;
    if (a === 'close') { closeRun(); ctx.refresh(); }
    if (a === 'go') { const r = b.dataset.r; closeRun(); ctx.go(r); }
    if (a === 'retry' && info.retry) { closeRun(); info.retry(); }
    if (a === 'reinforce' && info.reinforce) { closeRun(); info.reinforce(); }
    if (a === 'tense') openTenseSheet(b.dataset.id);
    if (a === 'sayText') speak(b.dataset.t, { rate: S.settings.rate });
  };
}

function bilanHTML(s, info, lvl) {
  const gained = ctx.S.xp - R.xp0;
  const errors = s.results.filter(r => !r.ok && !r.skipped);
  const skipped = s.results.filter(r => r.skipped).length;
  const bySkill = {};
  for (const r of s.results) {
    if (r.skipped) continue;
    const label = r.written ? 'Expression écrite' : r.skill;
    const row = bySkill[label] || (bySkill[label] = [0, 0]);
    row[1]++;
    if (r.ok) row[0]++;
  }
  const words = [...s.learned.map(id => VOCAB_BY_ID[id] && VOCAB_BY_ID[id].en), ...s.reviewed.filter(x => x.g !== 'ok').map(x => x.id.startsWith('v:') ? (VOCAB_BY_ID[x.id.slice(2)] || {}).en : x.id.startsWith('c:') ? (ctx.S.carnet.find(c => c.id === x.id.slice(2)) || {}).en : (IRR_BY_ID[x.id.slice(2)] || {}).inf)].filter(Boolean);
  const parts = {};
  for (const r of s.results) if (r.part) { parts[r.part] = parts[r.part] || [0, 0]; parts[r.part][1]++; if (r.ok) parts[r.part][0]++; }
  return `<header class="run-head"><div class="run-title"><span>Bilan</span></div><button class="icon-btn" data-act="close" aria-label="Fermer">${icon('x')}</button></header>
  <main class="run-body bilan">
    <section class="bilan-top ${info.win === false ? 'lose' : info.win ? 'win' : ''}">${info.win ? '<div class="sparks" aria-hidden="true">' + '<i></i>'.repeat(14) + '</div>' : ''}
      <h2>${esc(info.title || 'Mission terminée')}</h2>
      ${info.text ? `<p>${esc(info.text)}</p>` : ''}
      <div class="score-row"><div><b>${s.total ? s.okN + '/' + s.total : '—'}</b><span>réussites</span></div><div><b>+${gained}</b><span>XP</span></div><div><b>${s.mins}</b><span>min</span></div></div>
      ${skipped ? `<p class="hint">Exercices passés · ${skipped}. Aucun point d’oral attribué.</p>` : ''}
      ${lvl.level > R.lvl0 ? `<p class="levelup">${icon('star', 18)} Niveau ${lvl.level} atteint !</p>` : ''}
      ${(info.rewards || []).map(r => `<p class="reward">${icon('star', 16)} ${esc(r)}</p>`).join('')}
    </section>
    ${info.points ? `<section class="card pc-points">${info.points.map(([l, t]) => `<div><small>${esc(l)}</small><p>${esc(t)}</p></div>`).join('')}</section>` : ''}
    ${info.court ? '<details class="pc-detail"><summary>Voir le détail</summary>' : ''}
    ${Object.keys(parts).length ? `<section class="card"><h3>Résultats par partie TOEIC</h3>${Object.entries(parts).map(([p, [a, b]]) => `<div class="row"><span>${esc(PARTS[p].name)}</span><b>${a}/${b}</b></div>`).join('')}
      ${s.reason === 'time' ? `<p class="hint">Temps écoulé : ${pl(s.results.filter(r => r.unanswered).length, 'question')} sans réponse.</p>` : `<p class="hint">Temps utilisé : ${Math.floor(s.seconds / 60)} min ${s.seconds % 60} s.</p>`}
      <p class="hint">Ce mini-test est un entraînement : il ne donne pas de score TOEIC officiel.</p></section>` : ''}
    ${Object.keys(bySkill).length ? `<section class="card"><h3>Compétences travaillées</h3>${Object.entries(bySkill).map(([k, [a, b]]) => `<div class="row"><span>${esc(SKILL_LABEL[k] || k)}</span><b>${a}/${b}</b></div>`).join('')}</section>` : ''}
    ${errors.length ? `<section class="card"><h3>Erreurs à corriger</h3>${errors.map(e => `<div class="err"><p>${esc(e.prompt)}</p>${e.given ? `<p>Ta réponse : <span class="ko-t">${esc(e.given)}</span></p>` : ''}${e.expected ? `<p>Attendu : <b class="en">${esc(e.expected)}</b></p>` : ''}${e.explain ? `<p class="muted">${esc(e.explain)}</p>` : ''}${e.tense ? `<button class="mini" data-act="tense" data-id="${e.tense}">Revoir la fiche</button>` : ''}</div>`).join('')}</section>` : `<section class="card"><p>${skipped ? 'Tu peux reprendre l’oral à ton rythme.' : 'Aucune erreur. Bravo.'}</p></section>`}
    ${words.length ? `<section class="card"><h3>Mots à revoir</h3><p class="en">${esc([...new Set(words)].join(' · '))}</p><p class="hint">Ils reviendront dans tes révisions au bon moment.</p></section>` : ''}
    ${info.court ? '</details>' : ''}
    ${info.next ? `<section class="card next"><h3>Prochaine mission conseillée</h3><p>${esc(info.next.label)}</p><button class="btn primary" data-act="go" data-r="${esc(info.next.route)}">Y aller</button></section>` : ''}
  </main>
  <footer class="run-foot">
    ${info.reinforce ? `<button class="btn ghost" data-act="reinforce">${esc(info.reinforceLabel || 'Quête de renforcement')}</button>` : ''}
    ${info.retry ? `<button class="btn ${info.win === false ? 'primary' : 'ghost'}" data-act="retry">Retenter</button>` : ''}
    <button class="btn ${info.retry && info.win === false ? 'ghost' : 'primary'}" data-act="close">Continuer l’aventure</button>
  </footer>`;
}

export function isRunning() { return !!R; }
/* carte en cours (utilisée par les tests automatisés) */
export function currentCard() { return R && !R.ended ? R.cards[R.i] : null; }
