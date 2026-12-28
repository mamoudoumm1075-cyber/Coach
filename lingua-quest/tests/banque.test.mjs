import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TOEIC, TOEIC_BY_ID, PART_IDS } from '../data/toeic.js';
import { WORLD_ITEMS, DIALOGUE_ART } from '../data/world.js';
import { newState, normalize, sanitize } from '../js/logic.js';
import { toeicItems, rememberToeic } from '../js/content.js';

test('les 104 identifiants historiques conservent leur indice de réponse', () => {
  // Indices par numéro de question, avant mélange à l’écran, sur c468da3.
  const answers = ['', '00000000123012301230', '110010000000000000', '01110000000',
    '11100000', '00011001110100000000000000000', '11000000', '1111000000'];
  for (const p of PART_IDS) [...answers[p]].forEach((a, n) => {
    const id = 't' + p + '-' + (n + 1);
    assert.equal(TOEIC_BY_ID[id]?.answer, Number(a), id);
  });
  assert.equal(TOEIC.length, new Set(TOEIC.map(it => it.id)).size);
});

test('40 supports supplémentaires, des choix distincts et une correction indépendante de l’ordre', () => {
  const ranges = [[3,12,23], [4,9,20], [6,9,16], [7,11,18]];
  const seen = new Set();
  for (const it of TOEIC) {
    assert.doesNotMatch(it.explain, /\b[A-D]\b/, it.id);
    const source = it.passage || it.transcript;
    if ([3,4,6,7].includes(it.part)) {
      assert.ok(source && !seen.has(normalize(source)), it.id);
      seen.add(normalize(source));
    }
  }
  for (const [part, start, end] of ranges) for (let n = start; n <= end; n++) {
    const id = 't' + part + '-' + n;
    const it = TOEIC_BY_ID[id];
    assert.equal(it?.part, part, id);
    const count = part === 6 ? 4 : 3;
    assert.equal(it.options.length, count, id);
    assert.equal(new Set(it.options.map(normalize)).size, count, id);
    assert.ok(it.options.every(s => s.trim()) && it.options[it.answer] && it.explain, id);
    if (part < 5) {
      assert.ok(it.question && it.audio.every(([who, line]) => who && line.trim()), id);
      assert.equal(new Set(it.audio.map(([who]) => who)).size, part === 3 ? 2 : 1, id);
    } else {
      assert.equal(it.passage.split('___').length, part === 6 ? 2 : 1, id);
    }
  }
});

test('la longueur des choix ne donne plus la réponse dans les parties à trois options', () => {
  // Si les choix sont à égalité, la réussite attendue après mélange vaut 1 / nombre d’ex æquo.
  const score = (it, size, extreme) => {
    const lengths = it.options.map(size);
    const ties = lengths.filter(n => n === extreme(...lengths));
    return lengths[it.answer] === ties[0] ? 1 / ties.length : 0;
  };
  for (const p of [2,3,4,7]) {
    const part = TOEIC.filter(it => it.part === p);
    for (const size of [s => s.length, s => s.trim().split(/\s+/).length]) {
      for (const extreme of [Math.min, Math.max]) {
        const rate = part.reduce((total, it) => total + score(it, size, extreme), 0) / part.length;
        assert.ok(rate < 0.46, 'Partie ' + p + ' · ' + extreme.name + ' · ' + Math.round(100 * rate) + ' %');
      }
    }
  }
});

test('onze séries débutant de sept questions inédites avec rechargement, hors révisions', () => {
  let s = newState();
  s.difficulty = 1;
  const seen = new Set();
  for (let day = 0; day < 11; day++) {
    const questions = toeicItems(s, PART_IDS, 7);
    assert.deepEqual(questions.map(it => it.part).sort(), PART_IDS);
    for (const it of questions) {
      const key = it.img || it.id;
      assert.ok(it.diff <= 2 && !seen.has(key), it.id);
      seen.add(key);
      rememberToeic(s, it);
    }
    s = sanitize(JSON.parse(JSON.stringify(s)));
  }
});

function accepted(it, text) {
  const plain = text.toLowerCase().replace(/[‘’]/g, "'");
  return text.trim().split(/\s+/).length >= 3 && it.checks.every(([re]) => {
    const pattern = new RegExp(re, 'i');
    return pattern.test(plain) || pattern.test(normalize(text));
  });
}
const free = WORLD_ITEMS.filter(it => it.mode === 'answer');

