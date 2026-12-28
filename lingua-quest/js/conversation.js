/* Conversation libre dans un scénario guidé. Seuls les souvenirs gagnés sont conservés.
   Une phrase reconnue est proposée au joueur avant tout envoi au personnage. */
import { PLACES, turn, respond, TERMS } from '../data/conversations.js';
import { ctx } from './ctx.js';
import { esc, icon } from './ui.js';
import { listen, finishListening, stopListening, sttAvailable, micByServer, speak, stopSpeaking,
  ttsAvailable, localSample, canSample, sttMessage } from './audio.js';

const findPlace = id => PLACES.find(p => p.id === id);
const earned = id => ctx.S.souvenirs?.[id] === true;
const arrow = '<svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V4m-7 7 7-7 7 7"/></svg>';
const photo = place => `<img alt="" src="${place.art}" decoding="async">`;

export function conversationLink() {
  const count = PLACES.filter(p=>earned(p.id)).length;
  return `<a class="chat-link" href="#/conversation">
    <span class="chat-faces">${PLACES.slice(0,3).map(photo).join('')}</span>
    <span><b>Conversations</b><small>${count ? count+' / '+PLACES.length+' souvenirs' : 'Vie quotidienne et chantier'}</small></span>
    ${icon('chevron',19)}</a>`;
}

export function conversationHTML(id) {
  const place = findPlace(id);
  if (place) return `<section class="talk" id="talk" style="--accent:${place.color}"></section>`;
  const count = PLACES.filter(p=>earned(p.id)).length;
  return `<section class="talk-menu">
    <div class="talk-tools"><a href="#/${ctx.S.hero?'learn':'welcome'}">${icon('back',17)} Retour</a>
      ${ctx.S.hero?`<span>${icon('star',15)} ${count} / ${PLACES.length} souvenirs</span>`:'<span>Essai libre</span>'}</div>
    <h1 class="display sm">Conversations</h1>
    <p>Réponds en anglais avec tes mots, au micro ou au clavier. Chaque personnage a quatre choses à comprendre.</p>
    ${PLACES.map((p,i)=>`<a href="#/conversation/${p.id}" style="--accent:${p.color}" class="talk-destination">
      ${photo(p)}
      <span class="talk-tint"></span>
      <span class="talk-location">
        <small>0${i+1} &nbsp;·&nbsp; ${p.rank}</small>
        <strong>${p.title}</strong>
        <span>${p.goal}</span>
        <span class="talk-person">${earned(p.id)?icon('star',14):icon('mic',14)} ${p.who} ${icon('chevron',14)}</span>
      </span>
    </a>`).join('')}
    <p class="talk-note">${ctx.S.hero?'Les souvenirs sont réservés à ces missions. Ton XP et ta série restent inchangés.':'Crée un héros pour garder tes souvenirs.'} Scénarios guidés, tarifs et horaires fictifs.</p>
  </section>`;
}

