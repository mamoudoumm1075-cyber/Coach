/* Lingua Quest : état, sauvegarde, navigation et écrans. */
import { conversationLink, conversationHTML, mountConversation } from './conversation.js';
import { ctx } from './ctx.js';
import { parcoursHTML, parcoursLink, lancerBloc } from './parcours.js';
import * as L from './logic.js';
import { esc, icon, heroMedal, heroPortrait, bar, toast, pl, gauge, watchSound } from './ui.js';
import { startRun, isRunning, currentCard } from './play.js';
import { codexHTML, wordListHTML, tenseHTML, handleCodexAct, openWordSheet, closeSheet } from './codexview.js';
import * as C from './content.js';
import { ttsAvailable, sttAvailable, setSound, speak, voiceCount, setVoiceServer, pingServer, voiceMode, lastServerError, SERVER_ERRORS, SOUND_HELP, sfx, stopListening, testInput, micByServer, STT_ERRORS } from './audio.js';
import { CHAPTERS, CLASS_INFO, COSMETICS, BADGES, QUEST_CATS, PLACEMENT_AREAS, PORTRAITS, PORTRAIT_BY_ID, CHAPTER_ART, DIALOGUE_ART, BOSS_HUE, BOSS_ART, DIALOGUES, SKINS, SKIN_BY_ID, ARENA, ARENA_QUESTIONS } from '../data/world.js';
import { TENSES, TENSE_BY_ID } from '../data/tenses.js';
import { PARTS, PART_IDS, TOEIC_BY_ID } from '../data/toeic.js';
import { VOCAB_BY_ID, PREP_ITEMS, CATEGORIES } from '../data/codex.js';

/* ---------- Sauvegarde (jamais d’écrasement d’une donnée illisible) ---------- */
const KEY = 'lingua-quest-v1', KEY_BAD = 'lingua-quest-illisible';
let lockSave = false, lastSaved = null;
function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
function load() {
  const raw = lsGet(KEY);
  if (raw == null) return L.newState();
  lastSaved = raw;
  try { return L.sanitize(JSON.parse(raw)); }
  catch (e) {
    lockSave = true;
    if (lsGet(KEY_BAD) !== raw) lsSet(KEY_BAD, raw);
    return L.newState();
  }
}
let saveWarned = false;
function save() {
  if (lockSave) return;
  const str = JSON.stringify(ctx.S);
  /* rien n’a changé depuis le dernier enregistrement : on n’écrit pas */
  if (str === lastSaved) return;
  if (lsSet(KEY, str)) { lastSaved = str; return; }
  /* stockage plein : on allège l’historique détaillé (jamais l’XP, les quêtes, les révisions ni le carnet) et on réessaie */
  if (L.compactState(ctx.S)) { const s2 = JSON.stringify(ctx.S); if (lsSet(KEY, s2)) { lastSaved = s2; return; } }
  if (!saveWarned) { saveWarned = true; toast('Enregistrement impossible sur cet appareil (mode privé ou stockage plein ?). Exporte une sauvegarde dans Profil.'); }
}

ctx.S = load();
/* anciennes sauvegardes : héros sans portrait illustré */
if (ctx.S.hero && !PORTRAIT_BY_ID[ctx.S.hero.portrait]) ctx.S.hero.portrait = (PORTRAITS.find(p => p.cls === ctx.S.hero.cls) || PORTRAITS[0]).id;
/* révisions d’éléments qui n’existent plus (ancienne version, mot retiré) : retirées pour que les compteurs restent justes */
for (const id of Object.keys(ctx.S.srs)) if (!C.srsKnown(ctx.S, id)) delete ctx.S.srs[id];
L.seedNotions(ctx.S);
/* classe inconnue (sauvegarde abîmée) : on reprend celle du portrait */
if (ctx.S.hero && !CLASS_INFO[ctx.S.hero.cls]) ctx.S.hero.cls = PORTRAIT_BY_ID[ctx.S.hero.portrait].cls;
ctx.save = save;
ctx.go = route => { location.hash = '#/' + route; };
ctx.refresh = () => render();
ctx.afterRun = () => checkUnlocks();

const S = () => ctx.S;
const CRIT_QUEST = 0.6;

/* ---------- Thème ---------- */
function applyTheme() {
  const t = S().settings.theme;
  document.documentElement.dataset.theme = t === 'auto' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : t;
  setSound(S().settings.sound);
  setVoiceServer(S().settings.voiceUrl, S().settings.voiceCode);
}

/* ---------- Déblocages : objets et badges (cosmétiques uniquement) ---------- */
function own(id) { const inv = S().inventory; if (!inv.owned.includes(id)) { inv.owned.push(id); return true; } return false; }
function badge(id) { if (!S().badges.includes(id)) { S().badges.push(id); toast('Badge : ' + BADGES[id]); } }
/* ---------- Skins évolutifs ---------- */
function masteryMetrics(s) {
  return {
    level: L.levelInfo(s.xp).level,
    quests: Object.values(s.quests).filter(q => q.done).length,
    bosses: CHAPTERS.filter(c => s.chapters[c.n] && s.chapters[c.n].bossBeaten).map(c => c.n),
    tenses: TENSES.filter(t => s.tenses[t.id] && s.tenses[t.id].mastered).length,
    words: L.srsRetained(s),
    talk: L.talkLevel(s, TENSES.length).score,
    toeic: L.toeicReadiness(s).pct,
    carnet: s.carnet.length
  };
}
const skinOf = s => SKIN_BY_ID[s.skins.equipped] || SKINS[0];
function reqLabel(r) {
  const boss = CHAPTERS.find(c => c.n === r.n);
  return {
    level: `Niveau ${r.n}`, quests: `${r.n} quêtes réussies`, boss: `Vaincre ${boss ? boss.boss.name : 'le boss ' + r.n}`,
    tenses: `${r.n} temps maîtrisés (85 % sans aide)`, words: `${r.n} mots et verbes retenus`,
    talk: `Niveau de discussion ${r.n}/100`, toeic: `Jauge « Prêt pour le TOEIC » à ${r.n} %`, carnet: `${r.n} mots dans ton carnet`
  }[r.t] || r.t;
}
let skinsNotified = null;
function notifySkins(s) {
  const m = masteryMetrics(s);
  const ready = SKINS.filter(k => L.skinState(s, k, m).ready).map(k => k.id);
  if (skinsNotified) for (const id of ready) if (!skinsNotified.includes(id)) toast('Nouvelle évolution disponible : ' + SKIN_BY_ID[id].name + ' (Héros → Apparence)');
  skinsNotified = ready;
  return ready;
}

function checkUnlocks() {
  const s = S(), lvl = L.levelInfo(s.xp).level;
  for (const c of COSMETICS) {
    /* certaines récompenses demandent aussi une vraie maîtrise, pas seulement de l’XP */
    const need = c.need || {}, tm = Object.values(s.tenses).filter(t => t.mastered).length;
    const mastery = (!need.tenses || tm >= need.tenses) && (!need.words || L.srsRetained(s) >= need.words);
    if (c.level && lvl >= c.level && mastery && own(c.id) && c.level > 1) toast('Nouvel objet : ' + c.name);
    if (c.streak && s.streak.best >= c.streak && own(c.id)) toast('Nouvel objet : ' + c.name);
  }
  if (!s.inventory.equipped.outfit) s.inventory.equipped.outfit = 'outfit-start';
  if (s.streak.best >= 7) badge('streak-7');
  if (s.streak.best >= 30) badge('streak-30');
  if (L.srsRetained(s) >= 25) badge('words-25');
  for (const n of L.CARNET_GOALS) if (s.carnet.length >= n) badge('carnet-' + n);
  if (Object.values(s.tenses).some(t => t.mastered)) badge('tense-master');
  L.adaptDifficulty(s);
  notifySkins(s);
}

/* ---------- Mission conseillée ---------- */
function dailyDone() { const d = S().days[L.today()]; return !!(d && d.done); }
function nextMission() {
  const s = S();
  if (!s.placement) return { label: 'Évaluation initiale (environ 5 min)', route: 'placement' };
  if (!dailyDone()) return { label: 'Session du jour (20 min)', route: 'daily' };
  const ch = C.currentChapter(s);
  const q = ch.quests.find(x => x.cat === 'principale' && !(s.quests[x.id] && s.quests[x.id].done));
  if (q) return { label: 'Quête : ' + q.title, route: 'chapter/' + ch.n };
  if (!(s.chapters[ch.n] && s.chapters[ch.n].bossBeaten)) return { label: 'Boss : ' + ch.boss.name, route: 'chapter/' + ch.n };
  if (L.srsDue(s).length) return { label: 'Révisions dues', route: 'review' };
  return { label: 'Académie des temps', route: 'academy' };
}

/* ---------- Lancements ---------- */
function runQuest(q) {
  const s = S();
  startRun(C.questCards(s, q), {
    mode: 'quest', title: q.title, seconds: q.timed, bg: (CHAPTER_ART[q.ch] || CHAPTER_ART[1]).img,
    onDone(sum) {
      const st = s.quests[q.id] || (s.quests[q.id] = { done: false, best: 0, attempts: 0 });
      st.attempts++;
      st.best = Math.max(st.best, Math.round(sum.pct * 100));
      const passed = sum.total === 0 || sum.pct >= CRIT_QUEST;
      const rewards = [];
      if (passed) {
        const gain = st.done ? Math.round(q.xp / 3) : q.xp;
        s.xp += gain;
        rewards.push('Récompense de quête : +' + gain + ' XP');
        st.done = true;
      }
      return {
        title: passed ? 'Quête réussie : ' + q.title : 'Quête à retenter',
        text: passed ? 'Critère atteint (' + Math.round(CRIT_QUEST * 100) + ' % de bonnes réponses).' : 'Il faut ' + Math.round(CRIT_QUEST * 100) + ' % de bonnes réponses. Relis les corrections ci-dessous, puis retente.',
        win: passed, rewards, next: nextMission(), retry: passed ? null : () => runQuest(q)
      };
    }
  });
}

function runBoss(ch) {
  const s = S(), b = ch.boss;
  const cards = C.bossCards(s, ch);
  const c = s.chapters[ch.n] || (s.chapters[ch.n] = { bossBeaten: false, bossTries: 0 });
  c.bossTries++;
  startRun(cards, {
    mode: 'boss', title: 'Boss · ' + b.name, boss: { name: b.name, pass: b.pass }, bg: BOSS_ART[ch.n] || BOSS_ART[6], hue: BOSS_ART[ch.n] ? 0 : BOSS_HUE[ch.n], seconds: b.toeicTest ? b.toeicTest.seconds : 0,
    onDone(sum) {
      const win = sum.pct >= b.pass && sum.reason !== 'quit';
      const rewards = [];
      if (b.toeicTest) s.toeic.tests.push(testRecord(sum));
      const tags = [...new Set(sum.results.filter(r => !r.ok).flatMap(r => r.tags))];
      if (win) {
        const first = !c.bossBeaten;
        L.beatBoss(s, ch.n);
        if (first) {
          s.xp += b.reward.xp;
          rewards.push('+' + b.reward.xp + ' XP');
          const item = COSMETICS.find(x => x.id === b.reward.item);
          if (item && own(item.id)) rewards.push('Objet débloqué : ' + item.name);
          badge('boss-' + ch.n);
          const nx = CHAPTERS.find(x => x.n === ch.n + 1);
          if (nx) rewards.push('Nouvelle région : ' + nx.title);
        }
      }
      const failed = sum.results.filter(r => !r.ok).map(r => r.id);
      return {
        win, rewards,
        title: win ? b.name + ' est vaincu !' : 'Défaite… pour cette fois',
        text: win ? 'Tu as démontré les compétences du chapitre.' : 'Il fallait ' + Math.round(b.pass * 100) + ' % de réussite. Les notions à revoir sont listées ci-dessous. Une quête de renforcement est prête.',
        next: win ? nextMission() : null,
        retry: () => runBoss(ch),
        reinforce: win ? null : () => startRun(C.reinforcementCards(s, tags, failed), { mode: 'reinforce', title: 'Renforcement', onDone: () => ({ title: 'Renforcement terminé', text: 'Tu peux retenter le boss quand tu veux.', next: { label: 'Retenter ' + b.name, route: 'chapter/' + ch.n } }) })
      };
    }
  });
}
function testRecord(sum, kind = 'boss') {
  const parts = {};
  for (const r of sum.results) if (r.part) { parts[r.part] = parts[r.part] || [0, 0]; parts[r.part][1]++; if (r.ok) parts[r.part][0]++; }
  return { d: L.today(), kind, ok: sum.okN, total: sum.total, seconds: sum.seconds, parts };
}

function runDaily() {
  const s = S();
  startRun(C.dailyCards(s), {
    mode: 'daily', title: 'Session du jour',
    onDone(sum) {
      if (sum.reason === 'quit') return { title: 'Session interrompue', text: 'Elle ne compte pas pour ta série. Tes réponses sont gardées.' };
      const d = L.today();
      const day = s.days[d] || (s.days[d] = { mins: 0, xp: 0, done: false });
      const produced = sum.results.filter(r => r.written || (r.skill === 'speaking' && !r.skipped));
      if (!produced.length) return {
        title: 'Session partielle', text: 'Tes réponses sont gardées. L’épreuve orale a été passée en entier.',
        next: { label: 'Entraînement oral', route: 'oral' }
      };
      const spoken = produced.filter(r => !r.written).length;
      const wasDone = day.done;
      day.done = true;
      const st = L.completeDay(s, d);
      s.sessions.push({ d, ok: sum.okN, total: sum.total, mins: sum.mins });
      if (s.sessions.length > 400) s.sessions.shift();
      badge('first-session');
      const rewards = [];
      if (!wasDone) { s.xp += 30; rewards.push('Session complète : +30 XP'); }
      rewards.push('Série : ' + pl(st.count, 'jour') + (st.joker ? ' (joker de la semaine utilisé)' : ''));
      return { title: 'Session du jour terminée', text: spoken ? 'Réponses au micro · ' + spoken : 'Expression travaillée au clavier. L’oral reste à pratiquer.', win: true, rewards, next: nextMission() };
    }
  });
}

