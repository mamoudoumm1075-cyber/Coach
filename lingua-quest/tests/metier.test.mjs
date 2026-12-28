import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DIALOGUE_ART } from '../data/world.js';
import { respond, turn, PLACES } from '../data/conversations.js';
import {newState, sanitize} from '../js/logic.js';

const steps={
  fourniture:['fournisseur',{}], quantité:['fournisseur',{product:'filters'}],
  livraison:['fournisseur',{product:'filters',units:12}],
  confirmation:['fournisseur',{product:'filters',units:12,day:'Thursday'}],
  lot:['reunion',{}], avancement:['reunion',{task:'ducts'}],
  action:['reunion',{task:'ducts',status:'late'}],
  responsable:['reunion',{task:'ducts',status:'late',action:'keys'}]
};
const expected={
  filters:{product:'filters'},filters12:{product:'filters',units:12},vents:{product:'vents'},
  6:{units:6},12:{units:12},24:{units:24},Friday:{day:'Friday'},Thursday:{day:'Thursday'},
  email:{contact:'email'},phone:{contact:'phone'},ducts:{task:'ducts'},fans:{task:'fans'},
  late:{status:'late'},onTime:{status:'onTime'},keys:{action:'keys'},delivery:{action:'delivery'},
  me:{owner:'me'},manager:{owner:'manager'}
};
const cases=readFileSync(new URL('./metier.tsv',import.meta.url),'utf8').trim().split(/\r?\n/).slice(1);
for(const line of cases){
  const [step,text,goal]=line.split('\t');
  test(step+' · '+text,()=>{
    const [id, facts]=steps[step];
    const r=respond(id,Object.freeze(facts),text);
    if(goal==='retry') return assert.ok(r.retry && !r.facts,text);
    assert.ok(expected[goal] && r.facts && r.model);
    for(const [key,value] of Object.entries(expected[goal])) assert.equal(r.facts[key],value);
  });
}
test('aucune nouvelle image et souvenirs conservés sans nouvelle règle de points',()=>{
  const existing=Object.values(DIALOGUE_ART);
  assert.equal(new Set(PLACES.map(p=>p.art)).size,5);
  assert.ok(PLACES.slice(3).every(p=>existing.includes(p.art)));
  const s=newState();
  s.souvenirs={cafe:true,fournisseur:true,reunion:true};
  assert.deepEqual(sanitize(s).souvenirs,s.souvenirs);
});
test('les montants et la date du devis reflètent la demande du joueur',()=>{
  const a=respond('fournisseur',{},'I need twelve air filters.');
  const b=respond('fournisseur',a.facts,'Thursday please.');
  assert.match(turn('fournisseur',b.facts).en,/£96/);
  const c=respond('fournisseur',b.facts,'Please call me back.');
  assert.deepEqual(turn('fournisseur',c.facts).slip,['12 filters','Thursday · £96','Phone']);
});
test('le compte rendu garde le bon responsable et la bonne action',()=>{
  let facts={};
  for(const s of ['The fans','We’re behind schedule.','Please confirm the delivery','I’ll take care of it.']) facts=respond('reunion',facts,s).facts;
  assert.deepEqual(turn('reunion',facts).slip,['Fans · Behind schedule','Confirm delivery','You']);
});
test('24 devis possibles, avec montant et moyen de réponse',()=>{
  for(const product of ['filters','vents']) for(const n of [6,12,24])
    for(const day of ['Thursday','Friday']) for(const contact of ['Email','Phone']){
      let facts={};
      for(const text of ['Could I get a quote for '+product+'?',String(n),day,contact])
        facts=respond('fournisseur',facts,text).facts;
      assert.deepEqual(turn('fournisseur',facts).slip,[n+' '+product,day+' · £'+n*(product==='filters'?8:12),contact]);
    }
});
test('16 comptes rendus possibles',()=>{
  for(const task of ['Fans','Ducts']) for(const status of ['Behind schedule','On schedule'])
    for(const action of ['Get the keys','Confirm delivery']) for(const owner of ['You','Site manager']){
      let facts={};
      for(const text of [task,status,action,owner==='You'?'I will':owner])
        facts=respond('reunion',facts,text).facts;
      assert.deepEqual(turn('reunion',facts).slip,[task+' · '+status,action,owner]);
    }
});

test('le fournisseur fait préciser les quantités hors catalogue ou contradictoires',()=>{
  for (const q of ['twenty six','six or eight','sixty six','six or 8','one hundred and twelve'])
    assert.ok(respond('fournisseur',{product:'vents'},q).retry,q);
  assert.equal(respond('fournisseur',{},'Hello Priya, could I get twenty-four vents?').facts.units,24);
});
