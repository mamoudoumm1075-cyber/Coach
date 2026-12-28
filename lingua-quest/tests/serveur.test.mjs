import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {TERMS, PLACES} from '../data/conversations.js';

const src = readFileSync(new URL('../serveur/worker.js', import.meta.url));
const worker = (await import('data:text/javascript;base64,' + src.toString('base64'))).default;
const run = async (reply, query = '', env = {}) => {
  const calls = [], real = globalThis.fetch;
  globalThis.fetch = async (url, o) => { const c = {model: o.body.get('model_id'), terms: o.body.getAll('keyterms'), clean: o.body.get('no_verbatim')}; calls.push(c); return reply(c); };
  try {
    const r = await worker.fetch(new Request('https://x.test/stt' + query, {method: 'POST', headers: {'X-LQ-Code': 'c', 'Content-Type': 'audio/mp4'}, body: 'abc'}), {ELEVENLABS_API_KEY: 'k', ACCESS_CODE: 'c', ...env});
    return {calls, status: r.status, body: await r.json()};
  } finally { globalThis.fetch = real; }
};
const ok = () => Response.json({text: ' Hello. '});
const no = status => () => Response.json({}, {status});

test('serveur : modèle récent et vocabulaire nettoyé', async () => {
  const r = await run(ok, '?mots=' + encodeURIComponent('apple juice|<b>tea|tea||one two three four five six|to go'));
  assert.deepEqual(r.calls, [{model: 'scribe_v3', terms: ['apple juice', 'btea', 'tea', 'to go'], clean: 'true'}]);
  assert.equal(r.body.text, 'Hello.');
});
test('serveur : sans vocabulaire, transcription fidèle', async () => {
  const r = await run(ok);
  assert.deepEqual(r.calls, [{model: 'scribe_v3', terms: [], clean: null}]);
});
test('serveur : modèle refusé, retour au modèle sûr', async () => {
  const r = await run(c => c.model === 'scribe_v3' ? no(422)() : ok(), '?mots=tea', {STT_MODEL: 'scribe_v2'});
  assert.deepEqual(r.calls.map(c => c.model), ['scribe_v3', 'scribe_v2']);
  assert.equal(r.status, 200);
});
test('serveur : clé refusée ou limite, aucun appel répété', async () => {
  for (const s of [401, 429, 500]) { const r = await run(no(s)); assert.equal(r.calls.length, 1); assert.equal(r.body.status, s); }
});
test('vocabulaire : une liste valide par scène', () => {
  for (const p of PLACES) {
    const t = TERMS[p.id];
    assert.ok(t.length > 10 && t.length <= 60 && t.join('|').length < 1500);
    for (const w of t) assert.ok(w.length <= 50 && w.split(/\s+/).length <= 5, w);
  }
});