export function mountConversation(id) {
  const place = findPlace(id), el = document.getElementById('talk');
  if (!el || !place) return;
  let quietTimer, facts={}, history=[], assisted=true, pronunciation='', generation=0, listening=false, clip='', saved=false;
  const $ = sel => el.querySelector(sel);
  const control = key => $('[data-talk="'+key+'"]');
  const message = s => { if ($('#talk-status')) $('#talk-status').textContent=s; };
  function dropClip() {
    const player=$('audio');
    if(player) { player.pause(); player.removeAttribute('src'); player.hidden=true; }
    if(clip) URL.revokeObjectURL(clip);
    clip='';
  }
  function stop() {
    generation++;
    clearTimeout(quietTimer);
    if (listening) stopListening();
    listening=false;
    stopSpeaking();
    dropClip();
  }
  const header = q => `<header class="talk-head">
    <a href="#/conversation" class="talk-back" aria-label="Retour aux conversations">${icon('back')}</a>
    <span>${place.title}</span>
    <div class="talk-steps" aria-label="${place.labels.filter((_,i)=>q.done || i<q.index).length} éléments compris sur 4">
      ${place.labels.map((_,n)=>`<i class="${n===q.index?'now':n < (q.index??4)?'done':''}"></i>`).join('')}
    </div>
  </header>`;
  const tools = () => `<div class="talk-controls">
    <button data-talk="say">${icon('speaker',16)} Écouter</button>
    <button data-talk="slow">${icon('repeat',15)} Ralenti</button>
    <button data-talk="translate" aria-expanded="false" aria-controls="talk-fr">Traduire</button>
  </div>`;
  function paint() {
    stop();
    pronunciation='';
    const q=turn(id,facts), prev=history[history.length-1];
    el.classList.toggle('finished',!!q.done);
    el.innerHTML=`<div class="talk-portrait">${photo(place)}</div>${header(q)}
      <div class="talk-panel">
        <div class="talk-name">${place.who}</div>
        <h1 lang="en" aria-live="polite">${esc(q.en)}</h1>
        <p id="talk-fr" hidden>${esc(q.fr)}</p>
        ${tools()}
        ${q.done ? recap(q) : form(q,prev)}
      </div>`;
    $('audio')?.addEventListener('play',stopSpeaking);
    window.scrollTo(0,0);
  }
  function form(q,prev) {
    const mic=sttAvailable(), sample=canSample();
    return `<div class="talk-help">
        <button data-talk="hint" aria-expanded="false" aria-controls="talk-tip">
          <span>${assisted?q.goal:'À toi de répondre'}</span><b>${icon('eye',15)} Indice</b></button>
        <div id="talk-tip" hidden><p>${assisted?'':q.goal+' '}${esc(q.words)}</p>
          <button data-talk="example" lang="en">${icon('speaker',16)} ${esc(q.example)}</button></div>
      </div>
      ${prev?`<div class="talk-prev"><span>Toi</span><span lang="en">${esc(prev.text)}</span><button aria-label="Reprendre ma dernière réponse" data-talk="undo">${icon('repeat',15)}</button></div>`:''}
      <div class="talk-box">
        <input id="talk-answer" aria-label="Ta réponse en anglais" placeholder="Ta réponse en anglais…" lang="en-US" type="text" maxlength="240" autocomplete="off" enterkeyhint="send">
        <button data-talk="send" disabled aria-label="Envoyer ma réponse">${arrow}</button>
      </div>
      <p role="status" id="talk-status">${mic?'':'Utilise le clavier ou sa dictée anglaise.'}</p>
      <progress id="talk-meter" max="1" value="0" aria-label="Volume capté" hidden></progress>
      <div class="talk-voice">
        ${mic?`<button class="btn primary" data-act="mic" data-talk="listen">${icon('mic',20)} Parler</button>`:''}
        ${sample?`<button class="btn ghost" data-act="mic" data-talk="sample">${icon('repeat',17)} M’enregistrer</button>`:''}
        <button class="btn ghost" data-talk="cancel" hidden>Annuler</button>
      </div>
      <audio controls playsinline preload="metadata" hidden aria-label="Réécouter mon essai"></audio>
      <p class="talk-note">${mic ? (micByServer()?'« Parler » envoie ta voix à ton serveur ElevenLabs.':'« Parler » utilise la reconnaissance du navigateur.') : ''}
        ${sample?'« M’enregistrer » garde un essai sur l’appareil jusqu’à ta prochaine réponse ou ta sortie.':''}</p>
      ${prev?'<button class="talk-reset" data-talk="reset">Recommencer la scène</button>':''}`;
  }
  function recap(q) {
    const count=history.filter(h=>h.mic).length;
    return `<p role="status" id="talk-status"></p><section class="talk-pass">
      <small>${icon('star',16)} ${place.seal} · Mission réussie</small>
      <div lang="en">${q.slip.map(s=>`<strong>${esc(s)}</strong>`).join('')}</div>
      <p>${count} réponse${count===1?'':'s'} au micro · ${history.length-count} au clavier</p>
    </section>
    <section class="talk-recap"><h2>À retenir</h2>
      ${history.map((h,n)=>`<article>
        <p class="talk-quote">Toi · <span lang="en">${esc(h.text)}</span></p>
        ${h.advice?`<p>${h.advice}</p>`:''}
        <button data-talk="model" data-index="${n}" lang="en">${icon('speaker',18)} ${esc(h.model)}</button></article>`).join('')}
    </section>
    <button class="btn primary" data-talk="hard">${icon('repeat',18)} Rejouer sans les consignes</button>
    <a href="#/conversation" class="btn ghost">Autres conversations</a>`;
  }
  function send() {
    const input=$('#talk-answer');
    if (!input || listening || !input.value.trim()) return;
    // Une lecture précédente ne doit plus remplacer le retour sur cette réponse.
    generation++;
    stopSpeaking();
    const result=respond(id,facts,input.value);
    if(result.retry) {
      message(result.retry);
      if(result.repeat) { input.value=''; control('send').disabled=true; readAloud(turn(id,facts).en,true); }
      else { input.focus(); input.select(); }
      return;
    }
    history.push({...result,before:facts,mic:!!pronunciation && input.value===pronunciation});
    facts=result.facts;
    const q=turn(id,facts);
    if(q.done && ctx.S.hero && !saved) {
      ctx.S.souvenirs={...ctx.S.souvenirs,[id]:true};
      ctx.save();
      saved=true;
    }
    paint();
    if(ttsAvailable() && ctx.S.settings.sound) readAloud(q.en);
  }
  async function readAloud(text,slow=false) {
    if(listening) return;
    $('audio')?.pause();
    const g=++generation;
    const rate=ctx.S.settings.rate;
    const ok=await speak(text,{slot:place.id==='chantier'||place.id==='reunion'?0:1,rate:slow?Math.min(0.75,rate*0.8):rate});
    if(g===generation && ok===false && !$('#talk-status')?.textContent) message('Audio indisponible. La phrase reste affichée.');
  }
  function busy(mode) {
    const active=!!mode;
    $('#talk-answer').disabled=active;
    control('send').disabled=active || !$('#talk-answer').value.trim();
    for(const k of ['say','slow','example','undo','reset']) if(control(k))control(k).disabled=active;
    for(const k of ['listen','sample']) {
      const button=control(k);
      if(!button) continue;
      button.hidden=active && k!==mode;
      button.disabled=active;
      button.classList.toggle('is-recording',active && mode===k);
      button.innerHTML=active ? 'Terminer' : k==='listen'?icon('mic',20)+' Parler':icon('repeat',17)+' M’enregistrer';
    }
    control('cancel').hidden=!active;
    $('#talk-meter').hidden=true;
  }
  async function start(mode) {
    if (listening) { finishListening(); return; }
    stop();
    const token=generation, local=mode==='sample', input=$('#talk-answer');
    const onPhase=(phase,value)=>{
      if(token!==generation) return;
      if(phase==='level') {
        const m=$('#talk-meter');
        m.hidden=false; m.value=value;
        return;
      }
      control(mode).disabled=['opening','transcription'].includes(phase);
      if(['words','pause','transcription'].includes(phase)) clearTimeout(quietTimer);
      const text={ready:'Dis ta phrase en anglais.',listening:'Micro ouvert. Parle puis touche Terminer.',voice:'Voix détectée…',
        record:local?'Parle pendant six secondes, puis réécoute-toi.':'Prends ton temps. Touche Terminer quand tu as fini.',silence:'Je n’entends plus rien. Continue, ou touche Terminer.',transcription:'Transcription en cours…'};
      message(phase==='words'?value:phase==='pause'?value+' … Continue, ou touche Terminer.':text[phase]||'Ouverture du micro…');
    };
    listening=true; busy(mode);
    message('Ouverture du micro…');
    if(!local && !micByServer()) quietTimer=setTimeout(()=>{
      if(token===generation && listening) message('Toujours aucun mot. Touche Annuler pour essayer la dictée du clavier en anglais.');
    },5500);
    try {
      if(local) {
        const blob=await localSample(onPhase);
        if(token!==generation) return;
        const player=$('audio');
        clip=URL.createObjectURL(blob);
        player.src=clip; player.hidden=false;
        message('Réécoute-toi, puis dicte ou écris ta réponse. Cet essai reste ici.');
        player.scrollIntoView({block:'nearest'});
      } else {
        const text=await listen({lang:'en-US',onPhase,terms:TERMS[id]});
        if(token!==generation) return;
        input.value=pronunciation=text.slice(0,240);
        message('Vérifie les mots, puis envoie. Un mot est faux ? Corrige-le ou touche Parler.');
      }
    } catch(e) {
      if(token!==generation) return;
      if(e.heard) {
        input.value=pronunciation=e.heard.slice(0,240);
        message('Mots partiels. Vérifie-les avant de valider.');
      } else {
        const text=sttMessage(e) || 'Micro indisponible. Essaie la dictée en anglais.';
        const standalone=navigator.standalone || matchMedia('(display-mode: standalone)').matches;
        message(!e.detail && !local && standalone && ['no-start','no-speech','service-not-allowed'].includes(e.message)
          ? 'Aucun mot reçu depuis l’icône. Touche le champ et utilise la dictée du clavier anglais, ou essaie dans Safari.' : text);
      }
    } finally {
      if(token===generation) { clearTimeout(quietTimer); listening=false; busy(''); }
    }
  }
  function cancel() {
    stop(); busy(''); message('Écoute annulée.');
  }
  function click(e) {
    const b=e.target.closest('[data-talk]');
    if(!b || b.disabled || !el.contains(b)) return;
    const k=b.dataset.talk;
    // Le gestionnaire de page ne doit pas interpréter le micro comme celui d’une autre séance.
    e.stopPropagation();
    if(k==='listen'||k==='sample') return start(k);
    if(k==='cancel') return cancel();
    if(k==='send') return send();
    if(k==='translate'||k==='hint') {
      const box=$('#'+b.getAttribute('aria-controls'));
      box.hidden=!box.hidden;
      b.setAttribute('aria-expanded',String(!box.hidden));
      if(!box.hidden) box.scrollIntoView({block:'nearest'});
      return;
    }
    if(k==='undo') {
      const last=history.pop();
      facts=last.before; paint();
      $('#talk-answer').value=last.text;
      control('send').disabled=false;
      return;
    }
    if(k==='reset'||k==='hard') {
      assisted=k!=='hard'; history=[]; facts={}; paint(); return;
    }
    const q=turn(id,facts);
    if(k==='model') return readAloud(history[Number(b.dataset.index)].model,true);
    readAloud(k==='example'?q.example:q.en,k==='slow'||k==='example');
  }
  el.addEventListener('click',click);
  el.addEventListener('input',e=>{
    if(e.target.id!=='talk-answer') return;
    generation++;
    pronunciation='';
    control('send').disabled=!e.target.value.trim()||listening;
    message('');
  });
  el.addEventListener('keydown',e=>{
    if(e.key==='Enter' && !e.isComposing && e.target.id==='talk-answer') { e.preventDefault(); send(); }
  });
  const hide=()=>{ if(listening) cancel(); else stop(); };
  const visibility=()=>{if(document.hidden) hide();};
  window.addEventListener('pagehide',hide);
  document.addEventListener('visibilitychange',visibility);
  paint();
  return ()=>{
    stop();
    window.removeEventListener('pagehide',hide);
    document.removeEventListener('visibilitychange',visibility);
  };
}
