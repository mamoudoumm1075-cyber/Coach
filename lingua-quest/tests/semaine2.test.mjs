import test from 'node:test';
import assert from 'node:assert/strict';
import { newState, sanitize, srsAdd } from '../js/logic.js';
import { DAYS, EXPR_BY_ID, PARCOURS_ITEMS, evalLibre } from '../data/parcours.js';
import { PLACES } from '../data/conversations.js';
import { tirer, carte, etat, noter, parcoursDe } from '../js/parcours.js';

const date = '2027-01-15';
const partie = n => { const s = newState(); parcoursDe(s).jour = n; return s; };
const questions = Object.fromEntries(PARCOURS_ITEMS.map(i=>[i.id,i]));
test('contenu des deux semaines et références vers les conversations', () => {
  assert.deepEqual(DAYS.map(d=>d.n), Array.from({length:14}, (_,i)=>i+1));
  assert.deepEqual(DAYS.filter(d=>d.bilan).map(d=>d.n),[7,14]);
  assert.equal(new Set(DAYS.flatMap(d=>d.exprs)).size,42);
  for(const d of DAYS) {
    assert.ok(PLACES.find(p=>p.id===d.mission));
    assert.ok(d.exprs.every(k=>EXPR_BY_ID[k]));
    assert.equal(d.conv.length,d.bilan?0:2);
    for(const i of [d.sans,d.l1,d.l2,d.autre,...d.conv]){
      assert.ok(i.fr&&i.indice&&i.start&&i.model&&i.must.length,i.id);
      if(d.n>7)assert.ok(i.must.every(([r,c])=>r&&c));
    }
  }
  for(const k of [1,8]){
    const items=PARCOURS_ITEMS.filter(x=>{const n=Number(x.id.match(/^pc(\d+)/)[1]);return n>=k&&n<k+7;});
    for(const [type,total] of [['speak',47],['listen',28],['order',7]])assert.equal(items.filter(i=>i.type===type).length,total);
    const q=items.filter(i=>i.type==='listen');
    for(const sign of [-1,1]){
      const wins=q.filter(i=>i.options.every((o,n)=>n===i.answer||sign*(o.length-i.options[i.answer].length)<0));
      assert.ok(wins.length<=10);
    }
  }
});
test('deux semaines, 28 messages uniques, aucune répétition initiale, quatre passages par partie TOEIC par semaine',()=>{
  const vus=new Set();
  for(const depart of [1,8]){
    const parts=Array(7).fill(0);
    for(let n=depart;n<depart+7;n++){
      const s=partie(n);
      const li=tirer(s,'t',date).slice(1).map(ref=>carte(s,ref).item);
      assert.equal(li.length,8);
      assert.ok(li.every(it=>['qcm','listen'].includes(it.type)));
      for(const i of [0,2]){
        assert.ok(!vus.has(li[i].transcript));
        vus.add(li[i].transcript);
        assert.equal(li[i].msg,li[i+1].msg);
        assert.equal(li[i].id,li[i].msg+'-g');
        assert.equal(li[i+1].id,li[i].msg+'-d');
      }
      li.slice(4).forEach(i=>parts[i.part-1]++);
    }
    assert.deepEqual(parts,[4,4,4,4,4,4,4]);
  }
  assert.equal(vus.size,28);
});
test('fin des semaines 1 et 2, le bilan cible deux notions distinctes de la bonne semaine',()=>{
  for(const n of [7,14,21,28]){
    const s=partie(n);
    for(const k of ['rdv','duree'])noter(s,k,{mode:'parle',ok:false},date);
    const cartes=tirer(s,'m',date);
    const ids=n%14===0?[9,13]:[4,6];
    assert.ok(ids.every(id=>cartes.includes('item:pc'+id+'-x')));
    assert.equal(new Set(cartes).size,cartes.length);
  }
});
test('une révision de la semaine 1 ne fait pas reculer le jour 8',()=>{
  const s=partie(8);srsAdd(s,'q:pc1a-g',date);s.srs['q:pc1a-g'].due=date;
  const cartes=tirer(s,'t',date);assert.ok(cartes.includes('item:pc1a-g'));
  s.parcours.blocs.t={cartes,i:3,fini:false};
  assert.equal(etat(s,date).jour.n,8);
  assert.ok(tirer(s,'m',date).includes('item:pc8-o'));
});
test('une ancienne journée déjà ouverte garde ses repères dans les deux sens',()=>{
  for(const k of ['t','m']){
    const s=partie(8),p=s.parcours;
    p.blocs[k]={cartes:tirer(partie(1),k,date),i:2,cur:null,res:[],lu:'',fini:false};
    const lu=sanitize(JSON.parse(JSON.stringify(s)));
    assert.deepEqual(lu.parcours,p);
    assert.equal(etat(lu,date).jour.n,1);
    assert.ok(tirer(lu,k==='t'?'m':'t',date).includes(k==='t'?'item:pc1-o':'item:pc1a-g'));
    lu.parcours.fini=date;
    assert.equal(etat(lu,'2027-01-16').jour.n,9);
  }
});
test('reprise des deux blocs et ordre des choix aux jours 8 à 14',()=>{
  for(let n=8;n<=14;n++){
    const s=partie(n);
    for(const k of ['t','m']){
      const cartes=tirer(s,k,date);
      assert.ok(cartes.every(ref=>carte(s,ref)));
      s.parcours.blocs[k]={cartes,i:1,fini:false,res:[],lu:'',cur:{ordre:[2,0,1],ecoutes:1,texte:false,mot:true,indice:false,modele:false}};
    }
    assert.deepEqual(sanitize(JSON.parse(JSON.stringify(s))).parcours,s.parcours);
  }
});
const cas=[
 ['1-c2',1,'He’ll bring the plans'],['1-c2',0,'He is not bringing the plans'],
 ['2-l2',0,'I’m don’t go out'],['3-c2',1,'No, not everything.'],
 ['5-l1',1,'We have to send her the address before 12.'],['5-l1',0,'I will send the address tomorrow at noon.'],
 ['5-l1',0,'I’ll send the address today.'],['6-c1',0,'Yes'],['6-c1',1,'I started in September'],
 ['7-l1',0,'I hope to'],['7-x',1,'The UK'],
 ['8-s',1,'Could I get a quotation for 12 air filters?'],['8-s',0,'I need a price for two filters please.'],
 ['8-l1',1,'A dozen filters'],['8-l1',0,'Twelve boxes'],['8-l2',1,'How soon could they arrive?'],['8-l2',0,'I like your filters'],
 ['8-c1',1,'Email please'],['8-c1',0,'No email'],['8-c2',1,'On site'],['8-x',1,'What’s the price for 2 tickets?'],
 ['9-s',1,'I’m delayed, can we meet at 10?'],['9-s',0,'I am late'],['9-l1',1,'My train is running late'],['9-l1',0,'The train is not late'],
 ['9-l2',1,'Could we push it back to ten?'],['9-l2',0,'How about nine?'],['9-c2',1,'I’ll message you when I arrive.'],['9-c2',0,'I will text you when I will arrive'],
 ['10-s',1,'The fan broke down and I rang the engineer.'],['10-s',0,'The fan works and I called the technician.'],
 ['10-l1',1,'It got hotter.'],['10-l1',0,'It cooled down.'],['10-l2',1,'He changed the fan, not the motor'],['10-l2',0,'He replaced the motor, not the fan.'],
 ['10-c2',1,'Not yet'],['10-x',0,'Yesterday I go to the shop'],
 ['11-s',1,'I go to the gym after work but tonight I am staying at home'],['11-l1',1,'Twice a week'],['11-l1',1,'Never'],['11-l1',0,'At the office'],
 ['11-l2',1,'I’m exhausted'],['11-c1',0,'I don’t feel like to go out'],['11-c2',1,'Come over at 8.'],
 ['12-s',1,'I review the drawings and she phones our supplier.'],['12-l1',0,'She call the supplier'],['12-l1',1,'Kim contacts the supplier.'],
 ['12-l2',1,'I am looking at the drawings.'],['12-l2',0,'I check the plans.'],['12-x',1,'He plays football.'],['12-c1',1,'I am'],['12-c2',1,'Every two days'],
 ['13-s',1,'I’ve been waiting for the driver for 20 minutes.'],['13-l1',1,'Twenty minutes.'],['13-l1',0,'Since twenty minutes'],
 ['13-l2',1,'Since 10:00'],['13-l2',0,'Since ten twenty'],['13-l2',0,'I am here since ten'],['13-x',1,'For an hour'],
 ['13-c2',1,'In 15 minutes'],['13-c2',0,'Fifteen minutes ago'],
 ['14-s',1,'I want to work overseas and get more experience in the field.'],['14-l1',1,'I’m an apprentice. I hope to work abroad.'],
 ['14-l1',0,'I am work in HVAC. I hope to work abroad.'],['14-l1',0,'I work in ventilation.'],['14-l2',1,'To get 850 on the TOEIC.'],
 ['14-l2',1,'Because I want to speak fluently.'],['14-l2',0,'Because I like chocolate'],['14-x',0,'I hope to']
];
for(const [id,ok,phrase] of cas)test('parcours pc'+id+' · '+phrase,()=>{
 const r=evalLibre(questions['pc'+id],phrase);assert.equal(r.ok,!!ok,r.tip);assert.equal(!!r.tip,!ok);
});
