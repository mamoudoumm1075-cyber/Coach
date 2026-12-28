/* Conversations guidées hors ligne. Les choix sont des intentions formulées librement.
   Le personnage n’énonce que les faits qu’il a compris. Aucun texte du joueur ne part en synthèse. */
export const PLACES = [
  { id: 'cafe', who: 'Leo Hart', title: 'Au Copper Cup', goal: 'Commander une boisson', art: 'img/parole-leo.webp', color: '#ffc483', rank: 'Découverte', seal: 'Reçu du café', labels: ['Boisson', 'Taille', 'Service', 'Paiement'] },
  { id: 'gare', who: 'Marcus Osei', title: 'Le prochain départ', goal: 'Prendre le bon train', art: 'img/parole-marcus.webp', color: '#76e5ec', rank: 'En ville', seal: 'Billet de train', labels: ['Destination', 'Billet', 'Départ', 'Question'] },
  { id: 'chantier', who: 'Nora Vance', title: 'Sur le chantier', goal: 'Signaler un souci de ventilation', art: 'img/parole-nora.webp', color: '#d3b1ff', rank: 'Métier', seal: 'Bon de visite', labels: ['Problème', 'Pièce', 'Durée', 'Visite'] }
];

const clean = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[’'‘]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
// Une réponse ambiguë demande une précision. On ne choisit jamais la première valeur par défaut.
function choice(s, pairs) {
  const matches = pairs.filter(([,re]) => re.test(s));
  return matches.length === 1 ? matches[0][0] : matches.length ? '?' : '';
}
const drink = s => choice(s, [
  ['coffee', /\b(?:coffee|coffees)\b/], ['tea', /\btea\b/], ['latte', /\blatte\b/],
  ['cappuccino', /\bcappuccino\b/], ['hot chocolate', /\bhot chocolate\b/],
  ['espresso', /\bespresso\b/], ['orange juice', /\borange juice\b/], ['water', /\bwater\b/]
]);
const size = s => choice(s, [['small', /\b(?:small|little)\b/], ['medium', /\b(?:medium|regular)\b/], ['large', /\b(?:large|big)\b/] ]);
const place = s => choice(s, [['to go', /\b(?:to go|take ?away|take out|take it away|take it with me)\b/], ['for here', /\b(?:here|eat in|drink in|stay in)\b/] ]);
const pay = s => choice(s, [['card', /\b(?:card|contactless|apple pay|credit|debit|my phone)\b/], ['cash', /\b(?:cash|coins|notes)\b/] ]);
const city = s => choice(s, [['London', /\blondon\b/], ['Oxford', /\boxford\b/], ['Brighton', /\bbrighton\b/]]);
const ticket = s => choice(s, [['single', /\b(?:single|one way|oneway)\b/], ['return', /\b(?:return|round trip|both ways)\b/] ]);
const departure = s => choice(s, [['09:00', /\b(?:9|09|nine|first|earlier|early)\b/], ['11:00', /\b(?:11|eleven|second|later)\b/] ]);
const rooms = s => choice(s, [['kitchen', /\bkitchen\b/], ['bathroom', /\b(?:bathroom|shower room)\b/], ['bedroom', /\bbedroom\b/], ['office', /\boffice\b/], ['living room', /\b(?:living room|lounge)\b/] ]);
const issue = s => choice(s, [
  ['noise', /\b(?:noisy|noise|loud|rattling|rattles|vibrat(?:es|ing))\b/],
  ['no airflow', /\b(?:no (?:air|airflow|ventilation)|not working|(?:does not|doesnt|dont|do not) work|isnt working|stopped working|broken|isnt running|not running|not blowing|isnt blowing)\b/],
  ['weak airflow', /\b(?:weak|low|little|hardly any|not enough|poor)\b/]
]);
const since = s => choice(s, [
  ['since yesterday', /\byesterday\b/], ['since this morning', /\bthis morning\b/], ['since last week', /\blast week\b/],
  ['for two days', /\b(?:two|2) days\b/], ['for three days', /\b(?:three|3) days\b/], ['for a week', /\b(?:a|one|1) week\b/], ['for two weeks', /\b(?:two|2) weeks\b/], ['for a month', /\b(?:a|one|1) month\b/],
  ...['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map(d => ['since ' + d, new RegExp('\\b(?:since|on|started) (?:last )?' + d.toLowerCase() + '\\b')])
]);
const visit = s => choice(s, [['morning', /\b(?:morning|before lunch|before noon|am)\b/], ['afternoon', /\b(?:afternoon|after lunch|pm)\b/] ]);
const phrase = (en, fr, goal, example, words) => ({ en, fr, goal, example, words });
const money = a => ({coffee:2, tea:2, water:1, 'orange juice':3, 'hot chocolate':3, cappuccino:3, latte:3, espresso:2})[a.drink] + ({small:0,medium:1,large:2})[a.size];
const fare = a => ({London:18, Oxford:14, Brighton:12})[a.city] * (a.ticket === 'return' ? 2 : 1);
const rail = a => ({London:2, Oxford:4, Brighton:6})[a.city] + (a.time === '11:00' ? 1 : 0);
const article = noun => /^[aeiou]/i.test(noun) ? 'an ' : 'a ';
const problem = {noise:'The fan is making a noise.', 'no airflow':'There’s no air coming out of the vent.', 'weak airflow':'The airflow is weak.'};
const roomFR = {kitchen:'la cuisine', bathroom:'la salle de bain', bedroom:'la chambre', 'living room':'le salon',office:'le bureau'};

const scenes = {
  cafe: {
    keys:['drink','size','place','pay'],
    prompts:[
      () => phrase('Morning! What can I get you?', 'Bonjour ! Qu’est-ce que je te sers ?', 'Commande une boisson en anglais.', 'Could I have a coffee, please?', 'coffee · tea · cappuccino · latte · water · espresso · orange juice · hot chocolate'),
      a => phrase('One ' + a.drink + '. What size would you like?', 'D’accord ! Quelle taille veux-tu ?', 'Choisis une taille.', 'A medium one, please.', 'small · medium · large'),
      a => phrase('One ' + a.size + ' ' + a.drink + '. For here or to go?', 'Sur place ou à emporter ?', 'Dis où tu vas boire ta commande.', 'To go, please.', 'for here · to go'),
      a => phrase('That’ll be £' + money(a) + '. Cash or card?', 'Ça fera ' + money(a) + (money(a)===1?' livre':' livres') + '. Espèces ou carte ?', 'Dis comment tu paies.', 'Can I pay by card?', 'cash · card')
    ],
    read(s, key) {
      // « without sugar » précise la boisson, ce n’est pas un refus.
      s = s.replace(/ (?:with no|without|and no|no) (?:any )?(?:sugar|milk|ice|cream|foam)\b/g, '');
      if (/\b(?:dont|do not|not|never|no|hate|without)\b/.test(s) && !/^no (?:thanks? )?(?:a |an )?(?:small|medium|large|cash|card)/.test(s)) return {};
      if (key === 'drink' && !/^(?:(?:hi|hello|hey|morning|good morning|yes|please|thanks|well|um|sorry) )*(?:(?:could|can|may) i (?:please )?(?:get|order|have)|(?:id|i would|i d) (?:really )?(?:like|love)|i (?:want|need|would like to order)|ill (?:take|have|get)|i will (?:take|have|get)|give me|a |an |one |some |cup of |just |(?:small|medium|large|regular|coffee|tea|latte|cappuccino|water|espresso|orange juice|hot chocolate)\b)/.test(s)) return {};
      const values = {drink:drink(s),size:size(s),place:place(s),pay:pay(s)};
      // Évite de traiter « I'd like to go ... » comme une commande à emporter.
      if (/\blike to go\b/.test(s)) delete values.place;
      return values;
    },
    models: {
      drink:(a,d) => {const noun = (d.size ? a.size+' ' : '') + a.drink; return 'Could I have ' + article(noun) + noun + (d.place ? ' '+a.place : '') + ', please?';},
      size:a => 'A ' + a.size + ' one, please.', place:a => a.place === 'to go' ? 'To go, please.' : 'For here, please.',
      pay:a => a.pay === 'card' ? 'Can I pay by card?' : 'I’ll pay in cash, thanks.'
    },
    finish:a => ({
      en:'Here’s your '+a.size+' '+a.drink+' '+a.place+'. Have a great day!',
      fr:'Ta commande est prête. Bonne journée !',
      slip:[a.size+' '+a.drink, a.place, '£'+money(a)+' · '+a.pay]
    })
  },
  gare: {
    keys:['city','ticket','time','ask'],
    prompts:[
      () => phrase('I can help with your ticket. Where are you heading?', 'Je peux t’aider à prendre ton billet. Où vas-tu ?', 'Demande un billet pour Londres, Oxford ou Brighton.', 'I’d like a ticket to Oxford, please.', 'London · Oxford · Brighton'),
      a => phrase('To '+a.city+', right? Single or return?', 'Pour '+a.city+', c’est ça ? Aller simple ou aller-retour ?', 'Précise le type de billet.', 'A return ticket, please.', 'single · return'),
      a => phrase('Trains to '+a.city+' leave at nine and eleven. Which one works for you?', 'Les trains pour '+a.city+' partent à 9 h et à 11 h. Lequel te convient ?', 'Choisis un départ.', 'I’ll take the earlier one.', 'nine · eleven · earlier · later'),
      a => phrase('You’re on the '+a.time+' to '+a.city+'. Any questions?', 'Tu prends le train de '+a.time+' pour '+a.city+'. Une question ?', 'Demande le quai ou le prix du billet.', 'Which platform does it leave from?', 'platform · how much · price')
    ],
    read(s,key) {
      if (key === 'ask') {
        if (!/^(?:(?:and|please|sorry|yes|excuse me) )*(?:what|which|how|where|can|could|do you know|whats|(?:id|i would) like to know|i (?:want|need) to know)\b/.test(s)) return {};
        return {ask:choice(s,[['platform', /\b(?:platform|track)\b/],['price', /\b(?:cost|fare|price|how much)\b/]])};
      }
      if (/\b(?:not|dont|never|no)\b/.test(s)) return {};
      if (key==='city' && !/^(?:(?:hi|hello|hey|thanks|yes|sure|please|good morning) )*(?:london|oxford|brighton|to |im (?:going|heading|travelling|traveling|off)|i am (?:going|heading|travelling|traveling)|i (?:want|need|would like)|id like|a (?:ticket|single|return|one way|round trip)|one (?:ticket|single|return|way)|(?:can|could|may) i )/.test(s)) return {};
      const time = /\b(?:(?:half|quarter) (?:past|to)|(?:nine|eleven|9|09|11) (?:(?!00\b)\d{1,2}|fifteen|thirty|forty|pm))\b/.test(s) ? '' : departure(s);
      return {city:city(s),ticket:ticket(s),time};
    },
    models:{
      city:(a,d) => 'I’d like a '+(d.ticket ? a.ticket+' ' : '')+'ticket to '+a.city+(d.time ? ' at '+a.time : '')+', please.',
      ticket:a => 'A '+a.ticket+' ticket, please.', time:a => 'I’ll take the '+a.time+' train.',
      ask:a => a.ask==='platform' ? 'Which platform does it leave from?' : 'How much is the ticket?'
    },
    finish:a => ({
      en:(a.ask==='platform' ? 'Your train leaves from platform '+rail(a)+'.' : 'Your ticket costs £'+fare(a)+'.')+' Have a good trip!',
      fr:(a.ask==='platform' ? 'Ton train part du quai '+rail(a)+'.' : 'Le billet coûte '+fare(a)+' livres.')+' Bon voyage !',
      slip:[a.city+' · '+a.ticket, a.time+' · Platform '+rail(a), '£'+fare(a)]
    })
  },
  chantier:{
    keys:['issue','room','since','visit'],
    prompts:[
      () => phrase('What’s wrong with the ventilation?', 'Qu’est-ce qui ne va pas avec la ventilation ?', 'Signale un bruit, une panne ou un manque de débit.', 'The fan is making a noise.', 'fan · vent · noisy · not working · weak airflow'),
      () => phrase('Which room is it in?', 'Dans quelle pièce est le problème ?', 'Précise la pièce concernée.', 'It’s in the kitchen.', 'kitchen · bathroom · living room · bedroom · office'),
      a => phrase('I’ll check the '+a.room+'. How long has this been happening?', 'Je vérifierai '+roomFR[a.room]+'. Depuis combien de temps ça dure ?', 'Indique depuis quand tu as ce problème.', 'It started yesterday.', 'yesterday · this morning · two days · three days · a week · last week'),
      () => phrase('I can come tomorrow. Morning or afternoon?', 'Je peux passer demain. Le matin ou l’après-midi ?', 'Fixe le créneau de la visite.', 'Tomorrow afternoon works for me.', 'morning · afternoon')
    ],
    read(s,key) {
      if (key==='issue' && !/\b(?:air|airflow|vents?|fan|extractor|ventilation|duct|unit|system|it|its|there|theres)\b/.test(s) && !/^(?:a |too |some )?(?:noise|noisy)$/.test(s)) return {};
      if (/\b(?:isnt|not|no|never)\s+(?:very |too )?(?:noisy|noise|loud|weak|broken|low|rattling)\b/.test(s)) return {};
      if (key!=='issue' && /\b(?:not|dont|never|no)\b/.test(s)) return {};
      const visitTime=key==='visit' && !/\b(?:yesterday|this morning)\b/.test(s) ? visit(s) : '';
      return {issue:issue(s),room:rooms(s),since:key==='visit'?'':since(s),visit:visitTime};
    },
    models:{
      issue:(a,d) => problem[a.issue]+(d.room ? ' It’s in the '+a.room+'.' : ''),
      room:a => 'It’s in the '+a.room+'.', since:a => 'It’s been happening '+a.since+'.',
      visit:a => 'Tomorrow '+a.visit+' works for me.'
    },
    finish:a => ({
      en:'I’ll check the '+a.room+' vent tomorrow '+a.visit+'. See you then!',
      fr:'Je vérifierai la bouche de ventilation dans '+roomFR[a.room]+' demain '+(a.visit==='morning'?'matin':'après-midi')+'. À demain !',
      slip:[a.room+' · '+a.issue,a.since,'Tomorrow '+a.visit]
    })
  }
};

export function turn(id, facts) {
  const scene=scenes[id];
  const index=scene.keys.findIndex(key=>!facts[key]);
  return index < 0 ? {done:true,...scene.finish(facts)} : {index, key:scene.keys[index],...scene.prompts[index](facts)};
}

export function respond(id, facts, raw) {
  const scene=scenes[id], current=turn(id,facts);
  if(current.done) return {done:true};
  const text=raw.trim().slice(0,240), s=clean(text).replace(/\b(?:leo|marcus|nora) ?/g,'').trim();
  if (/^(?:sorry |please )?(?:(?:could|can|would) you (?:please )?)?(?:repeat(?: that| it)?|say that again|pardon|sorry|i didnt understand)(?: please)?$/.test(s)) return {retry:'Je te répète la question plus lentement.',repeat:true};
  const read=scene.read(s,current.key);
  if (Object.keys(facts).some(key=>read[key] && read[key]!==facts[key]))
    return {retry:'Tu as changé un détail. Reviens à la réponse précédente avec la flèche ou recommence la scène.'};
  if (read[current.key]==='?') return {retry:'J’ai compris plusieurs possibilités. Choisis-en une.'};
  if (!read[current.key]) return {retry:'Je n’ai pas compris ta réponse. Essaie une phrase plus simple ou ouvre l’indice.'};
  const next={...facts}, added={};
  for (const key of scene.keys) {
    if (read[key] && read[key]!=='?' && !next[key]) next[key]=added[key]=read[key];
  }
  let model=scene.models[current.key](next,added);
  if(id==='cafe') {
    if(current.key==='size' && added.place) model='A '+next.size+' one '+next.place+', please.';
    if(added.pay && current.key!=='pay') model+=' '+scene.models.pay(next);
  }
  if(id==='gare' && current.key==='ticket' && added.time) model+=' '+scene.models.time(next);
  if(id==='chantier' && current.key!=='since' && added.since) model+=' '+scene.models.since(next);
  let advice='';
  if (id==='cafe' && current.key==='drink' && /^i want\b/.test(s)) advice='« I want » se comprend. Pour commander poliment, essaie « Could I have…? »';
  else if (current.key==='since' && /\bsince (?:two|three|2|3|a) (?:days|week)\b/.test(s)) advice='Pour une durée, utilise « for ». Garde « since » pour le point de départ.';
  else if (s.split(' ').length<=2) advice='Ta réponse courte fonctionne. Entraîne-toi aussi avec la phrase complète.';
  return {facts:next,model,advice,text};
}