function runPlacement() {
  startRun(C.placementCards(), {
    mode: 'placement', title: 'Évaluation initiale', noHelp: true,
    onDone(sum) {
      const areas = {};
      let pts = 0, max = 0;
      for (const r of sum.results) {
        const it = C.ITEMS[r.id];
        if (!it) continue;
        areas[it.area] = areas[it.area] || [0, 0];
        areas[it.area][1]++;
        if (r.ok) areas[it.area][0]++;
        max += it.diff; if (r.ok) pts += it.diff;
      }
      const pct = max ? pts / max : 0;
      const rec = pct < 0.45 ? 1 : pct < 0.75 ? 2 : 3;
      S().placement = { d: L.today(), areas, pct: Math.round(pct * 100), rec };
      S().difficulty = rec;
      setTimeout(() => ctx.go('placement-result'), 0);
      return { title: 'Évaluation terminée', text: 'Tes résultats servent à régler la difficulté de départ. Tu pourras la changer.', next: { label: 'Voir mes résultats', route: 'placement-result' } };
    }
  });
}

function runTenseMastery(t) {
  startRun(C.masteryCards(t), {
    mode: 'mastery', title: 'Maîtrise · ' + t.name, noHelp: true,
    onDone(sum) {
      const win = sum.pct >= 0.85;
      const st = S().tenses[t.id] || (S().tenses[t.id] = { attempts: 0, correct: 0, recent: [], mastered: false });
      const rewards = [];
      if (win && !st.mastered) { st.mastered = true; S().xp += 80; rewards.push('Temps maîtrisé : +80 XP'); badge('tense-master'); }
      return { win, rewards, title: win ? t.name + ' maîtrisé' : 'Pas encore maîtrisé', text: win ? 'Réussi sans aide avec au moins 85 %.' : 'Il faut 85 % sans aide. Revois la fiche, entraîne-toi, puis retente.', retry: () => runTenseMastery(t), next: { label: 'Fiche ' + t.name, route: 'tense/' + t.id } };
    }
  });
}
function runTargeted() {
  const s = S(), { keys, cards } = C.targetedCards(s);
  if (!cards.length) return toast('Rien à cibler pour l’instant : joue quelques quêtes d’abord.');
  startRun(cards, {
    mode: 'targeted', title: 'Entraînement ciblé',
    onDone(sum) {
      const lines = keys.map(k => {
        const rs = sum.results.filter(r => C.notionKeys(r).includes(k));
        const ok = rs.filter(r => r.ok).length;
        return C.notionInfo(k).label + ' : ' + ok + '/' + rs.length;
      });
      const win = sum.pct >= 0.7;
      const rewards = [];
      if (win && sum.reason !== 'quit') { s.xp += 25; rewards.push('Entraînement ciblé réussi : +25 XP'); }
      return { title: 'Entraînement ciblé terminé', text: lines.join(' · ') + '. Les exercices ratés reviendront en révision.', win, rewards, next: { label: 'Voir mes progrès', route: 'progres' } };
    }
  });
}
function simpleRun(cards, title, mode, extra = {}) {
  if (!cards.length) return toast('Rien à faire ici pour l’instant.');
  startRun(cards, { mode, title, ...extra, onDone: sum => ({ title: title + ' terminé', win: sum.pct >= 0.6, next: nextMission() }) });
}
const TESTS = {
  mini: { title: 'Mini-test', count: 12, seconds: 600, info: '12 questions, 10 minutes' },
  blanc: { title: 'Test blanc', count: 30, seconds: 1500, info: '30 questions des 7 parties, 25 minutes' }
};
function runToeicTest(kind = 'mini') {
  const t = TESTS[kind] || TESTS.mini;
  startRun(C.toeicItems(S(), PART_IDS, t.count).map(item => ({ kind: 'item', item })), {
    mode: 'toeic-test', title: t.title + ' chronométré', seconds: t.seconds,
    onDone(sum) {
      const rec = testRecord(sum, kind);
      S().toeic.tests.push(rec);
      if (sum.reason === 'quit') return { title: t.title + ' interrompu', text: 'Tes réponses sont gardées dans tes statistiques.' };
      /* Analyse : la partie où tu as perdu le plus de points, puis on enchaîne ce type de questions */
      const lost = L.mostLostPart(rec.parts);
      if (!lost) return { title: t.title + ' terminé', text: 'Aucune erreur : passe au test suivant ou augmente la difficulté.', win: true, next: { label: 'Progression TOEIC', route: 'toeic' } };
      const name = PARTS[lost.part].name;
      return {
        title: t.title + ' terminé',
        text: `Analyse : tu as perdu le plus de points en ${name} (${lost.lost} erreur${lost.lost > 1 ? 's' : ''} sur ${lost.n}). Enchaîne maintenant des questions de ce type, c’est là que tu gagnes le plus.`,
        reinforce: () => drillPart(lost.part), reinforceLabel: 'Enchaîner : ' + name.split(' · ')[0],
        next: { label: 'Progression TOEIC', route: 'toeic' }
      };
    }
  });
}
/* ---------- Tour des examens ---------- */
function arenaFloor(s) {
  if (!s.arena.floor) { s.arena.floor = L.arenaStart(s); save(); }
  return Math.min(s.arena.floor, ARENA.length);
}
function runArena(n) {
  const s = S(), f = ARENA.find(x => x.floor === n);
  if (!f) return;
  const pass = L.arenaPass(n, s.settings.toeicGoal, ARENA.length);
  const items = C.arenaItems(s, f, ARENA_QUESTIONS);
  s.arena.last = items.map(i => i.id);
  const needed = Math.ceil(items.length * pass);
  startRun(items.map(item => ({ kind: 'item', item })), {
    mode: 'arena', title: 'Tour · étage ' + n + ' · test blanc', bg: BOSS_ART[f.boss], seconds: f.seconds,
    boss: { name: f.name, pass, needed },
    onDone(sum) {
      const rec = testRecord(sum, 'blanc');
      rec.total = items.length; rec.arena = n;
      s.toeic.tests.push(rec);
      const pct = Math.round((sum.okN / items.length) * 100);
      s.arena.best[n] = Math.max(s.arena.best[n] || 0, pct);
      const win = sum.bossDown && sum.reason !== 'quit';
      const rewards = [];
      if (win) {
        const first = !s.arena.beaten.includes(n);
        if (first) {
          s.arena.beaten.push(n);
          const xp = 100 + 40 * n;
          s.xp += xp;
          rewards.push('Premier triomphe à cet étage : +' + xp + ' XP');
        }
        if (n < ARENA.length && s.arena.floor <= n) { s.arena.floor = n + 1; rewards.push('Étage ' + (n + 1) + ' ouvert : ' + ARENA[n].name + ' (plus difficile)'); }
        if (n === ARENA.length) rewards.push('La Tour des examens est conquise.');
      }
      const lost = L.mostLostPart(rec.parts);
      return {
        win,
        title: win ? f.name + ' est vaincu !' : 'L’Ombre tient encore',
        text: (win ? `Test blanc validé : ${sum.okN}/${items.length} bonnes réponses (il en fallait ${needed}).` : `${sum.okN}/${items.length} bonnes réponses : il en fallait ${needed} (${Math.round(pass * 100)} %).`)
          + (lost ? ` Partie où tu as perdu le plus de points : ${PARTS[lost.part].name}.` : ''),
        rewards,
        retry: () => runArena(win && n < ARENA.length ? n + 1 : n),
        reinforce: lost ? () => drillPart(lost.part) : null,
        reinforceLabel: lost ? 'Enchaîner : ' + PARTS[lost.part].name.split(' · ')[0] : '',
        next: { label: 'La Tour des examens', route: 'arene' }
      };
    }
  });
}

function drillPart(p) {
  S().toeic.drills = (S().toeic.drills || 0) + 1;
  save();
  return simpleRun(C.toeicItems(S(), [p], 8).map(item => ({ kind: 'item', item })), PARTS[p].name, 'toeic');
}

/* ---------- Composants ---------- */
const DIFF = ['', 'Facile', 'Moyen', 'Difficile'];
function questCardHTML(q, locked) {
  const st = S().quests[q.id];
  return `<article class="quest ${st && st.done ? 'done' : ''}">
    <div class="quest-top"><span class="chip ${q.cat === 'principale' ? 'violet' : q.cat === 'orale' ? 'rose' : q.cat === 'toeic' ? 'blue' : ''}">${esc(QUEST_CATS[q.cat])}</span>${st && st.done ? `<span class="chip green">${icon('check', 14)} Réussie</span>` : ''}</div>
    <h3>${esc(q.title)}</h3>
    <p>${esc(q.objective)}</p>
    <dl class="meta"><div><dt>Durée</dt><dd>${q.mins} min</dd></div><div><dt>Compétence</dt><dd>${esc(L.SKILL_LABEL[q.skill])}</dd></div><div><dt>Difficulté</dt><dd>${DIFF[q.diff]}</dd></div><div><dt>Récompense</dt><dd>${q.xp} XP</dd></div></dl>
    <p class="crit">${icon('target', 14)} Réussite : ${Math.round(CRIT_QUEST * 100)} % de bonnes réponses${q.timed ? ` en ${q.timed} s` : ''}. Les erreurs sont corrigées à la fin.</p>
    ${st ? `<p class="muted">Meilleur score : ${st.best} % · ${pl(st.attempts, 'tentative')}</p>` : ''}
    <button class="btn ${st && st.done ? 'ghost' : 'primary'}" data-act="quest" data-id="${q.id}" ${locked ? 'disabled' : ''}>${locked ? icon('lock', 16) + ' Verrouillée' : st && st.done ? 'Rejouer' : 'Commencer'}</button>
  </article>`;
}
function skillMini(k) {
  const st = L.skillStage(S().skills[k]);
  return `<div class="skill-mini"><div class="row"><span>${esc(L.SKILL_LABEL[k])}</span><small>${esc(st.label)}${st.acc != null ? ' · ' + st.acc + ' %' : ''}</small></div>${bar(st.acc ?? 0, 's' + st.stage)}</div>`;
}
function weekDone() {
  const wk = L.isoWeek(L.today());
  return Object.entries(S().days).filter(([d, v]) => v.done && L.isoWeek(d) === wk).length;
}
function topErrors(n = 4) {
  const count = {};
  for (const e of S().errors.slice(-80)) for (const t of e.tags || []) if (t !== 'revision') count[t] = (count[t] || 0) + 1;
  return Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, n);
}
function tagLabel(t) {
  if (TENSE_BY_ID[t]) return TENSE_BY_ID[t].name;
  const m = t.match(/^toeic-p(\d)$/); if (m) return PARTS[m[1]].name;
  const c = t.match(/^ch(\d)$/); if (c) return 'Chapitre ' + c[1];
  if (t === 'metier') return 'Vocabulaire de ton métier';
  return t;
}
function tagLink(t) { return TENSE_BY_ID[t] ? `#/tense/${t}` : /^toeic/.test(t) ? '#/toeic' : t === 'metier' ? '#/metier' : '#/review'; }

/* ---------- Écrans ---------- */
const V = { conversation: conversationHTML, parcours: parcoursHTML };
let unmountConversation;

V.welcome = () => `<section class="screen title-screen">
  <div class="scene" style="--img:url(img/titre.webp);--pos:50% 60%"></div>
  <div class="title-top">
    <span class="sigil" aria-hidden="true">${icon('star', 16)}</span>
    <h1 class="logo">LINGUA<br>QUEST</h1>
    <p class="tagline">Les Ombres volent les mots. Reprends-les.</p>
  </div>
  <div class="title-bottom">
    ${lockSave ? `<div class="notice">Tes données enregistrées sont illisibles. Elles ont été mises de côté sans être effacées. Va dans Profil pour les exporter avant de recommencer.</div>` : ''}
    <p class="lead">Halden City, de nos jours. Chaque phrase d’anglais que tu comprends rallume une lumière. Prépare le TOEIC et apprends à parler, en jouant.</p>
    <button class="btn primary big glow" data-act="go" data-r="create">Commencer l’aventure</button>
    <a class="btn ghost" href="#/conversation">Essayer une conversation</a>
    <label class="btn ghost file">J’ai une sauvegarde<input type="file" accept="application/json,.json" data-act="importFile" hidden></label>
    <p class="hint">Tes données restent dans ce téléphone. Aucun compte n’est nécessaire.</p>
  </div>
</section>`;

