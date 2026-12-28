import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PLACES, turn, respond } from '../data/conversations.js';
import { newState, sanitize } from '../js/logic.js';

function play(id,...words) {
  let facts={};
  for (const word of words) {
    const r=respond(id,facts,word);
    assert.ok(r.facts && r.model,word+' · '+r.retry);
    facts=r.facts;
  }
  return turn(id,facts);
}
test('café, une phrase peut déjà donner trois détails',()=>{
  const order='I’d like a large coffee to go, please.';
  assert.equal(play('cafe',order).key,'pay');
  assert.deepEqual(play('cafe',order,'By card, please.').slip,['large coffee','to go','£4 · card']);
  assert.deepEqual(play('cafe','I want a tea','small','For here','cash').slip,['small tea','for here','£2 · cash']);
  assert.match(respond('cafe',{},'I want coffee').advice,/poliment/);
});
test('gare, horaires et réponses changent selon le trajet et la question',()=>{
  const ticket='A return ticket to Oxford, please.';
  assert.match(play('gare',ticket,'The later one.','Which platform?').en,/platform 5/);
  assert.match(play('gare','London','One way','9:00','How much is it?').en,/£18/);
  assert.ok(respond('gare',{city:'Brighton',ticket:'single'},'nine thirty').retry);
});
test('chantier, type de problème, pièce, durée et rendez-vous',()=>{
  assert.deepEqual(play('chantier','The fan is noisy in the bathroom','Since yesterday','Tomorrow morning').slip,['bathroom · noise','since yesterday','Tomorrow morning']);
  assert.deepEqual(play('chantier','There’s no air coming out of the vent.','In the kitchen.','For two days.','After lunch.').slip,['kitchen · no airflow','for two days','Tomorrow afternoon']);
  assert.match(respond('chantier',{issue:'noise',room:'office'},'since two days').advice,/durée/);
});
test('ambiguïté, négation, mot hors sujet, demande de répétition et correction',()=>{
  for (const s of ['I like my cat','I don’t want coffee','Tea or coffee?','My sister wants coffee.','']) assert.ok(respond('cafe',{},s).retry,s);
  assert.ok(respond('chantier',{},'The fan is not noisy').retry);
  assert.ok(respond('gare',{},'Could you repeat that, please?').repeat);
  const old=Object.freeze({drink:'tea'});
  assert.ok(respond('cafe',old,'a large coffee').retry);
  assert.equal(respond('cafe',old,'large').facts.drink,'tea');
});
test('les exemples proposés terminent chaque mission et les scènes respectent le budget',()=>{
  for(const p of PLACES){
    let facts={};
    for(let i=0;i<4;i++){
      const q=turn(p.id,facts);
      assert.equal(q.index,i);
      const r=respond(p.id,facts,q.example);
      assert.ok(r.facts,q.example);facts=r.facts;
    }
    assert.ok(turn(p.id,facts).done);
    const img=readFileSync(new URL('../'+p.art,import.meta.url));
    assert.ok(img.length<150000);
    assert.equal(img.toString('ascii',8,12),'WEBP');
  }
});
test('compatibilité des sauvegardes et liste fermée de souvenirs sans texte libre',()=>{
  const s=newState();
  assert.ok(!('souvenirs' in sanitize(s)));
  s.souvenirs={cafe:true,gare:'oui',chantier:false,words:'private'};
  assert.deepEqual(sanitize(s).souvenirs,{cafe:true});
});

test('formulations naturelles : prénom, sans sucre, forme longue, durées courantes',()=>{
  const ok=(id,facts,text,key,value)=>assert.equal(respond(id,facts,text).facts?.[key],value,text);
  ok('cafe',{},'Hello Leo, could I have a large latte to go please?','drink','latte');
  ok('cafe',{},'I would like one coffee with no sugar','drink','coffee');
  ok('cafe',{},'Good morning, I’d like a coffee without sugar','drink','coffee');
  ok('gare',{},'Hi Marcus, I need a ticket for London','city','London');
  ok('gare',{city:'London',ticket:'single',time:'09:00'},'I’d like to know the price','ask','price');
  ok('chantier',{},'The fan does not work','issue','no airflow');
  ok('chantier',{},'There is a strange noise','issue','noise');
  const q={issue:'noise',room:'kitchen'};
  ok('chantier',q,'Since Monday','since','since Monday');
  ok('chantier',q,'for 2 weeks','since','for two weeks');
  ok('chantier',q,'for a month','since','for a month');
  for(const no of ['I don’t want coffee','No coffee, thanks']) assert.ok(respond('cafe',{},no).retry,no);
  assert.ok(respond('chantier',{},'There is no noise').retry);
});
