import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newState, sanitize, recordAnswer, srsAdd, addDays, today } from '../js/logic.js';
import { ITEMS } from '../js/content.js';
import { DAYS, NOTIONS, EXPRESSIONS, PARCOURS_ITEMS, evalLibre } from '../data/parcours.js';
import { TOEIC } from '../data/toeic.js';
import { tirer, carte, noter, etat, notionDe, parcoursDe } from '../js/parcours.js';

const D = '2027-01-04';
const item = id => PARCOURS_ITEMS.find(i => i.id === id);

test('contenu : deux semaines complètes, identifiants uniques, bonnes réponses en place', () => {
  assert.equal(DAYS.length, 14);
  assert.equal(new Set(PARCOURS_ITEMS.map(i => i.id)).size, PARCOURS_ITEMS.length);
  assert.ok(!PARCOURS_ITEMS.some(i => TOEIC.some(t => t.id === i.id)));
  assert.equal(EXPRESSIONS.length, 42);
  for (const i of PARCOURS_ITEMS) {
    assert.ok(NOTIONS[i.notion], i.id);
    if (i.type === 'listen') { assert.equal(new Set(i.options).size, i.options.length); assert.ok(i.options[i.answer] && i.explain && i.mot); assert.equal(i.audio[0][1], i.transcript); }
    if (i.type === 'order') assert.equal(i.words.join(' '), i.answer);
    /* les choix sont mélangés : l’explication ne cite ni lettre ni position */
    if (i.explain) assert.ok(!/\b(réponse|choix) [A-D1-4]\b/.test(i.explain));
  }
  for (const d of DAYS) assert.equal(d.exprs.length, 3);
});
test('expressions rationnelles lisibles par les anciens Safari', () => {
  for (const i of PARCOURS_ITEMS) for (const [re] of [...(i.must || []), ...(i.no || [])]) { assert.ok(!re.includes('(?<'), i.id); new RegExp(re); }
});
test('chaque modèle est accepté par sa propre question', () => {
  for (const i of PARCOURS_ITEMS.filter(x => x.must)) assert.ok(evalLibre(i, i.model).ok, i.id + ' : ' + evalLibre(i, i.model).tip);
});
const cas = [
  ['pc1-c1', 'At the site', 1], ['pc1-c1', 'On site', 1], ['pc1-c1', 'I’ll meet him at the construction site', 1], ['pc1-c1', 'Not at the office, at the site', 1],
  ['pc1-c1', 'At the office', 0], ['pc1-c1', 'Not at the site', 0], ['pc1-l1', 'Around half past eight', 1], ['pc1-l1', 'I don’t know', 0],
  ['pc1-l2', 'I’m an apprentice and we’re installing ducts', 1], ['pc1-l2', 'I am work in a company', 0],
  ['pc2-l1', 'I go to home', 0], ['pc2-l1', 'I usually go to the gym', 1], ['pc2-l2', 'I never go out', 1],
  ['pc3-l1', 'I didn’t went to work', 0], ['pc3-l1', 'Yesterday I go to work', 0], ['pc3-l1', 'I stayed home and I cooked', 1], ['pc3-l2', 'I didn’t need to work', 1], ['pc3-l1', 'I need a break', 0],
  ['pc4-l1', 'I’m busy in the morning, could we meet at 2:30?', 1], ['pc4-l1', 'Yes, no problem', 0], ['pc5-l1', 'I must give her the address before midday', 1], ['pc5-l2', 'He’ll pick the boxes up and deliver them tomorrow', 1],
  ['pc6-l1', 'Three months', 1], ['pc6-l1', 'Since three months', 0], ['pc6-l1', 'I work here since September', 0], ['pc6-x', 'For ten years', 1],
  ['pc9-l2', 'At ten, please', 1], ['pc11-l1', 'I train on Mondays and Thursdays', 1], ['pc11-l2', 'I want to stay at home', 1], ['pc11-c1', 'Sorry, I’m tired', 1],
  ['pc11-c1', 'Yes, let’s go', 0], ['pc12-x', 'My friend plays football', 1], ['pc12-x', 'My friend play football', 0],
  ['pc7-l1', 'I’d love to live in Canada', 1], ['pc7-l1', 'I hope find a job', 0], ['pc7-x', 'Mali', 1]
];
for (const [id, t, ok] of cas) test(`réponse libre ${id} · ${t}`, () => { const r = evalLibre(item(id), t); assert.equal(r.ok, !!ok); assert.equal(!!r.tip, !ok); });