let draft = null;
V.create = () => {
  const s = S();
  if (!draft) draft = s.hero ? { name: s.hero.name, portrait: s.hero.portrait } : { name: '', portrait: 'heros-toi' };
  const p = PORTRAIT_BY_ID[draft.portrait] || PORTRAITS[0], c = CLASS_INFO[p.cls];
  return `<section class="screen create-screen">
    <div class="scene" style="--img:url(${p.img});--pos:${p.full}"></div>
    <div class="create-top">
      <span class="kicker">Création du héros</span>
      <h1 class="logo sm">CHOISIS TON DESTIN</h1>
      <p>Ton aventure. Ton héros. Ta progression.</p>
    </div>
    <div class="create-bottom">
      <span class="power" style="--cc:${c.color}">${icon('bolt', 14)} ${esc(c.power)}</span>
      <h2 class="class-name">${esc(c.name)}</h2>
      <p class="muted-2">${esc(p.name)} · ${esc(c.desc)}</p>
      <p class="hint">Quête bonus : ${esc(c.side)}. La classe change ton style et une quête secondaire, jamais tes exercices d’anglais.</p>
      <div class="portraits" role="radiogroup" aria-label="Héros">${PORTRAITS.map(o => `<button role="radio" aria-checked="${o.id === p.id}" aria-label="${esc(o.name)}" class="thumb ${o.id === p.id ? 'on' : ''}" style="--cc:${CLASS_INFO[o.cls].color}" data-act="draft" data-v="${o.id}"><img src="${o.img}" alt="" style="object-position:${o.face}"></button>`).join('')}</div>
      <label class="field"><span>Nom de ton héros</span><input id="heroName" maxlength="20" value="${esc(draft.name)}" placeholder="Ex. Alex" autocomplete="off"></label>
      <button class="btn primary big glow" data-act="createDone">${s.hero ? 'Enregistrer' : 'Entrer dans Halden City'}</button>
    </div>
  </section>`;
};

V.placement = () => `<section class="page"><h1 class="display sm">Évaluation initiale</h1>
  <p class="lead">12 questions, environ 5 minutes : vocabulaire, phrases simples, temps, lecture${ttsAvailable() ? ', écoute' : ''} et construction de phrases.</p>
  <p>Ce n’est pas un examen : il sert seulement à choisir la difficulté de tes premières quêtes. Tu pourras la changer à tout moment.</p>
  ${ttsAvailable() ? '' : '<div class="notice">L’audio n’est pas disponible sur cet appareil : les questions d’écoute passeront en mode texte.</div>'}
  <button class="btn primary big" data-act="placementStart">Commencer l’évaluation</button>
  <button class="btn ghost" data-act="placementSkip">Passer et commencer au niveau facile</button></section>`;

V['placement-result'] = () => {
  const p = S().placement;
  if (!p) return V.placement();
  return `<section class="page"><h1 class="display sm">Tes résultats</h1>
    <div class="card">${Object.entries(PLACEMENT_AREAS).map(([k, label]) => { const a = p.areas[k]; return a ? `<div class="row"><span>${esc(label)}</span><b>${a[0]}/${a[1]}</b></div>` : ''; }).join('')}</div>
    <p>Difficulté conseillée : <b>${DIFF[p.rec]}</b>. Elle évoluera ensuite selon tes vraies réponses.</p>
    <p class="hint">Si ça ne te ressemble pas, choisis toi-même :</p>
    <div class="seg">${[1, 2, 3].map(n => `<button class="${S().difficulty === n ? 'on' : ''}" data-act="setDiff" data-v="${n}">${DIFF[n]}</button>`).join('')}</div>
    <button class="btn primary big" data-act="go" data-r="home">C’est parti</button></section>`;
};

const TIERS = [[1, 'Initié'], [6, 'Agent'], [15, 'Lanterne']];
function tierOf(level) { let t = TIERS[0]; for (const x of TIERS) if (level >= x[0]) t = x; return t[1]; }
function hud(s) {
  const lvl = L.levelInfo(s.xp);
  return `<header class="hud">
    <a href="#/hero" class="hud-hero" aria-label="Fiche du héros">${heroMedal(s.hero, s.inventory.equipped, 52, COSMETICS, skinOf(s))}<span class="lvl">${lvl.level}</span></a>
    <div class="hud-who"><b>${esc(s.hero.name)}</b><small>${esc(CLASS_INFO[s.hero.cls].name)} · ${tierOf(lvl.level)}</small>${bar(lvl.pct, 'gold thin')}<small class="xp">${lvl.into} / ${lvl.need} XP</small></div>
    <span class="pill gold" title="Série">${icon('flame', 15)} ${L.streakNow(s)}</span>
    <a href="#/profile" class="icon-btn glass" aria-label="Profil et paramètres">${icon('gear', 20)}</a>
  </header>`;
}

/* Avancement du chapitre en cours : quêtes principales puis boss */
function chapterProgressHTML(s, ch) {
  const main = ch.quests.filter(q => q.cat === 'principale');
  const done = main.filter(q => s.quests[q.id] && s.quests[q.id].done).length;
  const boss = !!(s.chapters[ch.n] && s.chapters[ch.n].bossBeaten);
  const steps = [...main.map(q => !!(s.quests[q.id] && s.quests[q.id].done)), boss];
  return `<span class="qb-steps" aria-label="${done}/${main.length} quêtes principales${boss ? ', boss vaincu' : ''}">${steps.map((v, k) => `<i class="${v ? 'on' : ''} ${k === steps.length - 1 ? 'boss' : ''}"></i>`).join('')}<small>${done}/${main.length} quêtes · ${boss ? 'boss vaincu' : 'boss à affronter'}</small></span>`;
}

function targetCardHTML(s) {
  const weak = L.weakNotions(s, 1)[0];
  const k = weak ? weak.key : C.targetNotions(s, 1)[0];
  const inf = C.notionInfo(k);
  return `<section class="card target-card"><div class="card-head"><h3>${weak ? 'Ton point faible du moment' : 'À découvrir'}</h3><a href="#/progres">Mes progrès</a></div>
    <p><b>${esc(inf.label)}</b>${weak ? ` · ${weak.acc} % de réussite récente` : ' · pas encore assez de réponses'}</p>
    <button class="btn ghost" data-act="targeted">${icon('target', 18)} Entraînement ciblé</button></section>`;
}

/* ---------- Jauges : prêt pour le TOEIC, niveau de discussion ---------- */
function gaugesCardHTML(s) {
  const r = L.toeicReadiness(s), t = L.talkLevel(s, TENSES.length);
  return `<section class="card gauges"><div class="card-head"><h3>Tes jauges</h3></div><div class="grid2">
    <a class="gauge-link" href="#/toeic">${gauge(r.pct, r.pct + ' %', 'Prêt pour le TOEIC', r.ready ? 'green' : 'blue')}<span>${esc(r.label)}</span></a>
    <a class="gauge-link" href="#/oral">${gauge(t.score, t.cefr, 'Niveau de discussion', 'violet')}<span>${esc(t.name)}</span></a></div>
    <p class="hint">Indicateurs calculés sur tes résultats dans l’appli, pas des scores officiels.</p></section>`;
}
function readinessHTML(s) {
  const r = L.toeicReadiness(s), seg = [700, 800, 850, 900];
  return `<section class="card readiness"><h3>Prêt pour le TOEIC ?</h3>
    <div class="gauge-big">${gauge(r.pct, r.pct + ' %', r.label, r.ready ? 'green' : 'blue')}</div>
    <p class="label">Ton objectif</p><div class="seg">${seg.map(g => `<button class="${+s.settings.toeicGoal === g ? 'on' : ''}" data-act="set" data-k="toeicGoal" data-v="${g}">${g}</button>`).join('')}</div>
    <p class="hint">Pour viser ${esc(String(s.settings.toeicGoal))}, l’appli te demande environ ${r.target} % de bonnes réponses dans chaque partie (repère indicatif). Ta réussite pondérée comme le vrai test : <b>${r.level} %</b>.</p>
    ${r.ready ? `<p class="ok-t">${icon('check', 16)} Tous les feux sont au vert : tes résultats ici sont au niveau de ton objectif. Inscris-toi et garde le rythme jusqu’au jour J.</p>`
      : `<p class="label">Ce qui te manque</p><ul class="todo">${r.todo.slice(0, 5).map(x => `<li>${x.part ? `<b>${esc(PARTS[x.part].name)}</b> : ` : ''}${esc(x.text)}</li>`).join('')}</ul>`}
    <p class="hint">« Prêt » veut dire : ta réussite atteint ton objectif, chaque partie est au moins à ${r.target - 10} %, et tu as réussi 2 tests blancs à ${r.target} %. Ce n’est pas un score TOEIC officiel.</p></section>`;
}
function talkHTML(s) {
  const t = L.talkLevel(s, TENSES.length);
  return `<section class="card talk"><h3>Ton niveau de discussion</h3>
    <div class="gauge-big">${gauge(t.score, t.cefr + ' · ' + t.name, t.score + ' / 100', 'violet')}</div>
    <p>${esc(t.desc)}</p>
    ${t.next ? `<p class="hint">Prochain palier : <b>${esc(t.next.name)}</b> à ${t.next.at} points.</p>` : ''}
    ${t.parts.map(x => `<div class="row"><span>${esc(x.label)}</span><b>${Math.round(x.v * 100)} %</b></div>${bar(Math.round(x.v * 100), 'violet')}`).join('')}
    <p class="label">Pour monter</p><ul class="todo">${t.tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    <p class="hint">Repère inspiré de l’échelle européenne (A1 à C1), calculé sur ta pratique dans l’appli. Il ne remplace pas une certification et ne note pas ton accent.</p></section>`;
}

V.home = () => {
  const s = S(), ch = C.currentChapter(s), nm = nextMission(), p = heroPortrait(s.hero);
  const due = L.srsDue(s).length, done = dailyDone();
  const errs = topErrors(3);
  const weekMins = Object.entries(s.days).filter(([d]) => L.isoWeek(d) === L.isoWeek(L.today())).reduce((a, [, v]) => a + v.mins, 0);
  const tl = s.toeic.parts;
  const acc = sk => { let a = 0, b = 0; for (const q of PART_IDS) if (PARTS[q].skill === sk && tl[q]) { a += tl[q].correct; b += tl[q].attempts; } return b ? Math.round((a / b) * 100) + ' %' : '—'; };
  const quick = [['world', 'map', 'Monde'], ['hero', 'user', 'Héros'], ['dialogues', 'heart', 'Dialogues'], ['toeic', 'target', 'TOEIC'], ['codex', 'codex', 'Codex']];
  return `<section class="screen home-screen">
    <div class="scene skin-${skinOf(s).id}" style="--img:url(${p.img});--pos:${p.full}"></div>
    <div class="skin-fx skin-${skinOf(s).id}" aria-hidden="true"></div>
    <div class="embers" aria-hidden="true">${'<i></i>'.repeat(10)}</div>
    ${hud(s)}
    <div class="home-stage">
      <span class="wordmark">LINGUA QUEST</span>
      <span class="kicker">Chapitre ${ch.n} · ${esc(ch.region)}</span>
      <h1 class="chapter-title">${esc(ch.title)}</h1>
      <a class="quest-banner" href="#/${esc(nm.route)}">
        <span class="qb-label">Quête en cours</span>
        <b>${esc(nm.label)}</b>
        ${chapterProgressHTML(s, ch)}
      </a>
      <a class="btn primary big glow continue" href="#/${esc(nm.route)}">${icon('play', 18)} CONTINUER L’AVENTURE</a>
      ${parcoursLink(s)}
      <nav class="quick" aria-label="Accès rapides">${quick.map(([r, ic, l]) => `<a href="#/${r}">${icon(ic, 22)}<span>${l}</span></a>`).join('')}</nav>
    </div>
  </section>
  <section class="page below">
    <article class="daily ${done ? 'done' : ''}">
      <span class="chip gold">${icon('clock', 14)} 20 min · briefing de Nora</span>
      <h2>${done ? 'Opération du jour accomplie' : 'Opération du jour'}</h2>
      <ol class="ops"><li><b>Mots qui s’effacent</b><small>Réactivation · 2 min</small></li><li><b>Donjon de la Tour</b><small>TOEIC · 7 min</small></li><li><b>Épreuve orale</b><small>Parler · 8 min</small></li><li><b>Rapport</b><small>Bilan · 3 min</small></li></ol>
      <button class="btn ${done ? 'ghost' : 'primary'} big" data-act="daily">${done ? 'Refaire une session' : 'Lancer l’opération'}</button>
    </article>
    <div class="stats-row">
      <div class="stat"><span class="flame">${icon('flame', 20)}</span><b>${L.streakNow(s)}</b><small>jours de série</small></div>
      <div class="stat"><b>${weekDone()}/${s.settings.weeklyGoal}</b><small>sessions cette semaine</small></div>
      <div class="stat"><b>${weekMins}</b><small>min cette semaine</small></div>
    </div>
    <p class="hint">La série mesure ta régularité, pas ton niveau d’anglais. 1 jour manqué par semaine est couvert par un joker.</p>
    ${gaugesCardHTML(s)}
    ${targetCardHTML(s)}
    <section class="card"><div class="card-head"><h3>Compétences réelles</h3><a href="#/skills">Détails</a></div>${L.SKILLS.map(skillMini).join('')}</section>
    <section class="grid2">
      <a class="card tile" href="#/toeic"><small>TOEIC · réussite</small><b>Écoute ${acc('listening')}</b><b>Lecture ${acc('reading')}</b></a>
      <a class="card tile" href="#/review"><small>Vocabulaire</small><b>${L.srsRetained(s)} mots retenus</b><span>${pl(due, 'révision due', 'révisions dues')}</span></a>
    </section>
    ${errs.length ? `<section class="card"><h3>Erreurs récurrentes</h3>${errs.map(([t, n]) => `<a class="row link" href="${tagLink(t)}"><span>${esc(tagLabel(t))}</span><b>${n}</b></a>`).join('')}</section>` : ''}
  </section>`;
};

