/* Semaine 2 du parcours (Chromium, micro et voix simulés) : reprise, transports sans micro, réponses comptées une fois.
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
    const ouvrir = async () => { p = await c.newPage(); p.setDefaultTimeout(11000); p.on('pageerror', e => errors.push(e.message)); await p.goto(BASE + '#/parcours'); };
    const S = () => p.evaluate(() => JSON.parse(localStorage.getItem('lingua-quest-v1')));
    const cur = () => p.evaluate(() => { const c = window.__LQ.current(); return c && { kind: c.kind, id: c.id, item: c.item && { id: c.item.id, type: c.item.type, part: c.item.part, answer: c.item.answer, words: c.item.words, must: !!c.item.must, model: c.item.model || c.item.target } }; });
    const act = a => p.locator(`#play [data-act="${a}"]`).first().evaluate(b => b.click());
    await p.goto(BASE);
    await p.evaluate(()=>{
      const {ctx,L}=window.__LQ;
      ctx.S=Object.assign(L.newState(),{hero:{name:'M',portrait:'heros-toi',cls:'combattant'},placement:{rec:1,areas:{}},xp:357,
        parcours:{jour:7,blocs:{},notions:{},fini:'2025-01-02'}});
      ctx.save();
    });
    await p.close();await ouvrir();
    const bouton=async(k)=>p.locator('[data-act="parcours"][data-k="'+k+'"]').click();
    const lue=async()=>p.locator('#play .opt').allTextContents();
    for(let n=8;n<=14;n++){
      await p.waitForSelector('.pc-page');
      assert.match(await p.innerText('.pc-page .kicker'),/semaine 2/i);
      assert.ok((await p.innerText('.pc-page h1')).startsWith('Jour '+n+' '));
      assert.equal(await p.locator('.pc-days li').count(),7);
      assert.equal(await p.locator('.pc-days li.on').innerText(),String(n-7));
      for(const k of (n%2?['t','m']:['m','t'])){
        let nb=await p.evaluate(()=>window.micros);
        await bouton(k);
        let compte=0;
        for(let i=0;i<32;i++){
          if(await p.locator('#play .bilan').count())break;
          const x=await cur();
          assert.ok(x,'carte du jour '+n);
          if(['expr','stage'].includes(x.kind)){await act('next');continue;}
          if(x.kind==='recall'){await act('reveal');await p.locator('[data-act="grade"][data-g="ok"]').click();continue;}
          if(k==='t'){
            assert.ok(['listen','qcm'].includes(x.item.type));
            if(!compte)assert.equal(x.item.id,'pc'+n+'a-g');
            if(n===8&&!compte){
              await act('aideMot');
              const avant=await lue(),xp=(await S()).xp;await p.close();await ouvrir();await bouton(k);nb=0;
              assert.deepEqual(await lue(),avant);assert.equal((await S()).xp,xp);
              assert.equal((await S()).parcours.blocs.t.cur.mot,true);
            }
            await p.locator('#play .opt[data-k="'+x.item.answer+'"]').evaluate(b=>b.click());
          }else if(x.item.type==='order'){
            for(const w of x.item.words)await p.locator('#chips .wchip:not([disabled])',{hasText:new RegExp('^'+w+'$')}).first().evaluate(b=>b.click());
            await act('checkOrder');
          }else{
            assert.equal(x.item.type,'speak');
            await p.evaluate(t=>{window.dire=t;},x.item.model);
            await act('mic');
          }
          await p.waitForSelector('#fb .feedback.ok');
          await act('continue');compte++;
        }
        assert.ok((await S()).parcours.blocs[k].fini);
        if(k==='t'){assert.equal(await p.evaluate(()=>window.micros),nb);assert.equal(compte,8);}
        else assert.equal(compte,n===14?8:7);
        await act('close');await p.waitForSelector('.pc-page');
      }
      assert.ok((await S()).parcours.fini);
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      console.log('ok · jour '+n+' terminé avec les deux blocs');
      await p.evaluate(()=>{window.__LQ.ctx.S.parcours.fini='2025-01-02';window.__LQ.ctx.save();});
      await p.close();await ouvrir();
      if(n===10)await p.setViewportSize({width:320,height:640});
    }
    await p.waitForSelector('.pc-page');
    assert.match(await p.innerText('.pc-page h1'),/Jour 15/);
    assert.match(await p.innerText('.pc-page .kicker'),/semaine 3/i);
    assert.deepEqual(errors,[]);
    console.log('ok · jour 15 et nouveau cycle, aucune exception');
  } finally { await b.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
