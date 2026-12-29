/* Le parcours personnel : une journée en deux blocs indépendants, reprise exacte, aide ajustée.
   Tout l’état tient dans S.parcours (facultatif). Aucune transcription ni aucun son n’y est gardé. */
import { ctx } from './ctx.js';
import { esc, icon, bar } from './ui.js';
import { startRun } from './play.js';
import { today, srsDue } from './logic.js';
import { ITEMS, SCENES, toeicItems, srsKnown } from './content.js';
import { DAYS, NOTIONS, EXPR_BY_ID } from '../data/parcours.js';
import { DIALOGUE_ART } from '../data/world.js';
import { PLACES } from '../data/conversations.js';

export const BLOCS = {
  t: { titre: 'Dans les transports', mins: 10, texte: 'Écoute et questions au toucher. Le micro ne s’ouvre jamais.', art: DIALOGUE_ART['d4-network'], ic: 'speaker' },
  m: { titre: 'Chez soi', mins: 20, texte: 'Trois expressions, une phrase à construire, puis la parole.', art: SCENES.studio, ic: 'mic' }
};
const STAGES = {
  t: { title: 'Dans les transports', mins: 10, art: BLOCS.t.art, text: 'Deux messages, puis quelques questions au format TOEIC. Écoute d’abord sans lire. Le micro reste fermé.' },
  m1: { title: 'Retrouver', mins: 5, art: SCENES.lanternes, text: 'Trois expressions et une phrase à remettre dans l’ordre.' },
  m2: { title: 'Parler', mins: 15, art: BLOCS.m.art, text: 'Répète, redis sans modèle, puis réponds à des questions imprévues. Prends ton temps.' }
};

/* ---------- État ---------- */
export function parcoursDe(S) {
  return S.parcours || (S.parcours = { jour: 1, fini: null, blocs: {}, notions: {} });
}
const SEMAINE = 7;
const jourDe = n => DAYS[(n - 1) % DAYS.length];
function semaineDe(j) {
  const debut = j.n - 1 - (j.n - 1) % SEMAINE;
  return DAYS.slice(debut, debut + SEMAINE);
}
// En V22, le jour 8 rejouait le jour 1. Si un bloc était déjà tiré,
// conserver ce contexte pour les deux blocs jusqu’à la prochaine journée.
function jourActif(p) {
  const j = jourDe(p.jour);
  if (j.n <= SEMAINE) return j;
  const ancien = DAYS[(p.jour - 1) % SEMAINE];
  const { t, m } = p.blocs;
  // Une ancienne question due peut aussi apparaître plus loin dans un tirage neuf.
  const reprise = t?.cartes[1] === 'item:' + ancien.a[0].id || m?.cartes.includes('item:' + ancien.ordre.id);
  return reprise ? ancien : j;
}
/* La journée suivante s’ouvre le lendemain de la fin de la précédente. Une pause ne coûte rien. */
export function etat(S, d = today()) {
  const p = S.parcours || { jour: 1, fini: null, blocs: {}, notions: {} };
  const suite = !!p.fini && p.fini !== d;
  const n = suite ? p.jour + 1 : p.jour;
  const bloc = k => { const b = suite ? null : p.blocs[k]; return { fini: !!(b && b.fini), encours: !!(b && !b.fini), i: b ? b.i : 0, n: b ? b.cartes.length : 0 }; };
  return { n, jour: suite ? jourDe(n) : jourActif(p), attente: p.fini === d, t: bloc('t'), m: bloc('m') };
}
function ouvrir(S, d = today()) {
  const p = parcoursDe(S);
  if (p.fini && p.fini !== d) { p.jour++; p.fini = null; p.blocs = {}; }
  return p;
}
export function notionDe(S, k) {
  const p = parcoursDe(S);
  return p.notions[k] || (p.notions[k] = { ecoute: [0, 0], lecture: [0, 0], parle: [0, 0], ecrit: [0, 0], repete: [0, 0], aide: 1, ko: 0, jours: [] });
}