function chapterState(s, ch) {
  const open = L.chapterUnlocked(s, ch.n), beaten = !!(s.chapters[ch.n] && s.chapters[ch.n].bossBeaten);
  return { open, beaten, current: open && !beaten };
}
V.world = () => {
  const s = S();
  return `<section class="screen world-screen">
    <header class="world-head"><span class="kicker">Carte</span><h1 class="display sm">Halden City</h1><p class="lead">Un quartier s’ouvre quand tu bats le boss du précédent : ce sont tes compétences qui comptent, pas le temps passé.</p></header>
    <div class="city-map">
      <img src="img/carte.webp" decoding="async" alt="Vue aérienne de Halden City la nuit, de Maple District en bas jusqu’à la forteresse des Ombres au sommet">
      ${CHAPTERS.map(ch => { const st = chapterState(s, ch), a = CHAPTER_ART[ch.n]; return `<button class="marker ${st.beaten ? 'beaten' : st.current ? 'current' : st.open ? '' : 'locked'}" style="left:${a.x}%;top:${a.y}%;--cc:${ch.color}" data-act="go" data-r="chapter/${ch.n}" ${st.open ? '' : 'aria-disabled="true"'} aria-label="${esc(ch.region)} : ${st.beaten ? 'terminé' : st.open ? 'ouvert' : 'verrouillé'}"><span class="pin">${st.beaten ? icon('check', 16) : st.open ? ch.n : icon('lock', 14)}</span><span class="lbl">${esc(ch.region)}</span></button>`; }).join('')}
    </div>
  </section>
  <section class="page below">
    <div class="districts">${CHAPTERS.map(ch => {
      const st = chapterState(s, ch), a = CHAPTER_ART[ch.n];
      const doneQ = ch.quests.filter(q => s.quests[q.id] && s.quests[q.id].done).length;
      return `<button class="node district ${st.open ? '' : 'locked'} ${st.beaten ? 'beaten' : ''}" style="--cc:${ch.color}" data-act="go" data-r="chapter/${ch.n}" ${st.open ? '' : 'aria-disabled="true"'}>
        <img src="${a.img}" alt="" loading="lazy" decoding="async" style="object-position:${a.pos}">
        <span class="txt"><small>Chapitre ${ch.n} · ${esc(ch.region)}</small><b>${esc(ch.title)}</b><small>${st.open ? `${doneQ}/${ch.quests.length} quêtes${st.beaten ? ' · boss vaincu' : ''}` : 'Bats le boss précédent'}</small></span>
        <span class="state">${st.beaten ? icon('check', 18) : st.open ? icon('chevron', 18) : icon('lock', 16)}</span></button>`;
    }).join('')}</div>
    <p class="hint">La campagne est pensée pour environ 12 semaines à 20 minutes par jour, mais c’est une indication : tu avances à ton rythme réel.</p>
  </section>`;
};

V.chapter = n => {
  const s = S(), ch = CHAPTERS.find(c => c.n === +n);
  if (!ch) return V.world();
  const st = chapterState(s, ch), c = s.chapters[ch.n] || {}, a = CHAPTER_ART[ch.n];
  const cq = s.hero && C.allQuests(s).find(q => q.id && q.id.startsWith('qc-') && q.ch === ch.n);
  return `<section class="screen banner-screen">
    <div class="scene short" style="--img:url(${a.img});--pos:${a.pos}"></div>
    <div class="banner-content"><a class="back glass" href="#/world">${icon('back', 18)} Carte</a>
      <span class="kicker">Chapitre ${ch.n} · ${esc(ch.region)}</span><h1 class="chapter-title">${esc(ch.title)}</h1>
      <p class="lead">${esc(ch.intro)}</p></div>
  </section>
  <section class="page below">
    <p><b>Objectifs :</b> ${esc(ch.goals)}</p>
    ${st.open ? '' : '<div class="notice">Quartier verrouillé : bats le boss du chapitre précédent pour y entrer.</div>'}
    <h2>Quêtes</h2>${ch.quests.map(q => questCardHTML({ ...q, ch: ch.n }, !st.open)).join('')}
    ${cq ? `<h2>Quête de ta classe</h2>${questCardHTML(cq, !st.open)}` : ''}
    <h2>Boss</h2>
    <article class="boss-card ${c.bossBeaten ? 'beaten' : ''}">
      <div class="boss-art" style="--hue:${BOSS_ART[ch.n] ? 0 : BOSS_HUE[ch.n]}deg"><img src="${BOSS_ART[ch.n] || BOSS_ART[6]}" alt="" decoding="async"></div>
      <div class="boss-info">
        <h3>${esc(ch.boss.name)}</h3><p>${esc(ch.boss.desc)}</p>
        <p class="crit">${icon('target', 14)} Victoire : ${Math.round(ch.boss.pass * 100)} % de bonnes réponses${ch.boss.toeicTest ? ` en ${ch.boss.toeicTest.seconds / 60} min` : ''}. En cas d’échec : corrections, quête de renforcement, et tu retentes quand tu veux.</p>
        <p class="muted">Récompense : ${ch.boss.reward.xp} XP · ${esc((COSMETICS.find(x => x.id === ch.boss.reward.item) || {}).name || '')}${c.bossTries ? ' · ' + pl(c.bossTries, 'tentative') : ''}</p>
        <button class="btn ${c.bossBeaten ? 'ghost' : 'danger'} glow-red" data-act="boss" data-n="${ch.n}" ${st.open ? '' : 'disabled'}>${icon('sword', 18)} ${c.bossBeaten ? 'Rejouer le combat' : 'Affronter'}</button>
      </div>
    </article></section>`;
};

V.dialogues = () => {
  const s = S();
  return `<section class="page"><h1 class="display sm">Dialogues</h1>
    <p class="lead">Rejoue les scènes déjà ouvertes : écoute chaque réplique, touche un mot pour le Codex, refais tes choix.</p>
    <div class="districts">${CHAPTERS.flatMap(ch => ch.quests.flatMap(q => q.steps.filter(x => x.dialogue).map(x => ({ ch, q, id: x.dialogue })))).map(({ ch, q, id }) => {
      const open = L.chapterUnlocked(s, ch.n);
      return `<button class="node district ${open ? '' : 'locked'}" data-act="replayDialogue" data-id="${id}" ${open ? '' : 'aria-disabled="true"'} style="--cc:${ch.color}">
        <img src="${DIALOGUE_ART[id] || CHAPTER_ART[ch.n].img}" loading="lazy" decoding="async" alt="" style="object-position:50% 20%">
        <span class="txt"><small>Chapitre ${ch.n} · ${esc(ch.region)}</small><b>${esc(q.title)}</b><small>${open ? pl(DIALOGUES[id].length, 'réplique') : 'Verrouillé'}</small></span>
        <span class="state">${open ? icon('play', 16) : icon('lock', 16)}</span></button>`;
    }).join('')}</div></section>`;
};

V.quests = () => {
  const s = S(), all = C.allQuests(s);
  const groups = {};
  for (const q of all) { const open = L.chapterUnlocked(s, q.ch); if (!open) continue; (groups[q.cat] = groups[q.cat] || []).push(q); }
  const due = L.srsDue(s).length;
  return `<section class="page"><h1 class="display sm">Journal des quêtes</h1>
    <article class="quest"><span class="chip gold">${esc(QUEST_CATS.quotidienne)}</span><h3>Session du jour</h3><p>Réactivation, TOEIC, oral et bilan, en 20 minutes.</p>
      <dl class="meta"><div><dt>Durée</dt><dd>20 min</dd></div><div><dt>Compétences</dt><dd>Toutes</dd></div><div><dt>Récompense</dt><dd>30 XP + série</dd></div></dl>
      <p class="crit">${icon('target', 14)} Réussite : terminer la session.</p><button class="btn primary" data-act="daily">${dailyDone() ? 'Refaire' : 'Commencer'}</button></article>
    <article class="quest"><span class="chip">${esc(QUEST_CATS.revision)}</span><h3>Révisions</h3><p>${pl(due, 'élément dû', 'éléments dus')} + tes erreurs récentes.</p>
      <p class="crit">${icon('target', 14)} Objectif : retrouver sans aide ce que tu avais oublié.</p><a class="btn ghost" href="#/review">Ouvrir</a></article>
    <article class="quest"><span class="chip violet">${esc(QUEST_CATS.maitrise)}</span><h3>Quêtes de maîtrise</h3><p>Prouve que tu sais utiliser un temps sans aide (85 % requis). Dans l’Académie.</p><a class="btn ghost" href="#/academy">Ouvrir l’Académie</a></article>
    ${['principale', 'orale', 'toeic', 'secondaire'].map(cat => groups[cat] ? `<h2>${esc(QUEST_CATS[cat])}s</h2>` + groups[cat].map(q => questCardHTML(q, false)).join('') : '').join('')}
  </section>`;
};

V.learn = () => {
  const due = L.srsDue(S()).length;
  const tile = (r, ic, t, d) => `<a class="card tile big" href="#/${r}">${icon(ic, 26)}<b>${t}</b><small>${d}</small></a>`;
  return `<section class="page"><h1 class="display sm">Apprendre</h1>
    ${conversationLink()}<div class="grid2">
    ${tile('academy', 'learn', 'Académie des temps', '9 fiches complètes')}
    ${tile('review', 'repeat', 'Révisions', pl(due, 'élément dû', 'éléments dus'))}
    ${tile('oral', 'mic', 'Entraînement oral', 'Écouter, répéter, répondre')}
    ${tile('toeic', 'target', 'Progression TOEIC', 'Méthode, tests blancs, 7 parties')}
    ${tile('arene', 'sword', 'La Tour des examens', 'Tests blancs en combat')}
    ${tile('progres', 'chart', 'Mes progrès', 'Forces, difficultés, travail ciblé')}
    ${tile('metier', 'tree', 'Mon métier en anglais', 'CVC, VMC, BTP, data center')}
    ${tile('carnet', 'codex', 'Mon carnet', pl(S().carnet.length, 'mot noté', 'mots notés'))}
    ${tile('skills', 'tree', 'Arbre de compétences', '5 branches')}
    ${tile('stats', 'chart', 'Résultats et statistiques', 'Ton suivi')}
    ${tile('quests', 'map', 'Journal des quêtes', 'Toutes tes missions')}
    ${tile('codex', 'codex', 'Codex anglais', 'Dictionnaire et décodeur')}
  </div></section>`;
};

V.academy = () => `<section class="page"><h1 class="display sm">Académie des temps</h1>
  <p class="lead">Chaque fiche explique le temps en français, sa construction, ses pièges, et se termine par une mission orale et une quête de maîtrise.</p>
  <div class="list">${TENSES.map(t => { const st = L.tenseStatus(S(), t.id); return `<a class="list-item" href="#/tense/${t.id}"><span class="en">${esc(t.name)}</span><small>${esc(t.fr)}</small><span class="chip ${st.mastered ? 'green' : ''}">${esc(st.label)}</span></a>`; }).join('')}</div></section>`;

V.tense = id => { const t = TENSE_BY_ID[id]; return t ? `<section class="page"><a class="back" href="#/academy">${icon('back', 18)} Académie</a>${tenseHTML(t, { page: true })}</section>` : V.academy(); };

let codexState = { tab: 'dico', q: '', cat: '' };
V.codex = tab => { if (tab) codexState.tab = tab; return `<section class="page"><h1 class="display sm">Codex anglais</h1>${codexHTML(codexState.tab, codexState.q, codexState.cat)}</section>`; };

V.skills = () => {
  const s = S();
  const rec = { listening: ['toeic', 'Partie 2 à 4 du TOEIC'], reading: ['toeic', 'Parties 5 à 7 du TOEIC'], speaking: ['oral', 'Entraînement oral'], grammar: ['academy', 'Académie des temps'], reflexes: ['quests', 'Quêtes de construction de phrases'] };
  const steps = ['Découverte', 'En apprentissage', 'Consolidé', 'Solide'];
  return `<section class="page"><h1 class="display sm">Arbre de compétences</h1>
    <p class="lead">Chaque branche avance seulement avec tes vraies réponses. Les critères sont affichés : pas de niveau inventé.</p>
    ${L.SKILLS.map(k => { const st = L.skillStage(s.skills[k]), sk = s.skills[k]; return `<article class="card tree">
      <h3>${esc(L.SKILL_LABEL[k])}</h3>
      <ol class="tree-steps">${steps.map((l, i) => `<li class="${i <= st.stage ? 'on' : ''}">${esc(l)}</li>`).join('')}</ol>
      <p class="muted">${pl(sk.attempts, 'réponse')} · ${pl(sk.correct, 'réussie')} · réussite récente : ${st.acc != null ? st.acc + ' %' : '—'}</p>
      <p class="hint">${esc(st.rule)}</p>
      ${k === 'grammar' ? `<div class="tense-mini">${TENSES.map(t => `<a href="#/tense/${t.id}" class="chip as-btn ${L.tenseStatus(s, t.id).mastered ? 'green' : ''}">${esc(t.name)} · ${esc(L.tenseStatus(s, t.id).label)}</a>`).join('')}</div>` : ''}
      <a class="btn ghost" href="#/${rec[k][0]}">Mission conseillée : ${esc(rec[k][1])}</a></article>`; }).join('')}
  </section>`;
};

function evolutionCardHTML(s) {
  const m = masteryMetrics(s), cur = skinOf(s);
  const next = SKINS.find(k => !s.skins.owned.includes(k.id));
  const ready = SKINS.filter(k => L.skinState(s, k, m).ready);
  let body = '';
  if (ready.length) body = `<p class="ok-t">${icon('star', 16)} ${pl(ready.length, 'évolution prête', 'évolutions prêtes')} à débloquer : ${ready.map(k => esc(k.name)).join(', ')}.</p>`;
  else if (next) { const st = L.skinState(s, next, m); body = `<p>Prochaine évolution : <b>${esc(next.name)}</b></p>${bar(st.pct, 'gold')}<ul class="reqs">${st.reqs.map(r => `<li class="${r.ok ? 'ok' : ''}">${icon(r.ok ? 'check' : 'lock', 14)} ${esc(reqLabel(r))}${r.ok || r.t === 'boss' ? '' : ` <small>${r.cur}/${r.need}</small>`}</li>`).join('')}</ul>`; }
  else body = `<p>Toutes les évolutions sont débloquées.</p>`;
  return `<section class="card evolution"><div class="card-head"><h3>Évolution · ${esc(cur.name)}</h3><a href="#/appearance">Apparence</a></div>${body}</section>`;
}

