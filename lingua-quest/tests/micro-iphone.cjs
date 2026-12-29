/* Simulation Chromium. Aucun vrai micro, aucun service externe, aucun secret.
   Même lancement que tests/son.cjs. À compléter sur téléphone physique. */
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const BASE = process.env.BASE || 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
  try {
    const p = await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
    p.setDefaultTimeout(7500);
    const errors = [], sent = [], hints = [];
    p.on('pageerror', e => errors.push(e.message));
    let refusal = null;
    await p.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin !== new URL(BASE).origin) return route.abort();
      if (url.pathname === '/stt') {
        if (refusal) return route.fulfill({ status:502, json:refusal });
        sent.push(route.request().postDataBuffer()?.length);
        hints.push(url.searchParams.get('mots'));
        return route.fulfill({ json:{text:'I usually wake up early. I run. I go to work.'} });
      }
      return route.continue();
    });
    await p.addInitScript(() => {
      window.__LQ_GUARD_MS = 0;
      window.SpeechRecognition = window.webkitSpeechRecognition = class {
        start(){ window.mockRec = this; }
        stop(){ this.onend?.(); }
        abort(){ this.quit = true; }
      };
    });
    await p.goto(BASE);
    await p.click('text=Commencer l’aventure');
    await p.fill('#heroName','Test');
    await p.click('[data-act="createDone"]');
    await p.click('[data-act="placementSkip"]');
    await p.waitForSelector('.home-screen');
    await p.goto(BASE+'#/oral');
    const click = act => p.locator('[data-act="'+act+'"]').first().click();
    const start = () => click('tenseOral');
    const mic = () => click('mic');
    const attempts = () => p.evaluate(()=>window.__LQ.ctx.S.skills.speaking.attempts);
    const end = async () => {await click('continue');await click('close');};
    await click('testInput');
    await p.waitForSelector('#inputLevel:visible');
    await p.waitForFunction(()=>document.querySelector('#inputLevel').value > 0);
    await p.waitForSelector('#inputLevel',{state:'hidden'});
    assert.match(await p.innerText('#inputMessage'),/Du son arrive/);
    assert.deepEqual(sent,[]);
    console.log('ok · signal local sur entrée synthétique, sans envoi du son');
    await start();await mic();
    assert.match(await p.innerText('#micState'),/Ouverture/);
    await p.evaluate(()=>{mockRec.onstart();mockRec.onaudiostart();mockRec.onspeechstart();});
    assert.match(await p.innerText('#micState'),/Voix détectée/);
    const say=(words,last)=>p.evaluate(([text,end])=>mockRec.onresult({
      results:{length:1,0:{0:{transcript:text},isFinal:end}}
    }),[words,last]);
    await say('I usually',false);
    assert.equal(await p.innerText('#micState'),'I usually');
    assert.equal(await attempts(),0);
    await say('I usually wake up early. I run. I go to work.',true);
    await p.evaluate(()=>mockRec.onend());
    await p.waitForSelector('#fb .feedback');
    assert.equal(await attempts(),1);
    assert.ok(!(await p.innerText('#fb')).includes('I usually I usually'));
    await end();
    console.log('ok · liste non itérable, mots provisoires remplacés, une seule validation');
    await start();await mic();
    await p.evaluate(()=>{mockRec.onaudiostart();mockRec.onend();});
    await p.waitForSelector('details.alt[open]');
    assert.match(await p.innerText('#micState'),/Aucun mot reconnu/);
    assert.equal(await attempts(),1);
    await mic();
    await p.evaluate(()=>mockRec.onerror({error:'not-allowed'}));
    await p.waitForSelector('details.alt[open]');
    await p.fill('#speakIn','I usually wake up early. I run. I go to work.');
    await click('speakText');
    await click('continue');
    assert.match(await p.innerText('.bilan'),/Expression écrite/);
    assert.equal(await attempts(),1);
    await click('close');
    console.log('ok · silence, refus, clavier et aucune tentative orale fictive');
    await start();await mic();await say('I usually',false);
    await p.evaluate(()=>mockRec.onend());
    await p.waitForSelector('details.alt[open]');
    assert.match(await p.innerText('#micState'),/incomplète/);
    await mic();await click('skipSpeak');await end();
    assert.equal(await attempts(),1);
    assert.ok(await p.evaluate(()=>mockRec.quit));
    console.log('ok · réponse incomplète et exercice passé, suivi inchangé');
    /* Safari iOS : isFinal peut rester à false. Second appui : les mots entendus sont notés. */
    let base = await attempts();
    await start();await mic();
    await p.evaluate(()=>mockRec.onaudiostart());
    await say('I usually wake up early. I run. I go to work.',false);
    await mic();
    await p.waitForSelector('#fb .feedback.ok');
    assert.equal(await attempts(),base+1);
    await end();
    /* Fin spontanée sans résultat final : le joueur peut valider les mots affichés. */
    await start();await mic();
    await say('I usually wake up early. I run. I go to work.',false);
    await p.evaluate(()=>mockRec.onend());
    await p.waitForSelector('#micKeep:visible');
    await click('micKeep');
    await p.waitForSelector('#fb .feedback.ok');
    assert.equal(await attempts(),base+2);
    await end();
    /* Un résultat final suivi d’une nouvelle hypothèse ne doit pas être perdu. */
    await start();await mic();
    await say('I usually wake up early. I run. I go to work.',true);
    await say('I usually wake up early. I run. I go to work. And',false);
    await p.waitForSelector('#fb .feedback.ok');
    assert.equal(await attempts(),base+3);
    await end();
    console.log('ok · mots jamais marqués « finaux » par le moteur : conservés, une seule tentative chacun');
    await p.evaluate(async()=>{(await import('./js/audio.js')).setVoiceServer(location.origin,'fake');});
    await start();await mic();
    await p.waitForSelector('#recordLevel:visible');
    await p.waitForTimeout(600);await mic();
    await p.waitForSelector('#fb .feedback');
    assert.equal(sent.length,1);assert.ok(sent[0]>0);assert.equal(await attempts(),base+4);
    await end();
    await start();await mic();
    await p.waitForSelector('#recordLevel:visible');
    await click('skipSpeak');await end();
    assert.equal(sent.length,1);assert.equal(await attempts(),base+4);
    assert.deepEqual(errors,[]);
    console.log('ok · enregistrement simulé, second appui, transcription simulée, abandon sans envoi');
    /* Pauses de l’élève : le moteur du téléphone coupe, l’appli rouvre l’écoute et recolle les morceaux. */
    await p.evaluate(async()=>{(await import('./js/audio.js')).setVoiceServer('','');});
    await p.goto(BASE+'#/conversation/cafe');
    const ask = () => p.click('[data-talk="listen"]');
    const piece = async (words,last) => {
      await p.evaluate(()=>{window.before=mockRec;mockRec.onaudiostart();});
      await say(words,last);
      await p.evaluate(()=>mockRec.onend());
    };
    const reopened = () => p.waitForFunction(()=>mockRec!==window.before);
    await ask();await piece('Can I have',true);await reopened();
    assert.match(await p.innerText('#talk-status'),/Can I have … Continue/);
    await piece('an apple juice',false);await reopened();
    await p.evaluate(()=>{mockRec.onaudiostart();});await say('please',false);
    assert.equal(await p.innerText('#talk-status'),'Can I have an apple juice please');
    await ask();
    await p.waitForFunction(()=>document.querySelector('#talk-answer').value==='Can I have an apple juice please');
    /* Terminer pendant la réouverture, puis fin automatique sans nouvelle parole. */
    await ask();await piece('A coffee please',true);await ask();
    await p.waitForFunction(()=>document.querySelector('#talk-answer').value==='A coffee please');
    await ask();await piece('A tea please',true);
    await p.waitForFunction(()=>document.querySelector('#talk-answer').value==='A tea please');
    /* Enregistrement pour le serveur : 5 s de silence au milieu, à voix douce, ne coupent rien. */
    await p.evaluate(async()=>{
      window.level=0.006;
      AnalyserNode.prototype.getFloatTimeDomainData=function(a){a.fill(window.level);};
      (await import('./js/audio.js')).setVoiceServer(location.origin,'fake');
    });
    const before = sent.length;
    await ask();await p.waitForSelector('#talk-meter:visible');
    await p.evaluate(()=>{window.level=0.0005;});await p.waitForTimeout(300);
    await p.evaluate(()=>{window.level=0.006;});await p.waitForTimeout(500);
    await p.evaluate(()=>{window.level=0.0005;});await p.waitForTimeout(5000);
    assert.match(await p.innerText('#talk-status'),/Je n’entends plus rien/);
    assert.equal(sent.length,before);
    await p.evaluate(()=>{window.level=0.006;});
    await p.waitForFunction(()=>/Prends ton temps/.test(document.querySelector('#talk-status').textContent));
    await ask();
    await p.waitForFunction(()=>document.querySelector('#talk-answer').value.startsWith('I usually'));
    assert.equal(sent.length,before+1);
    /* Le vocabulaire de la scène aide la conversation, jamais l’exercice de prononciation. */
    assert.equal(hints[0],null);
    assert.ok(hints.at(-1).split('|').includes('apple juice'));
    console.log('ok · pauses au milieu de la phrase : rien n’est coupé, avec ou sans serveur');
    /* Transcription refusée par ElevenLabs : vraie raison affichée, voix conservées, raison rappelée au second essai. */
    await p.goto(BASE+'#/conversation/cafe');
    const talk = () => p.click('[data-talk="listen"]');
    for (const [status,expected] of [[422,/STT_MODEL sur scribe_v2/],[401,/Speech to Text/]]) {
      refusal = {error:'elevenlabs',status};
      await p.evaluate(async()=>{(await import('./js/audio.js')).setVoiceServer(location.origin,'fake');});
      await talk();await p.waitForSelector('#talk-meter:visible');await talk();
      await p.waitForFunction(()=>/ElevenLabs/.test(document.querySelector('#talk-status').textContent));
      assert.match(await p.innerText('#talk-status'),expected);
      assert.equal(await p.evaluate(async()=>(await import('./js/audio.js')).voiceMode()),'elevenlabs');
      await talk();await p.evaluate(()=>{mockRec.onaudiostart();mockRec.onend();});
      await p.waitForFunction(()=>/ElevenLabs/.test(document.querySelector('#talk-status').textContent));
      assert.match(await p.innerText('#talk-status'),expected);
    }
    refusal = null;
    await p.evaluate(async()=>{(await import('./js/audio.js')).setVoiceServer(location.origin,'fake');});
    await talk();await p.waitForSelector('#talk-meter:visible');await talk();
    await p.waitForFunction(()=>document.querySelector('#talk-answer').value.startsWith('I usually'));
    assert.deepEqual(errors,[]);
    console.log('ok · transcription refusée : raison affichée, voix conservées, reprise après correction');
    await p.evaluate(async()=>{(await import('./js/audio.js')).setVoiceServer('','');});
    /* Une épreuve entièrement passée ne doit pas décerner le badge du jour. */
    await p.goto(BASE+'#/home');
    await click('daily');
    let skips = 0;
    for (let k=0;k<30 && !(await p.locator('#play .bilan').count());k++) {
      const current = await p.evaluate(()=>window.__LQ.current());
      const act = async a => p.locator('#play [data-act="'+a+'"]').first().click();
      if (current.kind === 'stage' || current.kind === 'learn') { await act('next'); continue; }
      if (current.kind === 'recall') { await act('reveal');await act('grade');continue; }
      if (current.item.type === 'speak') { await act('skipSpeak');skips++; }
      else { await p.locator('#play [data-act="pick"][data-k="'+current.item.answer+'"]').click(); }
      await act('continue');
    }
    assert.equal(skips,4);
    assert.match(await p.innerText('.bilan'),/Session partielle/);
    assert.equal(await attempts(),base+4);
    assert.equal(await p.evaluate(()=>window.__LQ.ctx.S.badges.includes('first-session')),false);
    assert.deepEqual(errors,[]);
    console.log('ok · quatre exercices oraux passés, aucun badge ni essai oral supplémentaire');
  } finally { await b.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