test('sauvegarde : ancienne identique, parcours abîmé retiré sans toucher au reste', () => {
  const vieux = newState(); vieux.hero = { name: 'M', portrait: 'heros-toi', cls: 'technicien' }; vieux.xp = 5681; vieux.souvenirs = { cafe: true }; vieux.streak = { count: 3, best: 9, last: D, jokerWeek: null };
  srsAdd(vieux, 'v:work', D);
  const lu = sanitize(JSON.parse(JSON.stringify(vieux)));
  assert.ok(!('parcours' in lu));
  assert.deepEqual([lu.xp, lu.streak, lu.srs, lu.souvenirs], [5681, vieux.streak, vieux.srs, { cafe: true }]);
  for (const mauvais of [null, 3, 'x', [], { jour: 'a' }, { jour: 0 }, { jour: 2, blocs: 'x', notions: 4 }, { jour: 1, blocs: { t: { cartes: [1, 2] } } }]) {
    const s = sanitize({ ...JSON.parse(JSON.stringify(vieux)), parcours: mauvais });
    assert.equal(s.xp, 5681);
    if (s.parcours) assert.deepEqual(s.parcours.blocs, {});
  }
});
test('export puis import : le parcours revient à l’identique, sans transcription', () => {
  const S = newState(), p = parcoursDe(S);
  p.blocs.t = { cartes: tirer(S, 't', D), i: 3, cur: { ordre: [2, 0, 1], ecoutes: 2, texte: false, mot: true, indice: false, modele: false }, res: [{ id: 'pc1a-g', ok: true, m: 'ecoute', a: false, e: 2 }], lu: '', fini: false };
  noter(S, 'habitude', { ok: true, mode: 'parle' }, D);
  const s = sanitize(JSON.parse(JSON.stringify(S)));
  assert.deepEqual(s.parcours, S.parcours);
  const triche = sanitize({ ...S, parcours: { ...S.parcours, blocs: { t: { ...p.blocs.t, i: 999, res: [{ id: 'x', ok: 1, given: 'my secret sentence' }] } } } });
  assert.equal(triche.parcours.blocs.t.i, p.blocs.t.cartes.length);
  assert.ok(!JSON.stringify(triche.parcours).includes('secret'));
});
test('transports : aucune carte de parole, et les sept parties du TOEIC reviennent', () => {
  const S = newState(), vues = {};
  for (let n = 1; n <= 7; n++) {
    parcoursDe(S).jour = n;
    const cartes = tirer(S, 't', D).map(r => carte(S, r));
    assert.ok(cartes.every(Boolean));
    assert.ok(cartes.every(c => c.kind === 'stage' || ['listen', 'qcm', 'decode', 'order', 'type'].includes(c.item.type)));
    assert.equal(cartes.filter(c => c.item?.msg).length, 4);
    for (const c of cartes) if (c.item?.part) vues[c.item.part] = (vues[c.item.part] || 0) + 1;
  }
  assert.deepEqual(vues, { 1: 4, 2: 4, 3: 4, 4: 4, 5: 4, 6: 4, 7: 4 });
});
test('chez soi : trois expressions au moins, phrase, répétition puis questions imprévues', () => {
  const S = newState();
  let c = tirer(S, 'm', D);
  assert.deepEqual(c.filter(x => /^(expr|recall)/.test(x)), ['expr:get-to-work', 'expr:straight-to', 'expr:bring']);
  assert.ok(c.indexOf('item:pc1-r') < c.indexOf('item:pc1-s') && c.indexOf('item:pc1-s') < c.indexOf('item:pc1-l1'));
  for (const x of ['go-home', 'go-out', 'be-free', 'miss']) srsAdd(S, 'p:' + x, D);
  c = tirer(S, 'm', D);
  assert.equal(c.filter(x => x.startsWith('recall:p:')).length, 3);
  assert.equal(c.filter(x => x.startsWith('expr:')).length, 1);
});
test('fin de semaine : les deux notions les plus ratées reviennent', () => {
  const S = newState(); parcoursDe(S).jour = 7;
  for (let k = 0; k < 3; k++) { noter(S, 'duree', { ok: false, mode: 'parle' }, D); noter(S, 'rdv', { ok: false, mode: 'ecrit' }, D); }
  const c = tirer(S, 'm', D);
  assert.ok(c.includes('item:pc6-x') && c.includes('item:pc4-x'));
});
test('aide : plus après deux erreurs, moins après deux réussites autonomes à deux dates', () => {
  const S = newState(), aide = () => notionDe(S, 'passe').aide, d2 = addDays(D, 1);
  assert.equal(aide(), 1);
  noter(S, 'passe', { ok: false, mode: 'parle' }, D);
  assert.equal(aide(), 1);
  assert.equal(noter(S, 'passe', { ok: false, mode: 'parle' }, D), 'plus');
  assert.equal(aide(), 2);
  noter(S, 'passe', { ok: true, mode: 'parle' }, D);
  assert.equal(aide(), 1);
  noter(S, 'passe', { ok: true, mode: 'parle' }, D); noter(S, 'passe', { ok: true, mode: 'parle' }, D);
  assert.equal(aide(), 1, 'le même jour ne suffit pas');
  noter(S, 'passe', { ok: true, mode: 'parle', aide: true }, d2);
  noter(S, 'passe', { ok: true, mode: 'repete' }, d2);
  assert.equal(aide(), 1, 'ni un essai avec indice, ni une répétition');
  assert.equal(noter(S, 'passe', { ok: true, mode: 'parle' }, d2), 'moins');
  assert.equal(aide(), 0);
});
test('suivi séparé : écoute, lecture, oral, écrit et répétition', () => {
  const S = newState();
  for (const m of ['ecoute', 'lecture', 'parle', 'ecrit', 'repete']) noter(S, 'rdv', { ok: true, mode: m }, D);
  const s = notionDe(S, 'rdv');
  for (const m of ['ecoute', 'lecture', 'parle', 'ecrit', 'repete']) assert.deepEqual(s[m], [1, 1]);
});
test('la journée suivante s’ouvre le lendemain, sans retard même après une longue pause', () => {
  const S = newState(), p = parcoursDe(S);
  assert.equal(etat(S, D).n, 1);
  p.blocs.t = { cartes: ['stage:t'], i: 1, res: [], fini: true }; p.blocs.m = { cartes: ['stage:m1'], i: 1, res: [], fini: true }; p.fini = D;
  assert.deepEqual([etat(S, D).n, etat(S, D).attente], [1, true]);
  assert.deepEqual([etat(S, addDays(D, 40)).n, etat(S, addDays(D, 40)).t.fini], [2, false]);
  tirer(S, 't', addDays(D, 40));
  assert.equal(S.parcours.jour, 2);
});
test('TOEIC : 144 questions, dans la même banque', () => {
  assert.equal(TOEIC.length, 144);
  for (const t of TOEIC) assert.equal(ITEMS[t.id], t);
});