/* Menu Apparence : prévisualiser, débloquer, équiper */
let skinPreview = null;
V.appearance = () => {
  const s = S(), m = masteryMetrics(s), p = heroPortrait(s.hero);
  const sel = SKIN_BY_ID[skinPreview] || skinOf(s), st = L.skinState(s, sel, m);
  const action = st.equipped ? `<button class="btn ghost" disabled>Équipée</button>`
    : st.owned ? `<button class="btn primary" data-act="skinEquip" data-id="${sel.id}">Équiper</button>`
    : st.ready ? `<button class="btn primary glow" data-act="skinUnlock" data-id="${sel.id}">${icon('star', 18)} Débloquer</button>`
    : `<button class="btn ghost" disabled>${icon('lock', 16)} Verrouillée</button>`;
  return `<section class="page appearance"><a class="back" href="#/hero">${icon('back', 18)} Héros</a><h1 class="display sm">Apparence</h1>
    <div class="skin-stage">
      <div class="scene skin-${sel.id}" style="--img:url(${p.img});--pos:${p.full}"></div><div class="skin-fx skin-${sel.id}"></div>
      <div class="skin-stage-info"><span class="chip ${st.owned ? 'gold' : ''}">Évolution ${sel.tier}/${SKINS.length}${st.owned ? '' : ' · aperçu'}</span><h2>${esc(sel.name)}</h2><p>${esc(sel.desc)}</p>${action}</div>
    </div>
    ${st.owned ? '' : `<section class="card"><h3>Conditions</h3><ul class="reqs">${st.reqs.map(r => `<li class="${r.ok ? 'ok' : ''}">${icon(r.ok ? 'check' : 'lock', 14)} ${esc(reqLabel(r))}${r.t === 'boss' ? '' : ` <small>${r.cur}/${r.need}</small>`}${r.mastery ? ' <span class="tag">anglais</span>' : ''}</li>`).join('')}</ul>
      <p class="hint">Les conditions marquées « anglais » se gagnent en progressant vraiment (temps maîtrisés, mots retenus, jauges, carnet) : l’XP seule ne suffit pas.</p></section>`}
    <div class="skin-list">${SKINS.map(k => { const ks = L.skinState(s, k, m); return `<button class="skin-card ${k.id === sel.id ? 'on' : ''} ${ks.owned ? 'owned' : ks.ready ? 'ready' : 'locked'}" data-act="skinPreview" data-id="${k.id}" aria-pressed="${k.id === sel.id}">
      <span class="skin-thumb"><span class="scene skin-${k.id}" style="--img:url(${p.img});--pos:${p.face}"></span><span class="skin-fx skin-${k.id}"></span></span>
      <b>${esc(k.name)}</b><small>${ks.equipped ? 'Équipée' : ks.owned ? 'Débloquée' : ks.ready ? 'Prête à débloquer' : ks.pct + ' %'}</small></button>`; }).join('')}</div>
  </section>`;
};

V.hero = () => {
  const s = S(), h = s.hero, c = CLASS_INFO[h.cls], lvl = L.levelInfo(s.xp), ch = C.currentChapter(s), p = heroPortrait(h);
  const eq = s.inventory.equipped, aura = COSMETICS.find(x => x.id === eq.aura), form = eq.form === 'form-lantern';
  return `<section class="screen hero-screen">
    <div class="scene tall skin-${skinOf(s).id} ${aura || form ? 'aura' : ''}" style="--img:url(${p.img});--pos:${p.full};--glow:${form ? '#FFD166' : aura ? aura.color : c.color}"></div>
    <div class="skin-fx skin-${skinOf(s).id}" aria-hidden="true"></div>
    <div class="hero-head"><a class="back glass" href="#/home">${icon('back', 18)} Accueil</a><a href="#/profile" class="icon-btn glass" aria-label="Profil et paramètres">${icon('gear', 20)}</a></div>
    <div class="hero-id">
      <span class="power" style="--cc:${c.color}">${esc(c.name)} · ${tierOf(lvl.level)} · niveau ${lvl.level}</span>
      <h1 class="logo md">${esc(h.name)}</h1>
      <p class="muted-2">Pouvoir : ${esc(c.power)}</p>
    </div>
  </section>
  <section class="page below">
    <div class="card"><div class="row"><span>Niveau ${lvl.level}</span><b>${lvl.into} / ${lvl.need} XP</b></div>${bar(lvl.pct, 'gold')}
      <div class="row"><span>Chapitre</span><b>${ch.n} · ${esc(ch.title)}</b></div><div class="row"><span>Meilleure série</span><b>${pl(s.streak.best || 0, 'jour')}</b></div></div>
    ${evolutionCardHTML(s)}
    <h2>Rangs</h2>
    <div class="tiers">${TIERS.map(([n, name]) => `<div class="tier ${lvl.level >= n ? 'on' : ''}">${heroMedal(h, lvl.level >= n ? eq : {}, 64, COSMETICS)}<b>${name}</b><small>Niveau ${n}+</small></div>`).join('')}</div>
    <p class="hint">Le niveau du héros récompense ta participation. Il ne mesure pas ton anglais : pour ça, regarde l’arbre de compétences.</p>
    <h2>Badges</h2><div class="badges">${Object.entries(BADGES).map(([k, v]) => `<span class="badge ${s.badges.includes(k) ? 'on' : ''}">${icon(s.badges.includes(k) ? 'star' : 'lock', 16)} ${esc(v)}</span>`).join('')}</div>
    <div class="actions"><a class="btn primary" href="#/appearance">${icon('star', 18)} Apparence</a><a class="btn ghost" href="#/inventory">${icon('bag', 18)} Inventaire</a><a class="btn ghost" href="#/skills">${icon('tree', 18)} Compétences</a><button class="btn ghost" data-act="go" data-r="create">Changer de héros</button></div>
  </section>`;
};

V.inventory = () => {
  const s = S(), inv = s.inventory;
  const kinds = { outfit: 'Tenues', aura: 'Auras', companion: 'Compagnons', form: 'Formes évoluées' };
  return `<section class="page"><a class="back" href="#/hero">${icon('back', 18)} Héros</a><h1 class="display sm">Inventaire</h1>
    <div class="center">${heroMedal(s.hero, inv.equipped, 140, COSMETICS, skinOf(s))}</div>
    ${Object.entries(kinds).map(([k, label]) => `<h2>${label}</h2><div class="list">${COSMETICS.filter(c => c.kind === k).map(c => {
      const has = inv.owned.includes(c.id) || c.id === 'outfit-start', on = inv.equipped[k] === c.id;
      return `<div class="list-item inv ${has ? '' : 'locked'}"><span>${esc(c.name)}</span><small>${has ? (on ? 'Équipé' : 'Disponible') : 'À débloquer : ' + esc(c.unlock)}</small>
        ${has ? `<button class="btn ${on ? 'ghost' : 'primary'} sm" data-act="equip" data-kind="${k}" data-id="${c.id}">${on ? (k === 'outfit' ? 'Porté' : 'Retirer') : 'Équiper'}</button>` : icon('lock', 18)}</div>`;
    }).join('')}</div>`).join('')}
    <p class="hint">Ces objets sont purement visuels : auras et formes changent le halo de ton portrait, les compagnons s’affichent à côté. Ils ne remplacent jamais une compétence. Les tenues n’ont pas encore d’illustration propre.</p></section>`;
};

V.stats = () => {
  const s = S();
  const days = Array.from({ length: 14 }, (_, k) => L.addDays(L.today(), k - 13));
  const max = Math.max(20, ...days.map(d => (s.days[d] || {}).mins || 0));
  const totalMin = Object.values(s.days).reduce((a, v) => a + (v.mins || 0), 0);
  return `<section class="page"><h1 class="display sm">Résultats et statistiques</h1>
    <section class="card"><h3>Temps d’entraînement (14 derniers jours)</h3>
      <div class="chart" role="img" aria-label="Minutes par jour sur 14 jours">${days.map(d => { const m = (s.days[d] || {}).mins || 0; return `<div class="col"><span style="height:${(m / max) * 100}%" class="${(s.days[d] || {}).done ? 'done' : ''}"></span><small>${d.slice(8)}</small></div>`; }).join('')}</div>
      <p class="muted">Total : ${Math.floor(totalMin / 60)} h ${totalMin % 60} min · ${pl(s.sessions.length, 'session complète', 'sessions complètes')} · objectif : ${s.settings.weeklyGoal} par semaine</p></section>
    <section class="card"><h3>Réussite par compétence</h3>${L.SKILLS.map(k => { const sk = s.skills[k]; return `<div class="row"><span>${esc(L.SKILL_LABEL[k])}</span><b>${sk.attempts ? Math.round((sk.correct / sk.attempts) * 100) + ' %' : '—'}</b><small>${sk.attempts} rép.</small></div>`; }).join('')}</section>
    <section class="card"><h3>Vocabulaire</h3><div class="row"><span>Mots et verbes suivis</span><b>${Object.keys(s.srs).length}</b></div><div class="row"><span>Retenus (révisés avec succès plusieurs fois)</span><b>${L.srsRetained(s)}</b></div></section>
    <section class="card"><h3>Erreurs récurrentes</h3>${topErrors(6).map(([t, n]) => `<a class="row link" href="${tagLink(t)}"><span>${esc(tagLabel(t))}</span><b>${n}</b></a>`).join('') || '<p class="muted">Pas encore assez de données.</p>'}</section>
    <section class="card"><h3>Dernières erreurs</h3>${s.errors.slice(-6).reverse().map(e => `<div class="err"><p>${esc(e.q)}</p><p>Ta réponse : <span class="ko-t">${esc(e.given)}</span> · attendu : <b class="en">${esc(e.expected)}</b></p></div>`).join('') || '<p class="muted">Aucune erreur enregistrée.</p>'}</section>
  </section>`;
};

/* Méthode en 4 semaines : cours → carnet → entraînement + test blanc → points faibles → tests blancs réguliers */
const SPRINT = {
  1: ['Semaine 1 · Le cours', 'Toutes les fiches : temps, verbes, prépositions, règles de grammaire. 1 à 2 h par jour si tu peux. Note chaque mot inconnu dans ton carnet.'],
  2: ['Semaine 2 · Entraînement quotidien', 'Écoute et lecture tous les jours. En fin de semaine : un test blanc.'],
  3: ['Semaine 3 · Tes points faibles', 'Analyse ton test blanc et enchaîne les questions des parties où tu as perdu le plus de points. En fin de semaine : un mini-test.'],
  4: ['Semaine 4 · Tests blancs', '3 à 4 tests blancs, puis un par jour les derniers jours. Analyse chaque erreur.']
};
function planHTML(s) {
  const mastered = TENSES.filter(t => s.tenses[t.id] && s.tenses[t.id].mastered).length;
  const n = s.carnet.length, goal = L.carnetGoal(n);
  const blancs = s.toeic.tests.filter(t => t.kind === 'blanc').length;
  const week = s.toeic.tests.filter(t => t.d >= L.addDays(L.today(), -6)).length;
  const last = s.toeic.tests[s.toeic.tests.length - 1];
  const lost = last ? L.mostLostPart(last.parts) : null;
  const step = (done, title, text, actions) => `<div class="plan-step ${done ? 'done' : ''}"><span class="plan-dot">${done ? icon('check', 14) : ''}</span><div><b>${title}</b><p>${text}</p>${actions ? `<div class="plan-actions">${actions}</div>` : ''}</div></div>`;
  return `<section class="card plan"><h3>Ta méthode en 5 étapes</h3>
    ${step(mastered >= 5, '1 · Le cours', `Temps, verbes, prépositions, grammaire. ${mastered}/${TENSES.length} temps maîtrisés.`, `<a class="btn ghost sm" href="#/academy">Académie des temps</a><button class="btn ghost sm" data-act="openPrep">Fiche prépositions</button><button class="btn ghost sm" data-act="prepRun">S’entraîner aux prépositions</button>`)}
    ${step(n >= 100, '2 · Ton carnet de vocabulaire', `Chaque mot inconnu, noté sans exception. ${n}/${goal} mots.`, `<a class="btn ghost sm" href="#/carnet">Ouvrir mon carnet</a>`)}
    ${step(blancs >= 1, '3 · Entraînement + test blanc', `Écoute et lecture chaque jour, puis un test blanc. ${pl(blancs, 'test blanc fait', 'tests blancs faits')}.`, `<button class="btn ghost sm" data-act="toeicTest" data-k="blanc">Lancer un test blanc</button>`)}
    ${step((s.toeic.drills || 0) >= 3, '4 · Cibler tes points faibles', lost ? `Dernier test : tu as perdu le plus de points en ${esc(PARTS[lost.part].name)}.` : 'Après un test, l’analyse te dit quelle partie travailler.', lost ? `<button class="btn ghost sm" data-act="drill" data-p="${lost.part}">Enchaîner ces questions</button>` : '')}
    ${step(week >= 3, '5 · Tests blancs réguliers', `${pl(week, 'test', 'tests')} ces 7 derniers jours. Objectif avant l’examen : 3 à 4 par semaine, puis un par jour.`, '')}
  </section>`;
}
function examHTML(s) {
  const p = L.examPlan(s.settings.examDate);
  let body = '';
  if (!p) body = `<p>Indique la date de ton TOEIC : l’appli te proposera un sprint de 4 semaines avant l’examen.</p>`;
  else if (p.phase === 'passe') body = `<p>La date indiquée est passée. Mets à jour ta prochaine date d’examen.</p>`;
  else if (p.phase === 'long') body = `<p><b>J-${p.days}</b>. Pour l’instant : session du jour, carnet et une partie TOEIC par jour. Ton sprint de 4 semaines commencera le <b>${esc(p.sprintStart.split('-').reverse().join('/'))}</b>.</p>`;
  else { const [t, d] = SPRINT[p.week]; body = `<p><b>J-${p.days} · ${esc(t)}</b></p><p>${esc(d)}</p>`; }
  return `<section class="card exam"><h3>${icon('clock', 18)} Ton examen</h3>${body}
    <div class="exam-row"><label class="field"><span>Date du TOEIC</span><input id="examDate" type="date" value="${esc(s.settings.examDate || '')}"></label><button class="btn ghost sm" data-act="examSave">Enregistrer</button></div></section>`;
}
V.toeic = () => {
  const s = S(), w = L.weakestPart(s, PART_IDS);
  return `<section class="page"><h1 class="display sm">Progression TOEIC</h1>
    <div class="notice">Les questions sont des entraînements originaux au format du TOEIC Listening & Reading, pas des questions officielles. Lingua Quest ne calcule pas de score TOEIC : seul le test officiel en donne un. Tu vois ici ta réussite réelle par partie.</div>
    <a class="card arena-link" href="#/arene">${icon('sword', 22)}<div><b>La Tour des examens</b><small>Tests blancs en combat · étage ${arenaFloor(s)}/${ARENA.length}</small></div>${icon('chevron', 18)}</a>
    ${readinessHTML(s)}
    ${examHTML(s)}
    ${planHTML(s)}
    <section class="card">${PART_IDS.map(p => { const st = s.toeic.parts[p]; return `<div class="part-row"><div><b>${esc(PARTS[p].name)}</b><small>${st ? st.correct + '/' + st.attempts + ' · récent ' + L.accuracy(st.recent) + ' %' : 'Pas encore travaillée'}</small>${bar(st ? L.accuracy(st.recent) : 0, PARTS[p].skill === 'listening' ? 'blue' : 'violet')}</div><button class="btn ghost sm" data-act="toeicPart" data-p="${p}">S’entraîner</button></div>`; }).join('')}</section>
    <p>Partie à travailler en priorité : <b>${esc(PARTS[w].name)}</b></p>
    <article class="card"><h3>Tests chronométrés</h3><p>Après chaque test : analyse de la partie où tu as perdu le plus de points, et un bouton pour enchaîner ces questions.</p>
      <button class="btn primary" data-act="toeicTest" data-k="blanc">${icon('clock', 18)} Test blanc · ${TESTS.blanc.info}</button>
      <button class="btn ghost" data-act="toeicTest" data-k="mini">Mini-test · ${TESTS.mini.info}</button>
      <p class="hint">Un vrai TOEIC fait 200 questions en 2 heures. Les tests d’ici sont plus courts : pour la dernière semaine, ajoute un test officiel d’entraînement.</p></article>
    <section class="card"><h3>Historique des tests</h3>${s.toeic.tests.slice(-8).reverse().map(t => { const lp = L.mostLostPart(t.parts); return `<div class="row"><span>${esc(t.d)} · ${t.kind === 'blanc' ? 'Test blanc' : t.kind === 'mini' ? 'Mini-test' : 'Boss'}</span><b>${t.ok}/${t.total}</b><small>${lp ? 'à travailler : partie ' + lp.part : Math.floor(t.seconds / 60) + ' min'}</small></div>`; }).join('') || '<p class="muted">Aucun test pour l’instant.</p>'}</section>
  </section>`;
};

