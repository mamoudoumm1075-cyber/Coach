import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { dailyCards, toeicItems, rememberToeic } from '../js/content.js';
import { TOEIC, PART_IDS } from '../data/toeic.js';
import { DIALOGUE_ART, DIALOGUES } from '../data/world.js';
import { newState, sanitize } from '../js/logic.js';

test('1 000 nouveaux profils faciles, sept formats dans chaque donjon quotidien', () => {
  for (let k = 0; k < 1000; k++) {
    const s = newState();
    const items = dailyCards(s).map(c => c.item).filter(i => i?.part);
    assert.deepEqual(items.map(i => i.part).sort(), PART_IDS);
    assert.deepEqual(items.map(i => i.skill), ['listening','reading','listening','reading','listening','reading','listening']);
    assert.ok(items.every(i => i.diff <= 2));
  }
});

test('16 photos, 20 questions et une scène distincte pour chaque dialogue', () => {
  const photos = TOEIC.filter(it => it.part === 1);
  assert.equal(photos.length, 20);
  assert.equal(new Set(photos.map(it => it.img)).size, 16);
  for (const it of photos) {
    assert.equal(it.options.length, 4);
    assert.ok(it.options[it.answer] && it.explain && it.alt);
  }
  assert.equal(new Set(Object.values(DIALOGUE_ART)).size, Object.keys(DIALOGUES).length);
  for (const file of [...photos.map(it => it.img), ...Object.values(DIALOGUE_ART)]) {
    assert.ok(existsSync(new URL('../' + file, import.meta.url)), file);
  }
});

test('deux entraînements de huit photos sans répétition, même après rechargement', () => {
  for (const difficulty of [1, 2, 3]) {
    const s = newState();
    s.difficulty = difficulty;
    const a = toeicItems(s,[1],8);
    a.forEach(i => rememberToeic(s,i));
    const b = toeicItems(sanitize(JSON.parse(JSON.stringify(s))),[1],8);
    assert.equal(new Set([...a,...b].map(i=>i.img)).size,16);
    assert.equal(toeicItems(s,[1],5,a).length,5);
  }
});

test('anciennes sauvegardes et révision déjà présentée dans la session', () => {
  const s = newState();
  delete s.toeic.historyIds;
  const old = sanitize(s);
  const a = toeicItems(old,[1],1);
  assert.ok(!toeicItems(old,PART_IDS,7,a).some(i=>i.img === a[0].img));
  const series = toeicItems(old,PART_IDS,30);
  assert.equal(new Set(series.map(i=>i.id)).size,30);
  const pics = series.filter(i=>i.img);
  assert.equal(new Set(pics.map(i=>i.img)).size,pics.length);
});

test('explications : aucune lettre A/B/C/D, car l’ordre des réponses est mélangé à l’écran', () => {
  for (const it of TOEIC) assert.ok(!/(^|[.,;] )[A-D] (?=répond|confond|donne|joue|reprend|ne |prend|est )|[Pp]ièges? [A-D]\b/.test(it.explain.replace('(A or B)', '')), it.id + ' : ' + it.explain);
});