/* ---------- Tirage d’un bloc : des identifiants, dans un ordre fixé une fois pour toutes ---------- */
export function tirer(S, k, d = today()) {
  const parcours = ouvrir(S, d), n = parcours.jour, j = jourActif(parcours), semaine = semaineDe(j);
  // Chaque semaine utilise ses 14 messages une seule fois, y compris au passage 7 → 8.
  const veille = semaine[(j.n - 2 + SEMAINE) % SEMAINE];
  const it = x => 'item:' + x.id;
  if (k === 't') {
    /* quatre parties du TOEIC par jour : les sept reviennent à tour de rôle sur la semaine */
    const parts = [0, 1, 2, 3].map(x => ((n - 1) * 4 + x) % 7 + 1), toeic = [];
    const due = srsDue(S, d).filter(id => id.startsWith('q:') && ['qcm', 'listen'].includes((ITEMS[id.slice(2)] || {}).type)).map(id => ITEMS[id.slice(2)])
      .filter(x => ![...j.a, ...veille.b].includes(x)).slice(0, 1);
    for (const p of parts) toeic.push(...toeicItems(S, [p], 1, [...due, ...toeic]));
    return ['stage:t', ...j.a.map(it), ...veille.b.map(it), ...due.map(it), ...toeic.map(it)];
  }
  const due = srsDue(S, d).filter(id => !id.startsWith('q:') && srsKnown(S, id)).slice(0, 3);
  const neuves = j.exprs.filter(x => !S.srs['p:' + x]).slice(0, Math.max(1, 3 - due.length));
  /* au deuxième passage du cycle de deux semaines, les questions changent de contexte */
  const [q1, x] = Math.floor((n - 1) / DAYS.length) % 2 ? [j.autre, j.l1] : [j.l1, j.autre];
  let fin = j.conv;
  if (j.bilan) {
    /* fin de semaine : reprendre les deux notions qui ont résisté */
    const p = parcoursDe(S), err = key => { const s = p.notions[key]; return s ? s.parle[0] - s.parle[1] + s.ecrit[0] - s.ecrit[1] : 0; };
    fin = semaine.filter(o => o.n !== j.n).sort((a, b) => err(b.notion) - err(a.notion)).slice(0, 2).map(o => o.autre);
  }
  return ['stage:m1', ...due.map(id => 'recall:' + id), ...neuves.map(e => 'expr:' + e), it(j.ordre),
    'stage:m2', it(j.rep), it(j.sans), it(q1), it(j.l2), ...fin.map(it), ...(j.bilan ? [it(x)] : [])];
}
export function carte(S, ref) {
  const k = ref.indexOf(':'), type = ref.slice(0, k), id = ref.slice(k + 1);
  if (type === 'stage') return STAGES[id] ? { kind: 'stage', ...STAGES[id] } : null;
  if (type === 'expr') return EXPR_BY_ID[id] ? { kind: 'expr', id } : null;
  if (type === 'recall') return srsKnown(S, id) ? { kind: 'recall', id } : null;
  return type === 'item' && ITEMS[id] ? { kind: 'item', item: ITEMS[id] } : null;
}

/* ---------- Réponses : ce qui est reconnu, ce qui est produit, et l’aide ---------- */
/* r : { ok, mode, aide } — mode : ecoute, lecture, parle, ecrit, repete. Renvoie le changement d’aide éventuel. */
export function noter(S, notion, r, d = today()) {
  if (!NOTIONS[notion]) return '';
  const s = notionDe(S, notion), c = s[r.mode];
  c[0]++; if (r.ok) c[1]++;
  if (r.mode === 'repete' || r.mode === 'ecoute' || r.mode === 'lecture') return '';
  if (!r.ok) {
    if (++s.ko < 2) return '';
    s.ko = 0; s.jours = [];
    if (s.aide >= 2) return '';
    s.aide++;
    return 'plus';
  }
  s.ko = 0;
  if (r.aide || s.aide >= 2) { if (s.aide >= 2 && !r.aide) s.aide = 1; return ''; }
  if (!s.jours.includes(d)) s.jours.push(d);
  if (s.jours.length < 2) return '';
  s.jours = [];
  if (!s.aide) return '';
  s.aide--;
  return 'moins';
}

