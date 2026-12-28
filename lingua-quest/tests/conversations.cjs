/* Depuis lingua-quest, node tests/conversations.cjs [chemin absolu du HTML] */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const BASE=process.argv[2]?'file://'+process.argv[2]:process.env.BASE||'http://127.0.0.1:8765/';
(async()=>{
 const b=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 try{
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 const errors=[],posts=[];
 p.setDefaultTimeout(7500);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('request',r=>{if(r.method()==='POST')posts.push(r.url())});
 await p.route('https://**',r=>r.abort());
 await p.addInitScript(()=>{
   window.SpeechRecognition=window.webkitSpeechRecognition=class {
     start(){window.testRec=this;this.onaudiostart()}
     abort(){this.aborted=true}
     stop(){this.onend?.()}
   };
   window.sayPartial=text=>testRec.onresult({results:[{0:{transcript:text},isFinal:false}]});
   Object.defineProperty(navigator,'standalone',{value:true});
 });
 const click=k=>p.click('[data-talk="'+k+'"]');
 const send=async text=>{await p.fill('#talk-answer',text);await p.press('#talk-answer','Enter')};
 const open=async k=>{await p.click('a[href="#/conversation/'+k+'"]');await p.waitForSelector('#talk-answer')};
 const noWide=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
 await p.goto(BASE);await p.click('text=Essayer une conversation');await p.waitForSelector('.talk-menu');
 assert.equal(await p.locator('.talk-destination').count(),5);
 await noWide(); await open('cafe');await click('hint');await click('translate');
 assert.ok(await p.isVisible('#talk-tip'));assert.ok(await p.isVisible('#talk-fr'));
 await send('<img src=x onerror=alert()>');
 assert.match(await p.textContent('#talk-status'),/pas compris/);
 console.log('ok · accueil, aide bilingue et réponse hors sujet');
 await p.fill('#talk-answer',''); await click('listen'); await p.evaluate(()=>testRec.onend());
 await p.waitForFunction(()=>document.querySelector('#talk-status').textContent.includes('icône'));
 assert.equal(await p.inputValue('#talk-answer'),'');
 await click('listen');await p.evaluate(()=>{sayPartial('I want coffee');testRec.onerror({error:'network'})});
 await p.waitForFunction(()=>document.getElementById('talk-answer').value==='I want coffee');
 assert.equal(await p.locator('.talk-steps .done').count(),0);
 await click('send'); await click('undo'); await send('I want a large coffee to go');
 assert.match(await p.textContent('.talk h1'),/£4/);
 console.log('ok · fin sans mots, erreur après hypothèse, validation explicite et retour à la réponse précédente');
 await click('listen');await p.evaluate(()=>sayPartial('by card'));await click('listen');await click('send');
 await p.waitForSelector('.talk-pass');assert.match(await p.textContent('.talk-pass'),/1 réponse au micro · 1 au clavier/);
 assert.match(await p.textContent('.talk-recap'),/poliment/);
 await click('hard'); assert.match(await p.textContent('.talk-help'),/À toi de répondre/);
 console.log('ok · un seul tour pour trois détails, distinction oral et écrit, bilan et nouvelle partie');
 await click('sample'); await p.waitForSelector('#talk-meter:visible');await p.waitForTimeout(720);await click('sample');
 await p.waitForSelector('.talk audio:visible');
 assert.ok(await p.evaluate(()=>document.querySelector('.talk audio').src.startsWith('blob:')));
 await p.evaluate(async()=>{const a=document.querySelector('.talk audio');await a.play();a.pause()});
 await send('A coffee please.');assert.equal(await p.isVisible('.talk audio'),false);
 assert.deepEqual(posts,[]);
 console.log('ok · entrée synthétique, essai local réécouté, aucun envoi HTTP, lecteur fermé au tour suivant');
 await click('listen');await p.click('.talk-back');await p.waitForSelector('.talk-menu');
 assert.ok(await p.evaluate(()=>testRec.aborted));
 await p.setViewportSize({width:320,height:667});await noWide();await open('gare');await noWide();
 for(const x of ['London','single','nine thirty'])await send(x);
 assert.match(await p.textContent('#talk-status'),/pas compris/);
 await send('nine');await send('What is the price?');
 await p.waitForSelector('.talk-pass');assert.match(await p.textContent('.talk h1'),/£18/);await noWide();
 console.log('ok · annulation au départ, largeur 320, horaire non proposé refusé et tarif cohérent');
 await p.click('.talk-back');await p.click('a[href="#/welcome"]');await p.click('text=Commencer l’aventure');
 await p.fill('#heroName','Test');await p.click('[data-act="createDone"]');await p.click('[data-act="placementSkip"]');
 await p.waitForSelector('.home-screen');await p.goto(BASE+'#/learn');await p.click('.chat-link');await open('chantier');
 const before=await p.evaluate(()=>[__LQ.ctx.S.xp,__LQ.ctx.S.streak,__LQ.ctx.S.skills.speaking]);
 for(const x of ['The fan is very noisy in the office','For two days','Tomorrow morning'])await send(x);
 await p.waitForSelector('.talk-pass');await noWide();assert.match(await p.textContent('.talk-pass'),/office/);
 await p.reload();await p.waitForSelector('#talk-answer');
 const current=await p.evaluate(()=>JSON.parse(localStorage.getItem('lingua-quest-v1')));
 assert.deepEqual([current.xp,current.streak,current.skills.speaking],before);
 assert.deepEqual(current.souvenirs,{chantier:true}); assert.ok(!JSON.stringify(current).includes('very noisy'));
 console.log('ok · chantier, souvenir après rechargement, XP, série et oral intacts, aucune réplique dans la sauvegarde');
 await p.click('.talk-back');await noWide();await open('fournisseur');
 for(const x of ['I need twelve air filters.', 'Thursday please.', 'Could you call me back?']) await send(x);
 await p.waitForSelector('.talk-pass');assert.match(await p.textContent('.talk-pass'),/Thursday · £96/);await noWide();
 console.log('ok · demande de devis pour douze filtres, livraison et montant');
 await p.click('.talk-back');await open('reunion');
 for(const x of ['The fans','We’re not on schedule','Can you confirm the delivery?','The site manager will handle it.']) await send(x);
 await p.waitForSelector('.talk-pass');assert.match(await p.textContent('.talk-pass'),/Site manager/);await noWide();
 await p.reload();await p.waitForSelector('#talk-answer');
 const after=await p.evaluate(()=>__LQ.ctx.S);
 assert.deepEqual(after.souvenirs,{chantier:true,fournisseur:true,reunion:true});
 assert.deepEqual([after.xp,after.streak,after.skills.speaking],before);
 console.log('ok · compte rendu, trois souvenirs après rechargement et points inchangés');
 assert.deepEqual(errors,[]); console.log('ok · aucune exception JavaScript');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
