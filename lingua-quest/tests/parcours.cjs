/* Parcours personnel (Chromium, micro et voix simulés) : reprise, transports sans micro, réponses comptées une fois.
   Même lancement que tests/son.cjs ; accepte le chemin du fichier autonome. */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const BASE = process.argv[2] ? 'file://' + process.argv[2] : process.env.BASE || 'http://localhost:8765/';
const init = muet => {
  window.__LQ_GUARD_MS = 0;
  window.micros = 0;
  navigator.mediaDevices && (navigator.mediaDevices.getUserMedia = async () => { window.micros++; throw new DOMException('refusé', 'NotAllowedError'); });
  window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
  Object.defineProperty(window, 'speechSynthesis', { value: { cancel() {}, getVoices() { return []; }, speak(u) { setTimeout(() => muet() ? u.onerror?.({ error: 'synthesis-failed' }) : u.onend?.(), 15); } } });
  window.SpeechRecognition = window.webkitSpeechRecognition = class {
    start() { window.micros++; setTimeout(() => { this.onaudiostart?.(); if (window.dire) this.onresult?.({ results: { length: 1, 0: { 0: { transcript: window.dire }, isFinal: true } } }); this.onend?.(); }, 15); }
    stop() {} abort() {}
  };
};
(async () => {
  const b = await chromium.launch();
  try {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await c.route('https://**', r => r.abort());
    await c.addInitScript(`(${init})(() => localStorage.getItem('test-muet') === '1')`);
    let p = await c.newPage(); const errors = [];
    const ouvrir = async () => { p = await c.newPage(); p.setDefaultTimeout(7000); p.on('pageerror', e => errors.push(e.message)); await p.goto(BASE + '#/parcours'); };
    const S = () => p.evaluate(() => JSON.parse(localStorage.getItem('lingua-quest-v1')));
    const cur = () => p.evaluate(() => { const c = window.__LQ.current(); return c && { kind: c.kind, id: c.id, item: c.item && { id: c.item.id, type: c.item.type, part: c.item.part, answer: c.item.answer, words: c.item.words, must: !!c.item.must, model: c.item.model || c.item.target } }; });
    const act = a => p.locator(`#play [data-act="${a}"]`).first().click();
    const choix = () => p.locator('#play .opt').allTextContents();
    await p.goto(BASE);
    /* sauvegarde antérieure, sans parcours */
    await p.evaluate(() => { const s = window.__LQ.L.newState(); Object.assign(s, { hero: { name: 'Test', portrait: 'heros-toi', cls: 'technicien' }, placement: { d: '2026-12-01', areas: {}, rec: 1 }, xp: 5681, souvenirs: { cafe: true } }); s.streak = { count: 3, best: 9, last: '2026-12-28', jokerWeek: null }; s.srs = { 'v:work': { box: 2, due: '2099-01-01', seen: 3, ok: 2, ko: 1 } }; window.__LQ.ctx.S = s; window.__LQ.ctx.save(); });
    await p.close(); await ouvrir();
    let s = await S();
    assert.deepEqual([s.xp, s.streak.count, s.streak.best, s.srs['v:work'].box, s.souvenirs, 'parcours' in s], [5681, 3, 9, 2, { cafe: true }, false]);
    await p.goto(BASE + '#/home'); await p.click('.pc-link'); await p.waitForSelector('.pc-page');
    console.log('ok · ancienne sauvegarde intacte, parcours accessible depuis l’accueil');

    await p.click('[data-act="parcours"][data-k="t"]'); await act('next');
    await p.waitForFunction(() => JSON.parse(localStorage.getItem('lingua-quest-v1')).parcours.blocs.t.cur?.ecoutes > 0);
    assert.equal(await p.locator('#play .passage').count(), 0);
    await act('aideMot');
    const avant = { ordre: await choix(), cartes: (await S()).parcours.blocs.t.cartes, id: (await cur()).item.id };
    await p.close(); await ouvrir();
    await p.click('text=Reprendre');
    assert.deepEqual({ ordre: await choix(), cartes: (await S()).parcours.blocs.t.cartes, id: (await cur()).item.id }, avant);
    assert.match(await p.innerText('#aides'), /straight to/);
    console.log('ok · fermeture au milieu : même question, même ordre, même aide');

    const xp0 = (await S()).xp;
    await p.locator('#play .opt[data-k="0"]').click();
    s = await S(); assert.equal(s.xp, xp0 + 10);
    assert.equal(await p.locator('#fb details').count(), 0);
    await p.close(); await ouvrir(); await p.click('text=Reprendre');
    s = await S(); assert.equal(s.xp, xp0 + 10); assert.equal(s.parcours.blocs.t.res.length, 1);
    assert.equal((await cur()).item.id, 'pc1a-d');
    console.log('ok · fermeture juste après une réponse : question suivante, points comptés une fois');

    /* lire avant de répondre compte comme de la lecture ; puis « Je ne sais pas » */
    await act('aideTexte'); await p.locator('#play .opt[data-k="0"]').click();
    s = await S(); assert.deepEqual([s.parcours.notions.habitude.ecoute, s.parcours.notions.habitude.lecture], [[1, 1], [1, 1]]);
    await act('continue'); await act('jsp');
    assert.match(await p.innerText('#fb'), /Réponse attendue/);
    await act('continue');
    /* son bloqué : le texte prend le relais */
    await p.evaluate(() => localStorage.setItem('test-muet', '1'));
    await act('play'); await p.waitForSelector('#aides .passage');
    assert.match(await p.innerText('#aides'), /son n’est pas sorti/);
    await p.evaluate(() => localStorage.removeItem('test-muet'));
    for (let k = 0; k < 12 && !(await p.locator('#play .bilan').count()); k++) { const x = await cur(); await p.locator(`#play .opt[data-k="${x.item.answer}"]`).click(); await act('continue'); }
    await p.waitForSelector('.pc-points');
    assert.equal(await p.evaluate(() => window.micros), 0);
    assert.equal((await S()).parcours.blocs.t.fini, true);
    console.log('ok · bloc transports terminé au toucher, aucun accès au micro, repli sans son');

    const jour = await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('lingua-quest-v1')); return [s.streak.count, Object.values(s.days).some(d => d.done), s.sessions.length]; });
    assert.deepEqual(jour, [3, false, 0]);
    await p.close(); await ouvrir();
    assert.equal(await p.locator('[data-act="parcours"][data-k="t"]').count(), 0);
    await p.click('[data-act="parcours"][data-k="m"]');
    console.log('ok · fermeture entre les blocs : le premier reste terminé, série et bonus inchangés');

    let parles = 0, ecrits = 0, nouvelles = 0, fini = false;
    const micro = async dire => { await p.evaluate(t => { window.dire = t; }, dire); await act('mic'); };
    for (let k = 0; k < 30 && !fini; k++) {
      const x = await cur();
      if (!x) break;
      if (['stage', 'expr'].includes(x.kind)) { nouvelles += x.kind === 'expr'; await act('next'); }
      else if (x.item.type === 'order') { for (const w of x.item.words) await p.locator('#chips .wchip:not([disabled])', { hasText: new RegExp('^' + w + '$') }).first().click(); await act('checkOrder'); await act('continue'); }
      else if (x.item.id === 'pc1-r') { await micro(x.item.model); await p.waitForSelector('#fb .feedback.ok'); s = await S(); assert.deepEqual(s.parcours.notions.habitude.parle, [0, 0]); await act('continue'); }
      else if (x.item.id === 'pc1-s') {
        await micro('banana'); await p.waitForSelector('[data-act="heardNo"]');
        const xp = (await S()).xp; await act('heardNo');
        await micro(''); await p.waitForFunction(() => /Aucun mot/.test(document.querySelector('#micState').textContent));
        s = await S(); assert.equal(s.xp, xp); assert.equal(s.parcours.blocs.m.res.length, 2);
        await act('skipSpeak'); s = await S(); assert.equal(s.xp, xp); assert.deepEqual(s.parcours.notions.habitude.repete, [2, 2]);
        await act('continue');
        console.log('ok · mots incohérents, reconnaissance vide, question passée : rien n’est compté comme faute');
      } else if (x.item.id === 'pc1-l1') {
        await micro('I am arrive at eight'); await act('heardYes');
        assert.match(await p.innerText('#fb'), /Enlève « am »/);
        s = await S(); assert.equal(s.errors.at(-1).given, '(réponse libre)'); assert.ok(!JSON.stringify(s).includes('am arrive'));
        await act('continue'); assert.equal((await cur()).item.id, 'pc1-x');
        await p.locator('details.alt summary').click(); await p.fill('#speakIn', 'Usually around half past five.'); await act('speakText');
        await p.waitForSelector('#fb .feedback.ok'); ecrits++;
        s = await S(); assert.deepEqual([s.parcours.notions.habitude.parle, s.parcours.notions.habitude.ecrit], [[1, 0], [1, 1]]);
        await act('continue');
        console.log('ok · un seul conseil, nouvelle question après l’erreur, oral et clavier séparés, phrase non enregistrée');
      } else if (x.item.id === 'pc1-c1') { await micro('On site'); await p.waitForSelector('#fb .feedback.ok'); assert.match(await p.innerText('#fb'), /C’est juste/); parles++; await act('continue'); }
      else { await micro(x.item.model); await p.waitForSelector('#fb .feedback.ok'); parles++; await act('continue'); }
      fini = !!(await p.locator('#play .bilan').count());
    }
    assert.ok(fini); assert.equal(nouvelles, 3); assert.equal(parles, 3); assert.equal(ecrits, 1);
    assert.match(await p.innerText('.bilan'), /Journée 1 terminée/);
    assert.match(await p.innerText('.pc-points'), /Réussi[\s\S]*À retenir[\s\S]*Prochain objectif/i);
    await act('close'); await p.waitForSelector('.pc-page');
    assert.match(await p.innerText('.pc-page'), /s’ouvre demain/);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    s = await S(); assert.deepEqual(s.souvenirs, { cafe: true }); assert.equal(s.streak.count, 3);
    console.log('ok · réponse brève acceptée, bilan court, journée suivante demain');

    /* le lendemain : jour 2, et l’expression d’hier revient en révision */
    await p.evaluate(() => { const s = window.__LQ.ctx.S; s.parcours.fini = '2026-01-01'; for (const k of Object.keys(s.srs)) if (k.startsWith('p:')) s.srs[k].due = '2026-01-01'; window.__LQ.ctx.save(); });
    await p.close(); await ouvrir();
    assert.match(await p.innerText('.pc-page h1'), /Jour 2/);
    await p.click('[data-act="parcours"][data-k="m"]'); await act('next');
    assert.equal((await cur()).kind, 'recall'); await act('reveal'); await act('grade');
    await p.setViewportSize({ width: 320, height: 640 });
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await act('quit'); await p.waitForSelector('.pc-page');
    console.log('ok · jour suivant et révision espacée, largeur 320');
    assert.deepEqual(errors, []);
    console.log('ok · aucune exception JavaScript');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