/* ---------- Lancement et reprise ---------- */
export function lancerBloc(k) {
  const S = ctx.S, p = ouvrir(S);
  if (!BLOCS[k]) return;
  let b = p.blocs[k];
  if (b && b.fini) return;
  /* contenu retiré depuis : on garde le reste, à sa place */
  if (b) {
    const garde = b.cartes.map((c, x) => [c, x]).filter(([c]) => carte(S, c));
    if (garde.length < b.cartes.length) { b.i = garde.filter(([, x]) => x < b.i).length; b.cartes = garde.map(([c]) => c); b.cur = null; }
  }
  if (!b || !b.cartes.length) b = p.blocs[k] = { cartes: tirer(S, k), i: 0, cur: null, res: [], lu: '', fini: false };
  ctx.save();
  const j = jourActif(p);
  startRun(b.cartes.map(c => carte(S, c)), {
    mode: 'parcours', title: BLOCS[k].titre, start: b.i, results: b.res.map(relire).filter(Boolean),
    track: suivi(S, p, b), onQuit: () => ctx.go('parcours'),
    onDone(sum) { return bilan(S, p, b, k, j, sum); }
  });
}
function relire(r) {
  const it = ITEMS[r.id];
  if (it) return { id: r.id, ok: r.ok, given: '', expected: '', skill: it.skill, written: r.m === 'ecrit', tags: it.tags || [], prompt: it.question || it.fr || it.prompt, explain: it.explain, part: it.part, skipped: !!r.p };
  return { id: r.id, ok: r.ok, given: '', expected: '', skill: 'grammar', tags: ['revision'], prompt: 'Révision' };
}
/* Lien entre le moteur de jeu et la sauvegarde. Chaque appel est suivi d’un enregistrement. */
function suivi(S, p, b) {
  return {
    /* carte affichée : ordre des choix et aides déjà ouvertes, pour retrouver l’écran tel quel */
    lire: i => {
      const it = (carte(S, b.cartes[i] || '') || {}).item, cur = b.i === i && b.cur ? { ...b.cur } : {};
      if (it && it.msg && b.lu === it.msg) cur.texte = true;
      return cur;
    },
    garder(i, cur, it) {
      b.i = i;
      b.cur = { ordre: (cur.order || (cur.words || []).map(w => w.k) || []).slice(0, 24), ecoutes: cur.ecoutes || 0, texte: !!cur.texte, mot: !!cur.mot, indice: !!cur.indice, modele: !!cur.modele };
      if (cur.texte && it && it.msg) b.lu = it.msg;
      ctx.save();
    },
    aide: it => (it.notion ? notionDe(S, it.notion).aide : 1),
    /* appelé dans la même opération que l’XP, avant l’enregistrement : rien ne peut être compté deux fois */
    repondre(i, it, id, r) {
      b.i = i + 1; b.cur = null;
      b.res.push({ id, ok: !!r.ok, m: r.mode, a: !!r.aide, ...(r.ecoutes ? { e: r.ecoutes } : {}), ...(r.passe ? { p: true } : {}) });
      if (!it || !it.notion || r.passe) return {};
      const avant = b.cartes.length, aide = noter(S, it.notion, r);
      /* réponse à corriger : une nouvelle occasion de parler, dans un autre contexte */
      const j = DAYS.find(x => x.l1 === it || x.l2 === it || x.autre === it);
      if (!r.ok && j && j === jourActif(p)) {
        const variante = [j.autre, j.l1].find(x => !b.cartes.includes('item:' + x.id));
        if (variante) b.cartes.splice(i + 1, 0, 'item:' + variante.id);
      }
      return { aide, suite: b.cartes.length > avant ? carte(S, b.cartes[i + 1]) : null };
    }
  };
}

function bilan(S, p, b, k, j, sum) {
  b.fini = true; b.i = b.cartes.length; b.cur = null;
  const autre = k === 't' ? 'm' : 't', complet = !!(p.blocs[autre] && p.blocs[autre].fini);
  if (complet) p.fini = today();
  const bons = b.res.filter(r => r.ok && ITEMS[r.id] && ITEMS[r.id].notion);
  const fort = bons.find(r => r.m === 'parle' && !r.a) || bons.find(r => r.m === 'parle') || bons.find(r => r.m === 'ecrit') || bons.find(r => r.m === 'ecoute') || bons[0];
  const mots = { parle: 'Tu as répondu à l’oral', ecrit: 'Tu as répondu par écrit', ecoute: 'Tu as compris à l’écoute', lecture: 'Tu as compris à la lecture', repete: 'Tu as redit la phrase' };
  const suivant = jourDe(p.jour + 1);
  const points = [
    ['Réussi', fort ? `${mots[fort.m]} : « ${ITEMS[fort.id].question || ITEMS[fort.id].target || ITEMS[fort.id].model} »` : 'Tu es allé au bout du bloc.'],
    ['À retenir', j.phrase],
    ['Prochain objectif', complet ? 'Demain : ' + suivant.defi.toLowerCase() + '.' : BLOCS[autre].titre + ' : ' + (autre === 'm' ? j.defi.toLowerCase() : 'deux messages et quelques questions') + '.']
  ];
  const place = PLACES.find(x => x.id === j.mission);
  return {
    title: complet ? 'Journée ' + p.jour + ' terminée' : BLOCS[k].titre + ' : terminé', win: true, court: true, points,
    text: complet ? (j.bilan ? 'Ta semaine est bouclée. Tu peux faire un test blanc de référence quand tu te sens prêt.' : 'Les deux blocs sont faits.') : 'L’autre bloc t’attend, quand tu veux.',
    next: complet ? (j.bilan ? { label: 'Test blanc de référence', route: 'toeic' } : { label: 'Pour continuer à parler : ' + place.title, route: 'conversation/' + place.id }) : { label: BLOCS[autre].titre + ' · ' + BLOCS[autre].mins + ' min', route: 'parcours' }
  };
}