/* ---------- Mes progrès : progression réelle, domaines, forces, difficultés ---------- */
function notionRow(x, btn) {
  const inf = C.notionInfo(x.key);
  return `<div class="notion"><div><b>${esc(inf.label)}</b><small>${esc(C.DOMAINS[inf.domain])} · ${x.acc} % sur tes ${Math.min(20, x.n)} dernières réponses</small>${bar(x.acc, x.acc >= 80 ? 'green' : x.acc >= 60 ? 'gold' : 'danger')}</div>${btn ? `<button class="btn ghost sm" data-act="notionRun" data-k="${esc(x.key)}">Travailler</button>` : ''}</div>`;
}
V.progres = () => {
  const s = S(), stats = L.notionStats(s);
  const dom = {};
  for (const x of stats) { const d = C.notionInfo(x.key).domain; dom[d] = dom[d] || [0, 0]; const r = s.notions[x.key].recent; dom[d][0] += r.reduce((a, b) => a + b, 0); dom[d][1] += r.length; }
  const weak = L.weakNotions(s, 4), strong = L.strongNotions(s, 4);
  const untried = C.targetNotions(s, 6).filter(k => !stats.some(x => x.key === k && x.enough));
  const dueAll = L.srsDue(s).filter(id => C.srsKnown(s, id));
  const dueQ = dueAll.filter(id => id.startsWith('q:')).length;
  const tm = TENSES.filter(t => s.tenses[t.id] && s.tenses[t.id].mastered).length;
  const r = L.toeicReadiness(s), t = L.talkLevel(s, TENSES.length);
  const recentAcc = L.accuracy(s.recent);
  return `<section class="page"><h1 class="display sm">Mes progrès</h1>
    <p class="lead">L’XP récompense l’effort. Ta progression en anglais se mesure ici, sur tes vraies réponses.</p>
    <section class="card"><h3>Progression réelle</h3>
      <div class="row"><span>Réussite sur tes 40 dernières réponses</span><b>${recentAcc === null ? '—' : recentAcc + ' %'}</b></div>
      <div class="row"><span>Temps maîtrisés (85 % sans aide)</span><b>${tm}/${TENSES.length}</b></div>
      <div class="row"><span>Mots et verbes retenus</span><b>${L.srsRetained(s)}</b></div>
      <div class="row"><span>Prêt pour le TOEIC</span><b>${r.pct} %</b></div>
      <div class="row"><span>Niveau de discussion</span><b>${esc(t.cefr)} · ${esc(t.name)}</b></div>
      <div class="row muted"><span>XP (effort, à part)</span><b>${s.xp}</b></div></section>
    <section class="card"><h3>Par domaine</h3>${Object.entries(C.DOMAINS).map(([k, label]) => { const d = dom[k]; const acc = d && d[1] ? Math.round((d[0] / d[1]) * 100) : null; return `<div class="row"><span>${esc(label)}</span><b>${acc === null ? 'pas encore travaillé' : acc + ' %'}</b></div>${acc === null ? '' : bar(acc, acc >= 80 ? 'green' : acc >= 60 ? 'gold' : 'danger')}`; }).join('')}</section>
    <article class="card targeted"><h3>Entraînement ciblé</h3><p>Une séance construite sur tes difficultés réelles : ${C.targetNotions(s, 3).map(k => '<b>' + esc(C.notionInfo(k).label) + '</b>').join(', ')}${dueQ ? `, puis ${pl(dueQ, 'exercice raté', 'exercices ratés')} à revoir` : ''}.</p>
      <button class="btn primary" data-act="targeted">${icon('target', 18)} Lancer l’entraînement ciblé</button></article>
    <section class="card"><h3>Tes difficultés</h3>${weak.map(x => notionRow(x, true)).join('') || '<p class="muted">Aucune notion sous 75 % pour l’instant (il faut au moins 4 réponses sur une notion).</p>'}</section>
    <section class="card"><h3>Tes points forts</h3>${strong.map(x => notionRow(x, false)).join('') || '<p class="muted">Pas encore de notion à 80 % ou plus sur au moins 4 réponses.</p>'}</section>
    ${untried.length ? `<section class="card"><h3>À travailler ensuite</h3><p class="hint">Pas encore assez de réponses pour juger :</p>${untried.map(k => `<div class="notion"><div><b>${esc(C.notionInfo(k).label)}</b><small>${esc(C.DOMAINS[C.notionInfo(k).domain])}</small></div><button class="btn ghost sm" data-act="notionRun" data-k="${esc(k)}">Essayer</button></div>`).join('')}</section>` : ''}
    <section class="card"><h3>Révisions espacées</h3><div class="row"><span>Dues aujourd’hui</span><b>${dueAll.length}</b></div><div class="row"><span>dont exercices ratés à revoir</span><b>${dueQ}</b></div>
      <button class="btn ghost" data-act="reviewRun">${icon('repeat', 18)} Réviser maintenant</button></section>
  </section>`;
};

V.metier = () => {
  const s = S();
  return `<section class="page"><h1 class="display sm">Mon métier en anglais</h1>
    <p class="lead">Le vocabulaire de ton terrain : CVC, VMC, chantier et data center. Chaque séance t’apprend jusqu’à 6 nouveaux mots puis te teste dans les deux sens.</p>
    ${C.METIER_CATS.map(cat => { const words = C.metierWords(cat), seen = words.filter(v => s.srs['v:' + v.id]).length; return `<section class="card"><div class="card-head"><h3>${esc(CATEGORIES[cat].replace('Métier · ', ''))}</h3><small>${seen}/${words.length} mots vus</small></div>${bar(Math.round((seen / words.length) * 100), 'violet')}
      <button class="btn primary" data-act="metierRun" data-c="${cat}">${seen < words.length ? 'Apprendre et s’entraîner' : 'S’entraîner'}</button>
      <details class="alt"><summary>Voir les ${words.length} mots</summary><div class="list">${words.map(v => `<button class="list-item" data-act="word" data-id="${v.id}"><span class="en">${esc(v.en)}</span><small>${esc(v.senses[0][0])}</small></button>`).join('')}</div></details></section>`; }).join('')}
  </section>`;
};

V.arene = () => {
  const s = S(), cur = arenaFloor(s), goal = s.settings.toeicGoal;
  const f = ARENA[cur - 1], pass = L.arenaPass(cur, goal, ARENA.length), needed = Math.ceil(ARENA_QUESTIONS * pass);
  const conquered = s.arena.beaten.includes(ARENA.length);
  return `<section class="page arena"><h1 class="display sm">La Tour des examens</h1>
    <p class="lead">Chaque étage est un test blanc en direct : chaque bonne réponse frappe l’Ombre. Atteins le seuil et elle tombe, l’étage suivant s’ouvre. Les questions deviennent plus difficiles à chaque étage.</p>
    <article class="arena-boss" style="--img:url(${BOSS_ART[f.boss]})">
      <div class="arena-info"><span class="chip ${conquered ? 'gold' : 'red'}">Étage ${cur}/${ARENA.length} · ${esc(f.level)}</span>
        <h2>${esc(f.name)}</h2>
        <ul class="arena-stats"><li><b>${ARENA_QUESTIONS}</b><small>questions</small></li><li><b>${Math.round(f.seconds / 60)} min</b><small>chrono</small></li><li><b>${needed}</b><small>coups pour vaincre</small></li></ul>
        <p class="hint">Seuil : ${Math.round(pass * 100)} % de bonnes réponses. ${ARENA_QUESTIONS - needed + 1} erreurs et l’Ombre gagne. Questions dans l’ordre du vrai test : écoute, puis lecture.</p>
        <button class="btn danger big glow-red" data-act="arena" data-n="${cur}">${icon('sword', 18)} ${s.arena.beaten.includes(cur) ? 'Rejouer le combat' : 'Affronter'}</button></div>
    </article>
    <section class="card"><h3>Les étages</h3><div class="floors">${ARENA.slice().reverse().map(x => {
      const beaten = s.arena.beaten.includes(x.floor), open = x.floor <= cur, best = s.arena.best[x.floor];
      return `<div class="floor ${beaten ? 'beaten' : open ? 'open' : 'locked'} ${x.floor === cur ? 'current' : ''}"><span class="fnum">${x.floor}</span><div><b>${esc(x.name)}</b><small>${esc(x.level)} · seuil ${Math.round(L.arenaPass(x.floor, goal, ARENA.length) * 100)} %${best !== undefined ? ' · meilleur : ' + best + ' %' : ''}</small></div>${open ? `<button class="btn ${beaten ? 'ghost' : 'primary'} sm" data-act="arena" data-n="${x.floor}">${beaten ? 'Rejouer' : 'Combattre'}</button>` : icon('lock', 18)}</div>`;
    }).join('')}</div>
      <p class="hint">Tu as commencé à l’étage ${Math.min(L.arenaStart(s), ARENA.length)}, d’après ton niveau. Le dernier seuil suit ton objectif (${esc(String(goal))} → ${Math.round(L.arenaPass(ARENA.length, goal, ARENA.length) * 100)} %). Chaque combat compte comme un test blanc dans ta jauge « Prêt pour le TOEIC ».</p></section>
    <p class="hint">Questions originales au format du TOEIC (${C.TOEIC_COUNT} au total) : certaines reviennent d’un test à l’autre. Un vrai TOEIC fait 200 questions en 2 heures, et seul le test officiel donne un score.</p>
  </section>`;
};

