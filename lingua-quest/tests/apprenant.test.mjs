import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {respond,turn} from '../data/conversations.js';

const london={city:'London',ticket:'single',time:'09:00'};
const steps={
  commande:['cafe',{}], paiement:['cafe',{drink:'coffee',size:'small',place:'for here'}],
  départ:['gare',{}], quai:['gare',london],
  problème:['chantier',{}], pièce:['chantier',{issue:'noise'}],
  durée:['chantier',{issue:'noise',room:'office'}],
  créneau:['chantier',{issue:'noise',room:'office',since:'since Monday'}]
};
const expected={
  pair:{qty:2,drink:'coffee'},pairLarge:{qty:2,drink:'coffee',size:'large',place:'to go'},
  pairTea:{qty:2,drink:'tea'},pairCappuccino:{qty:2,drink:'cappuccino'},one:{drink:'coffee'},apple:{drink:'apple juice'},pairApple:{qty:2,drink:'apple juice'},
  offerTea:{offer:'tea'},offerCoffee:{offer:'coffee'},card:{pay:'card'},cash:{pay:'cash'},
  London:{city:'London'},Brighton:{city:'Brighton'},Oxford:{city:'Oxford'},
  platform:{ask:'platform'},price:{ask:'price'},blocked:{issue:'blocked'},
  blockedWC:{issue:'blocked',room:'restroom'},noFlow:{issue:'no airflow'},wc:{room:'restroom'},
  bathroom:{room:'bathroom'},few:{since:'for a few days'},twoDays:{since:'for two days'},
  monday:{since:'since Monday'},morning:{visit:'morning'},afternoon:{visit:'afternoon'}
};
const cases=readFileSync(new URL('./phrases.tsv',import.meta.url),'utf8').trim().split(/\r?\n/).slice(1);
for(const line of cases){
  const [step,text,goal]=line.split('\t');
  test(step+' · '+text,()=>{
    const [id,facts]=steps[step], r=respond(id,Object.freeze(facts),text);
    if(goal==='retry') return assert.ok(r.retry && !r.facts);
    assert.ok(expected[goal] && r.facts && r.model);
    for(const [key,value] of Object.entries(expected[goal])) assert.equal(r.facts[key],value);
    if(goal.startsWith('offer')) assert.ok(!r.facts.drink);
  });
}

test('les quantités suivent la commande jusqu’au calcul du total et au reçu',()=>{
  let facts={};
  for (const t of ['Two coffees please','Large please','to go']) facts=respond('cafe',facts,t).facts;
  assert.match(turn('cafe',facts).en,/£8/);
  const end=turn('cafe',respond('cafe',facts,'No cash, card please').facts);
  assert.deepEqual(end.slip,['two large coffees','to go','£8 · card']);
  assert.match(end.en,/Here are/);
});
test('la disponibilité du thé laisse réellement le choix',()=>{
  const {facts}=respond('cafe',{},'Do you have tea?');
  assert.match(turn('cafe',facts).en,/Yes.*tea/);
  assert.equal(turn('cafe',facts).index,0);
  assert.equal(respond('cafe',facts,'Yes please').facts.drink,'tea');
  assert.equal(respond('cafe',facts,'A latte please').facts.drink,'latte');
  assert.deepEqual(respond('cafe',facts,'No thanks').facts,{});
});
test('la réponse sur le quai dépend du départ choisi et de la destination',()=>{
  const {facts}=respond('gare',{},'Where is the train to London?');
  assert.match(turn('gare',facts).en,/platform 2 at nine or 3 at eleven/);
  assert.match(turn('gare',respond('gare',{...facts,ticket:'single',time:'11:00'},'Where is the train to London?').facts).en,/platform 3/);
});
test('les quatre nouvelles tournures du chantier se combinent',()=>{
  let facts={};
  for(const s of ['The vent is blocked','The toilet','a few days','I’m not free in the morning, so the afternoon']) facts=respond('chantier',facts,s).facts;
  assert.deepEqual(turn('chantier',facts).slip,['restroom · blocked','for a few days','Tomorrow afternoon']);
});