test('au moins deux critères par réponse libre et tous les exemples acceptés séparément', () => {
  assert.ok(free.length >= 16);
  assert.notEqual(free.find(i => i.id === 'w1-a1').question, free.find(i => i.id === 'b1-3').question);
  for (const it of free) {
    assert.ok(new Set(it.checks.map(([re]) => re)).size >= 2, it.id);
    for (const text of it.model.split(' / ')) assert.ok(accepted(it, text), it.id + ' · ' + text);
  }
});

const samples = [
  ['w1-a1', ['I am an HVAC technician.', 'I study engineering.', 'I study at a university.', 'I’m a data analyst.', 'I work for a small company.'],
    ['I’m a banana.', 'I work in the morning.', 'I am a little tired.', 'I work in the.']],
  ['b1-3', ['I work from home.', 'I study in Paris.', 'I’m an apprentice at a small firm.'],
    ['I work very hard.', 'I am a student.', 'My bag is in Paris.']],
  ['w2-a1', ["I'd like some tea, please.", 'Can I have sparkling water?', 'May I get a coffee?'],
    ['I would like a ticket.', 'Could I have a sandwich?', 'Water is very cold.']],
  ['w4-a2', ['We’re going to play football.', 'I am going to rest.', 'I’m going to see my friends.'],
    ['I am going to.', 'They are going to play.', 'I’m going to blue.']],
  ['b4-1', ['I come from Mali and I live near Paris.', 'I am from France. I now live in London.'],
    ['I come from France.', 'I live in London.', 'I am from and I live in.']],
  ['b4-2', ['I’ve never been to London.', 'No, I haven’t. I hope to go soon.', 'Yes, I have. I visited London last year.'],
    ['I have a dog.', 'I have a bag in London.', 'I’ve lost my ticket.']],
  ['b4-3', ['We played football.', 'Last weekend I worked.', 'I went to the gym.'],
    ['The bus went past.', 'I went to.', 'We play football.']],
  ['b4-5', ['I will study English.', 'I’ll call a friend.', 'I’m going to cook dinner.'],
    ['I will tomorrow.', 'The train will leave.', 'I’m going to.']],
  ['b4-6', ['Because I need it at work.', 'Because I want to understand movies.', 'Because I like travelling.'],
    ['Because I like pizza.', 'Because it is Tuesday.', 'I want to travel.']]
];
for (const [id, yes, no] of samples) test('variantes et réponses hors sujet · ' + id, () => {
  const it = free.find(i => i.id === id);
  for (const text of yes) assert.ok(accepted(it, text), text);
  for (const text of no) assert.ok(!accepted(it, text), text);
});

test('neuf scènes verticales en WebP, au moins 720 × 1280 et moins de 150 000 octets chacune', () => {
  const scenes = new Set([...Object.values(DIALOGUE_ART), 'img/scene-lanternes.webp', 'img/scene-studio.webp']);
  assert.equal(scenes.size, 9);
  for (const file of scenes) {
    const b = readFileSync(new URL('../' + file, import.meta.url));
    assert.equal(b.toString('ascii', 0, 4), 'RIFF', file);
    assert.equal(b.toString('ascii', 8, 12), 'WEBP', file);
    assert.ok(b.length < 150000, file);
    const kind = b.toString('ascii', 12, 16);
    const [w,h] = kind === 'VP8X' ? [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]
      : kind === 'VP8L' ? [(b.readUInt16LE(21) & 16383) + 1, ((b.readUInt32LE(21) >>> 14) & 16383) + 1]
      : [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383];
    assert.ok(w >= 720 && h >= 1280 && w * 16 === h * 9, file + ' · ' + w + ' × ' + h);
  }
});

test('oral : des réponses justes d’un adulte au travail ne sont pas comptées fausses', () => {
  const item = id => WORLD_ITEMS.find(i => i.id === id);
  for (const [id, text] of [
    ['w1-a1', 'I am a work supervisor'], ['w1-a1', 'I am an estimator'], ['w1-a1', 'I am unemployed at the moment'],
    ['w2-a1', 'I’d like a sprite please'], ['w4-a2', 'I’m going to repair my car'],
    ['b4-1', 'I am French and I live in Paris'], ['b4-2', 'Yes, I have. I visited it last year.'],
    ['b4-6', 'Because it is important for my future']
  ]) assert.ok(accepted(item(id), text), id + ' : ' + text);
  assert.ok(!accepted(item('w2-a1'), 'I want a coffee please'));
  assert.ok(!accepted(item('b4-1'), 'I am tired and I live in Paris'));
});