V.carnet = () => {
  const s = S(), n = s.carnet.length, goal = L.carnetGoal(n);
  const due = L.srsDue(s).filter(id => id.startsWith('c:')).length;
  const list = s.carnet.slice().reverse();
  return `<section class="page"><h1 class="display sm">Mon carnet</h1>
    <p class="lead">Chaque mot que tu ne connais pas, tu le notes. Sans exception : ne te dis jamais « je le retiendrai ». Touche un mot dans n’importe quelle phrase du jeu, ou ajoute-le ici.</p>
    <section class="card"><div class="row"><span>Mots notés</span><b>${n} / ${goal}</b></div>${bar(Math.round((n / goal) * 100), 'violet')}
      <p class="hint">Objectifs : 100, puis 200, puis 300 mots. Un badge à chaque palier.</p>
      <button class="btn primary" data-act="carnetRun" ${n ? '' : 'disabled'}>${icon('repeat', 18)} Réviser mon carnet${due ? ' · ' + pl(due, 'mot dû', 'mots dus') : ''}</button></section>
    <section class="card"><h3>Ajouter un mot</h3>
      <label class="field"><span>Mot ou expression en anglais</span><input id="cEn" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
      <label class="field"><span>Traduction</span><input id="cFr" autocomplete="off"></label>
      <button class="btn ghost" data-act="carnetForm">${icon('plus', 18)} Noter</button></section>
    <section class="card"><h3>${pl(n, 'mot', 'mots')}</h3>${list.map(c => `<div class="carnet-row"><button class="mini" data-act="say" data-t="${esc(c.en)}" aria-label="Écouter">${icon('speaker', 14)}</button><div><b class="en">${esc(c.en)}</b><small>${esc(c.fr || 'traduction à compléter')}</small></div><button class="mini" data-act="carnetDel" data-id="${esc(c.id)}" aria-label="Retirer ${esc(c.en)}">${icon('x', 14)}</button></div>`).join('') || '<p class="muted">Ton carnet est vide. Touche un mot inconnu dans une phrase pour le noter.</p>'}</section>
  </section>`;
};

function voiceStatusRows() {
  const m = voiceMode();
  if (m === 'navigateur') return `<p class="hint">Voix ElevenLabs : pas configurée. <a href="#/profile">Profil → Voix ElevenLabs</a>.</p>`;
  if (m === 'secours') return `<div class="notice">Serveur voix indisponible pour l’instant (${esc(SERVER_ERRORS[lastServerError] || lastServerError)}). La voix du navigateur prend le relais.</div>`;
  return '';
}

async function showInputTest(b) {
  const out = document.getElementById('inputMessage');
  const level = document.getElementById('inputLevel');
  if (b.dataset.busy) { stopListening(); return; }
  b.dataset.busy = '1';
  const old = b.innerHTML;
  b.textContent = 'Arrêter le test';
  out.textContent = 'Ouverture du micro…';
  let active = false;
  try {
    const peak = await testInput(value => {
      if (!active) {
        active = true;
        out.textContent = 'Parle pendant quatre secondes. Regarde si la barre bouge.';
        level.hidden = false;
      }
      level.value = value;
    });
    out.textContent = peak > 0.003
      ? 'Du son arrive au micro. Essaie une phrase. Si les mots restent absents, utilise la dictée du clavier en anglais ou teste le jeu dans Safari.'
      : 'Signal faible ou absent. Vérifie le micro autorisé, les écouteurs connectés et réessaie.';
  } catch (e) {
    out.textContent = e.message === 'aborted' ? 'Test arrêté.' : STT_ERRORS[e.message] || 'Test indisponible sur cet appareil.';
  } finally {
    delete b.dataset.busy;
    b.innerHTML = old;
    level.hidden = true;
  }
}

V.oral = () => {
  const tts = ttsAvailable(), stt = sttAvailable();
  return `<section class="page"><h1 class="display sm">Entraînement oral</h1>
    ${conversationLink()}
    ${talkHTML(S())}
    <section class="card"><h3>Sur cet appareil</h3>
      ${voiceStatusRows()}
      <div class="row"><span>Écoute des phrases</span><b class="${tts ? 'ok-t' : 'ko-t'}">${tts ? (voiceMode() === 'elevenlabs' ? 'Voix ElevenLabs' : 'Voix du navigateur' + (voiceCount() ? ' · ' + pl(voiceCount(), 'voix anglaise', 'voix anglaises') : '')) : 'Indisponible'}</b></div>
      <div class="row"><span>Micro (reconnaissance vocale)</span><b class="${stt ? 'ok-t' : 'ko-t'}">${stt ? (micByServer() ? 'ElevenLabs' : 'Navigateur') : 'Indisponible : mode texte'}</b></div>
      <p class="hint">La reconnaissance vocale vérifie les mots compris. Elle n’analyse pas ton accent : Lingua Quest ne prétend pas le noter. ${stt ? '' : 'Sur iPhone, elle peut ne pas marcher dans l’appli installée : essaie dans Safari.'}</p>
      <button class="btn ghost" data-act="testInput">${icon('mic', 18)} Tester le micro · 4 s</button>
      <progress id="inputLevel" max="1" value="0" hidden aria-label="Signal du micro"></progress>
      <p role="status" id="inputMessage" class="hint">Le test mesure le niveau sonore sur cet appareil. Rien n’est enregistré ni envoyé.</p>
      ${tts ? `<button class="btn ghost" data-act="testVoice">${icon('speaker', 18)} Tester le son</button>` : ''}
      <p class="hint">${esc(SOUND_HELP)}</p></section>
    <article class="card"><h3>Séance orale</h3><p>6 exercices : écouter, répéter, construire une phrase, répondre librement.</p><button class="btn primary" data-act="oralRun">${icon('mic', 18)} Commencer</button></article>
    <h2>Missions orales des temps</h2><div class="list">${TENSES.map(t => `<button class="list-item" data-act="tenseOral" data-id="${t.id}"><span class="en">${esc(t.name)}</span><small>${esc(t.oral.prompt)}</small></button>`).join('')}</div></section>`;
};

V.review = () => {
  const s = S(), due = L.srsDue(s);
  const items = Object.entries(s.srs).sort((a, b) => (a[1].due < b[1].due ? -1 : 1));
  const name = id => id.startsWith('v:') ? (VOCAB_BY_ID[id.slice(2)] || {}).en : id.startsWith('c:') ? (s.carnet.find(c => c.id === id.slice(2)) || {}).en : id.startsWith('q:') ? 'Exercice raté · ' + ((C.ITEMS[id.slice(2)] || {}).prompt || '').slice(0, 48) : (C.IRR_BY_ID[id.slice(2)] || {}).inf;
  return `<section class="page"><h1 class="display sm">Révisions</h1>
    <p class="lead">Révision espacée : un mot réussi revient de plus en plus tard (1, 3, 7, 14, 30 jours…). Un mot raté revient dès le lendemain.</p>
    <article class="card"><h3>${pl(due.length, 'élément dû', 'éléments dus')} aujourd’hui</h3><p>Mots, verbes, et chaque exercice raté : il revient le lendemain, puis à 3, 7, 14 jours… tant que tu ne le réussis pas.</p><button class="btn primary" data-act="reviewRun">${icon('repeat', 18)} Réviser</button></article>
    <article class="card"><h3>Verbes irréguliers</h3><p>Ajoute 5 verbes à ta liste de révision.</p><button class="btn ghost" data-act="addIrr">${icon('plus', 18)} Ajouter 5 verbes</button></article>
    <section class="card"><h3>Ta liste (${items.length})</h3>${items.slice(0, 60).map(([id, e]) => `<div class="row"><span class="en">${esc(name(id) || id)}</span><small>${e.due <= L.today() ? 'à revoir' : 'le ' + esc(e.due.slice(8) + '/' + e.due.slice(5, 7))}</small><b>${'●'.repeat(Math.min(6, e.box))}${'○'.repeat(Math.max(0, 6 - e.box))}</b></div>`).join('') || '<p class="muted">Ta liste est vide : elle se remplit avec les mots des quêtes et ceux que tu ajoutes depuis le Codex.</p>'}</section></section>`;
};

V.profile = () => {
  const s = S(), st = s.settings;
  const seg = (key, opts) => `<div class="seg">${opts.map(([v, l]) => `<button class="${String(st[key]) === String(v) ? 'on' : ''}" data-act="set" data-k="${key}" data-v="${v}">${l}</button>`).join('')}</div>`;
  return `<section class="page"><h1 class="display sm">Profil et paramètres</h1>
    <section class="card"><h3>Affichage</h3><p class="label">Thème</p>${seg('theme', [['dark', 'Sombre'], ['light', 'Clair'], ['auto', 'Automatique']])}
      <p class="label">Aide en français</p>${seg('fr', [['beaucoup', 'Beaucoup'], ['moyen', 'Sur demande'], ['peu', 'Peu']])}
      <p class="hint">« Beaucoup » affiche la traduction des dialogues. Réduis-la quand tu te sens prêt : plus d’anglais, plus de progrès.</p></section>
    <section class="card"><h3>Son</h3><p class="label">Vitesse de la voix</p>${seg('rate', [['0.75', 'Lente'], ['0.9', 'Normale'], ['1', 'Rapide']])}
      <p class="label">Bruitages</p>${seg('sound', [['true', 'Activés'], ['false', 'Coupés']])}
      <button class="btn ghost" data-act="testVoice">${icon('speaker', 18)} Tester le son</button><p class="hint">${esc(SOUND_HELP)}</p></section>
    <section class="card" id="voix"><h3>Voix ElevenLabs</h3>
      <p>Avec ton serveur Cloudflare, l’écoute et le micro passent par ElevenLabs : vraies voix américaine et britannique, et micro qui marche aussi dans l’appli installée sur iPhone. Sans serveur, l’appli utilise la voix du navigateur.</p>
      <label class="field"><span>Adresse du serveur</span><input id="voiceUrl" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://lingua-quest-voix.….workers.dev" value="${esc(st.voiceUrl)}"></label>
      <label class="field"><span>Code secret</span><input id="voiceCode" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(st.voiceCode)}"></label>
      <p class="hint" id="voiceMsg">${st.voiceUrl ? (voiceMode() === 'elevenlabs' ? 'Configuré.' : esc(SERVER_ERRORS[lastServerError] || 'Serveur momentanément indisponible.')) : 'Pas encore configuré.'} Le code n’est jamais inclus dans la sauvegarde exportée.</p>
      <button class="btn primary" data-act="voiceSave">Tester et enregistrer</button>
      ${st.voiceUrl ? `<button class="btn ghost" data-act="voiceTry">${icon('speaker', 18)} Écouter une phrase</button><button class="btn ghost" data-act="voiceForget">Retirer le serveur</button>` : ''}</section>
    <section class="card"><h3>Parcours</h3><p class="label">Difficulté actuelle (elle s’adapte aussi toute seule)</p><div class="seg">${[1, 2, 3].map(n => `<button class="${s.difficulty === n ? 'on' : ''}" data-act="setDiff" data-v="${n}">${DIFF[n]}</button>`).join('')}</div>
      <p class="label">Objectif de sessions par semaine</p>${seg('weeklyGoal', [[3, '3'], [5, '5'], [7, '7']])}
      <button class="btn ghost" data-act="go" data-r="placement">Refaire l’évaluation initiale</button></section>
    <section class="card"><h3>Sauvegarde</h3><p>Tes données restent dans ce téléphone. Exporte-les régulièrement pour ne rien perdre.</p>
      ${lockSave ? `<div class="notice">Des données illisibles ont été mises de côté. Exporte-les avant de continuer.</div><button class="btn ghost" data-act="exportBad">Exporter les données illisibles</button>` : ''}
      <button class="btn primary" data-act="export">Télécharger ma sauvegarde</button>
      <label class="btn ghost file">Importer une sauvegarde<input type="file" accept="application/json,.json" data-act="importFile" hidden></label>
      <button class="btn danger" data-act="reset">Tout effacer</button></section>
    <section class="card"><h3>Ce qui fonctionne vraiment</h3><ul class="honest">
      <li>Exercices, corrections, XP, niveaux, boss, révisions espacées, sauvegarde locale : opérationnels.</li>
      <li>Écoute : ${voiceMode() === 'elevenlabs' ? 'voix ElevenLabs par ton serveur' : 'voix de synthèse du navigateur (' + (ttsAvailable() ? 'disponible ici' : 'indisponible ici, mode texte') + ')'}.</li>
      <li>Micro : ${voiceMode() === 'elevenlabs' ? 'transcription ElevenLabs' : 'reconnaissance vocale du navigateur (' + (sttAvailable() ? 'disponible ici' : 'indisponible ici, mode texte') + ')'}, qui vérifie les mots, pas l’accent.</li>
      <li>Pas de compte ni de synchronisation en ligne dans cette version.</li>
      <li>Pas de score TOEIC estimé : seulement ta réussite réelle par partie.</li></ul></section></section>`;
};