/* ---------- Écrans ---------- */
export function parcoursLink(S) {
  const e = etat(S), faits = +e.t.fini + +e.m.fini, enCours = e.t.encours || e.m.encours;
  return `<a class="btn ghost pc-link" href="#/parcours">${icon('target', 18)} <span>Mon parcours · jour ${e.n}</span><small>${faits === 2 ? 'terminé' : enCours ? 'reprendre' : faits + '/2 blocs'}</small></a>`;
}
function blocHTML(k, e) {
  const B = BLOCS[k], s = e[k], pct = s.fini ? 100 : s.n ? Math.round(s.i / s.n * 100) : 0;
  return `<article class="card pc-bloc ${s.fini ? 'done' : ''}">
    <div class="card-head"><h2>${icon(B.ic, 20)} ${B.titre}</h2><span class="chip gold">${B.mins} min environ</span></div>
    <p>${B.texte}</p>
    ${s.encours || s.fini ? `${bar(pct, 'thin')}<small class="muted">${s.fini ? 'Terminé' : `Étape ${Math.min(s.i + 1, s.n)} sur ${s.n}`}</small>` : ''}
    ${s.fini ? `<p class="ok-t">${icon('check', 16)} Bloc terminé</p>` : `<button class="btn primary big" data-act="parcours" data-k="${k}">${s.encours ? icon('play', 18) + ' Reprendre' : 'Commencer'}</button>`}
  </article>`;
}
const taux = ([n, ok]) => (n ? `${ok}/${n}` : '—');
const AIDES = ['Sans aide affichée', 'Début de phrase affiché', 'Exemple simple affiché'];
export function parcoursHTML() {
  const S = ctx.S, e = etat(S), j = e.jour, sem = Math.floor((e.n - 1) / SEMAINE) + 1, pos = (e.n - 1) % SEMAINE;
  const notions = Object.entries((S.parcours || {}).notions || {}).filter(([k, s]) => NOTIONS[k] && [s.ecoute, s.lecture, s.parle, s.ecrit].some(x => x[0]));
  return `<section class="page pc-page"><a class="back" href="#/home">${icon('back', 18)} Accueil</a>
    <span class="kicker">Mon parcours · semaine ${sem}</span>
    <h1 class="display sm">Jour ${e.n} · ${esc(j.titre)}</h1>
    <p class="lead">${esc(j.defi)}.</p>
    <ol class="pc-days" aria-label="Jour ${pos + 1} sur ${SEMAINE}">${semaineDe(j).map((d, x) => `<li class="${x < pos || (x === pos && e.attente) ? 'done' : x === pos ? 'on' : ''}">${x + 1}</li>`).join('')}</ol>
    ${e.attente ? `<div class="notice">Journée terminée. La suivante s’ouvre demain : ${esc(jourDe(e.n + 1).titre.toLowerCase())}.</div>` : '<p class="hint">Deux blocs, dans l’ordre que tu veux. Tu peux t’arrêter n’importe quand : ta place est gardée.</p>'}
    ${blocHTML('t', e)}${blocHTML('m', e)}
    ${notions.length ? `<section class="card"><h3>Ce que tu sais reconnaître et dire</h3>
      ${notions.map(([k, s]) => `<div class="pc-notion"><b>${esc(NOTIONS[k].label)}</b><div class="pc-stats"><span>Écoute <b>${taux(s.ecoute)}</b></span><span>Oral <b>${taux(s.parle)}</b></span><span>Écrit <b>${taux(s.ecrit)}</b></span>${s.lecture[0] ? `<span>Lecture <b>${taux(s.lecture)}</b></span>` : ''}</div><small class="muted">${AIDES[s.aide]}</small></div>`).join('')}
      <p class="hint">Les phrases répétées ne comptent pas ici. L’aide diminue après deux réussites sans indice, deux jours différents.</p></section>` : ''}
    <p class="hint">Ce parcours donne l’XP habituelle de chaque réponse. La série et le bonus du jour restent liés à la <a href="#/daily">session classique</a>.</p>
  </section>`;
}