/* ---------- Routeur ---------- */
const NAV = [['home', 'home', 'Accueil'], ['world', 'map', 'Monde'], ['learn', 'learn', 'Apprendre'], ['codex', 'codex', 'Codex'], ['hero', 'user', 'Héros']];
const FULL = ['conversation', 'welcome', 'create', 'home', 'world', 'chapter', 'hero'];
const NAV_OF = { parcours: 'home', chapter: 'world', quests: 'learn', academy: 'learn', tense: 'learn', skills: 'learn', stats: 'learn', toeic: 'learn', oral: 'learn', review: 'learn', carnet: 'learn', metier: 'learn', progres: 'learn', arene: 'learn', inventory: 'hero', appearance: 'hero', profile: 'hero', dialogues: 'home' };
function parse() {
  const parts = location.hash.replace(/^#\/?/, '').split('/');
  return { name: parts[0] || '', arg: parts[1] };
}
function render() {
  unmountConversation?.();
  unmountConversation = null;
  const s = S();
  let { name, arg } = parse();
  if (name === 'daily') { location.replace('#/home'); setTimeout(runDaily, 0); return; }
  if (!s.hero && !['welcome', 'create', 'conversation'].includes(name)) name = 'welcome';
  if (s.hero && (name === '' || name === 'welcome')) name = s.placement ? 'home' : 'placement';
  if (!V[name]) name = 'home';
  const app = document.getElementById('app');
  app.innerHTML = V[name](arg);
  app.classList.toggle('full', FULL.includes(name));
  const showNav = s.hero && !['welcome', 'create', 'conversation'].includes(name);
  app.classList.toggle('has-talk', name === 'conversation');
  if (name === 'conversation') unmountConversation = mountConversation(arg);
  const nav = document.getElementById('nav');
  nav.hidden = !showNav;
  const cur = NAV_OF[name] || name;
  nav.innerHTML = NAV.map(([r, ic, l]) => `<a href="#/${r}" class="${cur === r ? 'on' : ''}" ${cur === r ? 'aria-current="page"' : ''}>${icon(ic, 22)}<span>${l}</span></a>`).join('');
  const search = app.querySelector('#codexSearch');
  if (search) search.oninput = () => { codexState.q = search.value; app.querySelector('#codexList').innerHTML = wordListHTML(search.value, codexState.cat); };
  const nameIn = app.querySelector('#heroName');
  if (nameIn) nameIn.oninput = () => { draft.name = nameIn.value; };
  if (!isRunning()) window.scrollTo(0, 0);
}

/* ---------- Actions ---------- */
function onAction(act, b) {
  const s = S();
  switch (act) {
    case 'go': return ctx.go(b.dataset.r);
    case 'draft': {
      const nameIn = document.getElementById('heroName');
      if (nameIn) draft.name = nameIn.value;
      draft.portrait = b.dataset.v;
      return render();
    }
    case 'createDone': {
      const nm = (document.getElementById('heroName').value || '').trim();
      if (!nm) { toast('Donne un nom à ton héros.'); return document.getElementById('heroName').focus(); }
      draft.name = nm;
      const first = !s.hero;
      s.hero = { name: nm, portrait: draft.portrait, cls: (PORTRAIT_BY_ID[draft.portrait] || PORTRAITS[0]).cls };
      draft = null;
      if (first) { s.inventory.owned = ['outfit-start']; s.inventory.equipped = { outfit: 'outfit-start' }; }
      save();
      return ctx.go(first ? 'placement' : 'hero');
    }
    case 'placementStart': return runPlacement();
    case 'placementSkip': s.placement = { d: L.today(), areas: {}, pct: null, rec: 1, skipped: true }; s.difficulty = 1; save(); return ctx.go('home');
    case 'setDiff': s.difficulty = +b.dataset.v; s.recent = []; save(); return render();
    case 'daily': return runDaily();
    case 'parcours': return lancerBloc(b.dataset.k);
    case 'quest': { const q = C.questById(s, b.dataset.id); if (q) runQuest(q); return; }
    case 'boss': { const ch = CHAPTERS.find(c => c.n === +b.dataset.n); if (ch) runBoss(ch); return; }
    case 'tensePractice': { const t = TENSE_BY_ID[b.dataset.id]; return simpleRun(C.masteryCards(t).concat([]), 'Entraînement · ' + t.name, 'practice'); }
    case 'tenseOral': { const t = TENSE_BY_ID[b.dataset.id]; return simpleRun([{ kind: 'item', item: C.tenseOralItem(t) }], 'Mission orale · ' + t.name, 'oral'); }
    case 'tenseMastery': return runTenseMastery(TENSE_BY_ID[b.dataset.id]);
    case 'reviewRun': return simpleRun(C.reviewCards(s), 'Révisions', 'review');
    case 'addIrr': {
      const fresh = C.IRR_BY_ID ? Object.keys(C.IRR_BY_ID).filter(id => !s.srs['i:' + id]).slice(0, 5) : [];
      fresh.forEach(id => L.srsAdd(s, 'i:' + id));
      save(); toast(fresh.length ? pl(fresh.length, 'verbe ajouté', 'verbes ajoutés') : 'Tous les verbes sont déjà dans ta liste.');
      return render();
    }
    case 'replayDialogue': return startRun([{ kind: 'dialogue', id: b.dataset.id }], { mode: 'replay', title: 'Dialogue', onDone: () => ({ title: 'Scène rejouée', next: { label: 'Autres dialogues', route: 'dialogues' } }) });
    case 'oralRun': return simpleRun(C.oralItems(s, 6).map(item => ({ kind: 'item', item })), 'Séance orale', 'oral');
    case 'testInput': return showInputTest(b);
    case 'testVoice': stopListening(); sfx('ok'); return speak('Hello! Welcome to Halden City.', { rate: s.settings.rate }).then(ok => { if (ok !== null) toast(ok === true ? 'Son : OK, la voix a bien été lue.' : SOUND_HELP); });
    case 'toeicPart': { const p = +b.dataset.p; return simpleRun(C.toeicItems(s, [p], 5).map(item => ({ kind: 'item', item })), PARTS[p].name, 'toeic'); }
    case 'toeicTest': return runToeicTest(b.dataset.k || 'mini');
    case 'drill': return drillPart(+b.dataset.p);
    case 'arena': return runArena(+b.dataset.n);
    case 'prepRun': return simpleRun(L.shuffle(PREP_ITEMS.map(id => TOEIC_BY_ID[id]).filter(Boolean)).slice(0, 8).map(item => ({ kind: 'item', item })), 'Prépositions', 'toeic');
    case 'openPrep': codexState = { tab: 'prep', q: '', cat: '' }; return ctx.go('codex');
    case 'examSave': {
      const v = (document.getElementById('examDate') || {}).value || '';
      s.settings.examDate = /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '';
      save(); toast(s.settings.examDate ? 'Date d’examen enregistrée' : 'Date retirée'); return render();
    }
    case 'carnetForm': {
      const en = document.getElementById('cEn').value, fr = document.getElementById('cFr').value;
      const c = L.carnetAdd(s, en, fr);
      if (!c) return toast('Écris d’abord le mot en anglais.');
      save(); checkUnlocks(); toast('Noté : ' + c.en); return render();
    }
    case 'carnetDel': {
      const c = s.carnet.find(x => x.id === b.dataset.id);
      if (!c || !confirm('Retirer « ' + c.en + ' » de ton carnet ?')) return;
      L.carnetRemove(s, c.id); save(); return render();
    }
    case 'skinPreview': skinPreview = b.dataset.id; render(); return window.scrollTo(0, 0);
    case 'skinUnlock': {
      const k = SKIN_BY_ID[b.dataset.id];
      if (!k || !L.unlockSkin(s, k, masteryMetrics(s))) return toast('Conditions pas encore remplies.');
      L.equipSkin(s, k.id); save(); notifySkins(s);
      toast('Évolution débloquée et équipée : ' + k.name);
      render();
      const stage = document.querySelector('.skin-stage');
      if (stage) stage.classList.add('unlocked');
      return;
    }
    case 'skinEquip': if (L.equipSkin(s, b.dataset.id)) { save(); toast('Apparence équipée'); } return render();
    case 'notionRun': { const k = b.dataset.k; return simpleRun(C.notionCards(s, k, 6), C.notionInfo(k).label, 'cible'); }
    case 'targeted': return runTargeted();
    case 'metierRun': return simpleRun(C.metierCards(s, b.dataset.c), 'Métier · ' + CATEGORIES[b.dataset.c].replace('Métier · ', ''), 'metier');
    case 'carnetRun': {
      const due = new Set(L.srsDue(s).filter(id => id.startsWith('c:')));
      const rest = L.shuffle(s.carnet.map(c => 'c:' + c.id).filter(id => !due.has(id)));
      const ids = [...due, ...rest].slice(0, 15);
      return simpleRun(ids.map(id => ({ kind: 'recall', id })), 'Révision du carnet', 'review');
    }
    case 'equip': {
      const k = b.dataset.kind, id = b.dataset.id, eq = s.inventory.equipped;
      if (eq[k] === id) { if (k !== 'outfit') delete eq[k]; } else eq[k] = id;
      save(); return render();
    }
    case 'set': {
      const k = b.dataset.k; let v = b.dataset.v;
      if (k === 'rate') v = +v; if (k === 'weeklyGoal') v = +v; if (k === 'toeicGoal') v = +v; if (k === 'sound') v = v === 'true';
      s.settings[k] = v; save(); applyTheme(); return render();
    }
    case 'voiceSave': {
      const url = document.getElementById('voiceUrl').value.trim(), code = document.getElementById('voiceCode').value;
      const msg = document.getElementById('voiceMsg');
      if (!/^(https:\/\/|http:\/\/localhost[:/])\S+$/.test(url) || !code) { msg.textContent = 'Il faut l’adresse (commençant par https://) et le code secret.'; return; }
      msg.textContent = 'Test du serveur…';
      return pingServer(url, code).then(p => {
        s.settings.voiceUrl = url; s.settings.voiceCode = code; save(); applyTheme();
        toast('Serveur voix connecté');
        render();
        const m = document.getElementById('voiceMsg');
        if (m) m.textContent = 'Connecté. Aujourd’hui : ' + p.chars + ' / ' + p.charsMax + ' caractères de voix, ' + p.stt + ' / ' + p.sttMax + ' transcriptions.' + (p.plafond ? '' : ' Attention : plafond quotidien inactif (espace KV « LQ_KV » non lié).');
      }).catch(e => { msg.textContent = SERVER_ERRORS[e.message] || 'Échec du test : ' + e.message; });
    }
    case 'voiceTry': return watchSound(speak('Welcome to Halden City. Your first mission starts now.', { rate: s.settings.rate }), SOUND_HELP);
    case 'voiceForget': s.settings.voiceUrl = ''; s.settings.voiceCode = ''; save(); applyTheme(); toast('Serveur voix retiré'); return render();
    case 'export': return download('lingua-quest-' + L.today() + '.json', JSON.stringify({ ...s, settings: { ...s.settings, voiceCode: '' } }, null, 1));
    case 'exportBad': return download('lingua-quest-illisible-' + L.today() + '.json', lsGet(KEY_BAD) || '');
    case 'reset':
      if (!confirm('Effacer toute ta progression sur ce téléphone ? Pense à exporter une sauvegarde avant.')) return;
      if (!confirm('Vraiment tout effacer ? Cette action est définitive.')) return;
      ctx.S = L.newState(); lockSave = false; save(); draft = null; applyTheme(); return ctx.go('welcome');
    case 'codexTab': codexState = { tab: b.dataset.tab, q: '', cat: '' }; return render();
    case 'codexCat': codexState.cat = b.dataset.cat; return render();
    default: handleCodexAct(act, b, false);
  }
}
function download(name, text) {
  try {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    toast('Sauvegarde téléchargée : vérifie qu’elle est bien dans tes fichiers.');
  } catch (e) { toast('Téléchargement impossible sur cet appareil.'); }
}
function importFile(input) {
  const f = input.files && input.files[0];
  if (!f) return;
  if (f.size > 5e6) { toast('Fichier trop gros pour être une sauvegarde.'); input.value = ''; return; }
  const r = new FileReader();
  r.onload = () => {
    let n;
    try { n = L.sanitize(JSON.parse(String(r.result || ''))); } catch (e) { toast('Ce fichier n’est pas une sauvegarde Lingua Quest. Rien n’a changé.'); return; }
    if (!n.hero) { toast('Cette sauvegarde ne contient pas de héros. Rien n’a changé.'); return; }
    if (S().hero && !confirm('Remplacer ta progression actuelle par cette sauvegarde (' + n.hero.name + ', ' + n.xp + ' XP) ?')) return;
    /* le code secret n’est pas exporté : on garde le serveur de cet appareil (adresse ET code ensemble,
       pour ne jamais envoyer ce code à une adresse venue d’un fichier) */
    if (!n.settings.voiceCode) { n.settings.voiceUrl = S().settings.voiceUrl; n.settings.voiceCode = S().settings.voiceCode; }
    ctx.S = n; lockSave = false; save(); applyTheme(); toast('Sauvegarde restaurée.'); ctx.go('home'); render();
  };
  r.onerror = () => toast('Impossible de lire ce fichier.');
  r.readAsText(f);
  input.value = '';
}

/* ---------- Démarrage ---------- */
document.getElementById('app').addEventListener('click', e => {
  const b = e.target.closest('[data-act], .w');
  if (!b) return;
  if (b.classList.contains('w')) return openWordSheet(b.dataset.w);
  if (b.tagName === 'INPUT') return;
  if (b.closest('[aria-disabled="true"]')) return toast('Région verrouillée : bats le boss précédent.');
  e.preventDefault();
  onAction(b.dataset.act, b);
});
document.addEventListener('change', e => { if (e.target.matches('input[data-act="importFile"]')) importFile(e.target); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !document.getElementById('sheet').hidden) closeSheet(); });
window.addEventListener('hashchange', () => { stopListening(); closeSheet(); render(); });
/* anciens Safari (iOS 13) : addListener au lieu d’addEventListener */
try { const mq = matchMedia('(prefers-color-scheme: light)'); mq.addEventListener ? mq.addEventListener('change', applyTheme) : mq.addListener(applyTheme); } catch (e) { /* rien */ }
/* demande au navigateur de ne pas effacer la sauvegarde pour faire de la place (sans effet s’il refuse) */
if (ctx.S.hero) try { navigator.storage?.persist?.().catch(() => {}); } catch (e) { /* rien */ }
/* appli fermée brutalement ou mise en arrière-plan : dernier enregistrement */
window.addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
/* appli ouverte dans deux onglets : on recharge la progression enregistrée par l’autre, au lieu de l’écraser */
window.addEventListener('storage', e => {
  if (e.key !== KEY || e.newValue == null || lockSave) return;
  let n;
  try { n = L.sanitize(JSON.parse(e.newValue)); } catch (x) { return; }
  if (isRunning()) { toast('Ta progression a changé dans un autre onglet : termine cette partie ici, ou ferme l’un des deux.'); return; }
  ctx.S = n; lastSaved = JSON.stringify(n); applyTheme(); render();
});
applyTheme();
checkUnlocks();
render();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});

/* pour les tests automatisés */
window.__LQ = { ctx, L, current: currentCard };
