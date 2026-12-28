import { DIALOGUE_ART } from './world.js';

/* Conversations guidées hors ligne. Les choix sont des intentions formulées librement.
   Le personnage n’énonce que les faits qu’il a compris. Aucun texte du joueur ne part en synthèse. */
export const PLACES = [
  { id: 'cafe', who: 'Leo Hart', title: 'Au Copper Cup', goal: 'Commander une boisson', art: 'img/parole-leo.webp', color: '#ffc483', rank: 'Découverte', seal: 'Reçu du café', labels: ['Boisson', 'Taille', 'Service', 'Paiement'] },
  { id: 'gare', who: 'Marcus Osei', title: 'Le prochain départ', goal: 'Prendre le bon train', art: 'img/parole-marcus.webp', color: '#76e5ec', rank: 'En ville', seal: 'Billet de train', labels: ['Destination', 'Billet', 'Départ', 'Question'] },
  { id: 'chantier', who: 'Nora Vance', title: 'Sur le chantier', goal: 'Signaler un souci de ventilation', art: 'img/parole-nora.webp', color: '#d3b1ff', rank: 'Métier', seal: 'Bon de visite', labels: ['Problème', 'Pièce', 'Durée', 'Visite'] }
];
PLACES.push(
  { id:'fournisseur', who:'Priya Shah', title:'Appel fournisseur', goal:'Demander un devis', art:DIALOGUE_ART['d3-archives'], color:'#76e5ec', rank:'Métier', seal:'Demande de prix', labels:['Produit','Quantité','Livraison','Contact'] },
  { id:'reunion', who:'Nora Vance', title:'Réunion de chantier', goal:'Faire le point sur la ventilation', art:DIALOGUE_ART['d5-tower'], color:'#d3b1ff', rank:'Métier', seal:'Compte rendu', labels:['Lot','Planning','Action','Responsable'] }
);

const clean = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[’'‘]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
// Une réponse ambiguë demande une précision. On ne choisit jamais la première valeur par défaut.
function choice(s, pairs) {
  const matches = pairs.filter(([,re]) => re.test(s));
  return matches.length === 1 ? matches[0][0] : matches.length ? '?' : '';
}
const drinks = ['coffee','tea','latte','cappuccino','hot chocolate','espresso','orange juice','apple juice','water'];
const menu = drinks.map(name => [name, new RegExp('\\b'+name+'s?\\b')]);
const drink = s => choice(s, menu);
const quantity = s => {
  const match=s.match(/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d+)\b/g);
  if (!match) return 1;
  if (match.length!==1) return 0;
  return ['1','one'].includes(match[0])?1:['2','two'].includes(match[0])?2:0;
};
function orderName(a,withSize=true,withOne=false) {
  const noun=(withSize && a.size ? a.size+' ' : '')+a.drink;
  if(a.qty===2) return 'two '+noun+'s';
  return (withOne?'one ':'')+noun;
}
const capital = text => text[0].toUpperCase()+text.slice(1);
const wantsMenu = s => /^(?:(?:hi|hello|hey|good morning|excuse me|please) )*(?:do you (?:have|serve|sell)|have you got|is there)\b/.test(s);

// Un mot dans une proposition négative ne vaut pas un choix. Si deux options
// restent possibles, ou si aucune n’est affirmée, demander une précision.
function positiveChoice(s, pairs) {
  if (/\b(?:or|nor|neither|either)\b/.test(s)) return '?';
  const picks=new Set(), excluded=new Set();
  for (const [value,pattern] of pairs) {
    for (const m of s.matchAll(pattern)) {
      const prefix=s.slice(0,m.index).trim().split(/\b(?:but|so|instead|however)\b/).pop().trim();
      const suffix=s.slice(m.index+m[0].length).trim();
      const negated=/\b(?:no|never|not|without|dont|doesnt|cant|cannot|wont|isnt|havent|busy|unavailable|unable|lost)(?: (?:pay|use|make|do|take|have|got|any|an|time|free|available|come|meet|in|by|with|on|a|the|my|tomorrow|to|during|for|this|really|at)){0,6}$/.test(prefix)
        || /^(?:(?:is|will|would|works?) not|not possible|doesnt|wont|isnt|(?:is )?lost|impossible|unavailable|busy|no good|missing|declined)\b/.test(suffix);
      (negated ? excluded : picks).add(value);
    }
  }
  if (!picks.size) return '';
  return picks.size===1 && !excluded.has([...picks][0]) ? [...picks][0] : '?';
}
const size = s => choice(s, [['small', /\b(?:small|little)\b/], ['medium', /\b(?:medium|regular)\b/], ['large', /\b(?:large|big)\b/] ]);
const place = s => choice(s, [['to go', /\b(?:to go|take ?away|take out|take it away|take it with me)\b/], ['for here', /\b(?:here|eat in|drink in|stay in)\b/] ]);
const pay = s => positiveChoice(s, [['card', /\b(?:card|contactless|apple pay|credit|debit|my phone)\b/g], ['cash', /\b(?:cash|coins|notes)\b/g] ]);
const city = s => choice(s, [['London', /\blondon\b/], ['Oxford', /\boxford\b/], ['Brighton', /\bbrighton\b/]]);
const ticket = s => choice(s, [['single', /\b(?:single|one way|oneway)\b/], ['return', /\b(?:return|round trip|both ways)\b/] ]);
const departure = s => choice(s, [['09:00', /\b(?:9|09|nine|first|earlier|early)\b/], ['11:00', /\b(?:11|eleven|second|later)\b/] ]);
const rooms = s => choice(s, [['restroom', /\b(?:restroom|toilets?|wc|w c|loo)\b/], ['kitchen', /\bkitchen\b/], ['bathroom', /\b(?:bathroom|shower room)\b/], ['bedroom', /\bbedroom\b/], ['office', /\boffice\b/], ['living room', /\b(?:living room|lounge)\b/] ]);
const issue = s => choice(s, [
  ['blocked', /\b(?:blocked|clogged|obstructed)\b/],
  ['noise', /\b(?:noisy|noise|loud|rattling|rattles|vibrat(?:es|ing))\b/],
  ['no airflow', /\b(?:no (?:air|airflow|ventilation)|not working|(?:does not|doesnt|dont|do not) work|isnt working|stopped(?: working)?|broken|isnt running|not running|not blowing|isnt blowing)\b/],
  ['weak airflow', /\b(?:weak|low|little|hardly any|not enough|poor)\b/]
]);
const since = s => choice(s, [
  ['for a few days', /\b(?:a )?few days\b/],
  ['since yesterday', /\byesterday\b/], ['since this morning', /\bthis morning\b/], ['since last week', /\blast week\b/],
  ['for two days', /\b(?:two|2|a couple of) days\b/], ['for three days', /\b(?:three|3) days\b/], ['for a week', /\b(?:a|one|1) week\b/], ['for two weeks', /\b(?:two|2) weeks\b/], ['for a month', /\b(?:a|one|1) month\b/],
  ...['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map(d => ['since ' + d, new RegExp('\\b(?:since|on|started) (?:last )?' + d.toLowerCase() + '\\b')])
]);
const visit = s => positiveChoice(s, [
  ['morning', /\b(?:morning|before lunch|before noon|[789] am|1[01] am)\b/g],
  ['afternoon', /\b(?:afternoon|after lunch|pm)\b/g]
]);
const asksLocation = s => /^(?:(?:hi|hello|hey|excuse me|please) )*(?:(?:where is|wheres|where can i (?:get|catch|find)) (?:the |my |a )?train|(?:which|what) (?:platform|track)(?: is (?:the |my )?train)?) (?:to|for)\b/.test(s);
const phrase = (en, fr, goal, example, words) => ({ en, fr, goal, example, words });
const money = a => (a.qty||1) * (({coffee:2, tea:2, water:1, 'orange juice':3, 'apple juice':3, 'hot chocolate':3, cappuccino:3, latte:3, espresso:2})[a.drink] + ({small:0,medium:1,large:2})[a.size]);
const fare = a => ({London:18, Oxford:14, Brighton:12})[a.city] * (a.ticket === 'return' ? 2 : 1);
const rail = a => ({London:2, Oxford:4, Brighton:6})[a.city] + (a.time === '11:00' ? 1 : 0);
const article = noun => /^[aeiou]/i.test(noun) ? 'an ' : 'a ';
const problem = {blocked:'The vent is blocked.',noise:'The fan is making a noise.', 'no airflow':'There’s no air coming out of the vent.', 'weak airflow':'The airflow is weak.'};
const roomFR = {restroom:'les toilettes',kitchen:'la cuisine', bathroom:'la salle de bain', bedroom:'la chambre', 'living room':'le salon',office:'le bureau'};

const quote = a => a.units * (a.product==='filters'?8:12);
const weekday = a => a.day==='Thursday'?'jeudi':'vendredi';
const actionEN = a => a.action==='keys'?'get the keys':'confirm the delivery';
const actionFR = a => a.action==='keys'?'récupérer les clés':'confirmer la livraison';
const progressEN = a => a.status==='late'?'Behind schedule':'On schedule';

const scenes = {
  fournisseur: {
    keys:['product','units','day','contact'],
    prompts:[
      () => phrase('Good morning, Priya speaking. What would you like a quote for?', 'Bonjour, Priya à l’appareil. Pour quel produit veux-tu un devis ?', 'Demande un prix pour des filtres ou des bouches de ventilation.', 'Could I get a quote for air filters?', 'air filters · vents · a quote'),
      a => phrase('We sell '+a.product+' in batches of six, twelve or twenty-four. How many do you need?', 'On propose des lots de six, douze ou vingt-quatre. Combien t’en faut-il ?', 'Choisis la quantité.', 'We need twelve, please.', 'six · twelve · twenty-four'),
      a => phrase('We have '+a.units+' '+a.product+' in stock. Would Thursday or Friday suit you for delivery?', 'On a la quantité en stock. Tu préfères une livraison jeudi ou vendredi ?', 'Propose un jour pour la livraison.', 'Could you deliver on Thursday?', 'Thursday · Friday'),
      a => phrase('That’s £'+quote(a)+' including delivery on '+a.day+'. Shall I email the quote or call you back?', 'Ça fait '+quote(a)+' livres, livraison comprise '+weekday(a)+'. Tu préfères recevoir le devis par mail ou être rappelé ?', 'Choisis comment obtenir la confirmation.', 'Please email me the quote.', 'email · call me back')
    ],
    read(s,key) {
      // « Not Thursday, Friday » : le jour ou le contact affirmé compte, le refusé non.
      if (key==='day') return {day:positiveChoice(s,[['Thursday',/\bthu(?:rsday|rs)?\b/g],['Friday',/\bfri(?:day)?\b/g]])};
      if (key==='contact') return {contact:positiveChoice(s,[['email',/\b(?:e ?)?mail\b/g],['phone',/\b(?:call|phone|ring)\b/g]])};
      if (/\b(?:not|no|never|dont|cant|cannot|wont|isnt|without)\b/.test(s)) return {};
      s=s.replace(/\bhalf a dozen\b/g,'six').replace(/\btwo dozen\b/g,'24').replace(/\b(?:a|one) dozen\b/g,'twelve')
        .replace(/\bone (?=(?:quote|price|batch|lot|delivery)\b)/g,'a ');
      const product=choice(s,[['filters',/\bfilters?\b/],['vents',/\b(?:vents?|grilles?)\b/]]);
      const units=choice(s,[[6,/\b(?:six|6)\b/],[12,/\b(?:twelve|12)\b/],[24,/\b(?:twenty ?four|24)\b/]]);
      if (key==='product' || key==='units') {
        if (/\b(?:one|two|three|four|five|seven|eight|nine|ten|eleven|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)\b/.test(s.replace(/\btwenty four\b/g,'24'))) return {};
        if (/\b(?:hundred|thousand|dozen|(?:about|around) (?:a|six|twelve|twenty|\d+)|or more|at least|more than|less than)\b/.test(s)
          || /\b(?!(?:6|12|24)\b)\d+\b/.test(s)) return {};
        return {product,units};
      }
    },
    models:{
      product:a=>'Could I get a quote for '+(a.units?a.units+' ':'')+a.product+'?',
      units:a=>'We need '+a.units+' '+a.product+', please.',
      day:a=>'Could you deliver on '+a.day+'?',
      contact:a=>a.contact==='email'?'Please email me the quote.':'Could you call me back?'
    },
    finish:a=>({
      en:(a.contact==='email'?'I’ll email the quote':'I’ll call you back')+' this afternoon. That’s £'+quote(a)+' for '+a.units+' '+a.product+' with delivery on '+a.day+'.',
      fr:(a.contact==='email'?'Je t’envoie le devis par mail':'Je te rappelle')+' cet après-midi. Le prix de '+quote(a)+' livres comprend la livraison '+weekday(a)+'.',
      slip:[a.units+' '+a.product,a.day+' · £'+quote(a),a.contact==='email'?'Email':'Phone']
    })
  },
  reunion: {
    keys:['task','status','action','owner'],
    prompts:[
      () => phrase('Let’s go over the ventilation work. Are you fitting the ducts or the fans?', 'Faisons le point sur la ventilation. Tu poses les gaines ou les ventilateurs ?', 'Indique sur quoi travaille ton équipe.', 'We’re working on the ductwork.', 'ducts · ductwork · fans'),
      a => phrase('Are you on schedule with the '+a.task+', or are you running late?', 'Vous êtes dans les temps pour les '+(a.task==='ducts'?'gaines':'ventilateurs')+' ou vous avez pris du retard ?', 'Fais le point sur le planning.', 'We’re running late.', 'on schedule · running late · behind schedule'),
      a => phrase((a.status==='late'?'Let’s see how we can catch up.':'Good, let’s keep it that way.')+' What’s next, getting the keys or confirming delivery?', (a.status==='late'?'Voyons comment rattraper le retard.':'Bien, gardons ce rythme.')+' On doit récupérer les clés ou confirmer la livraison ?', 'Précise la prochaine action.', 'We need the keys.', 'get the keys · confirm delivery'),
      a => phrase('Who will '+actionEN(a)+', you or the site manager?', 'Qui va '+actionFR(a)+', toi ou le chef de chantier ?', 'Dis qui s’en charge.', 'I’ll take care of it.', 'I will · the site manager')
    ],
    read(s,key) {
      if (key==='status' && /\bnot (?:on schedule|on time|on track)\b/.test(s) && !/\b(?:or|but)\b/.test(s)) return {status:'late'};
      // Un manque (« we don’t have the keys ») désigne bien l’action à mener.
      if (key==='action' && /\b(?:(?:dont|do not) have (?:the |any )?(?:keys?|access)|(?:cant|cannot) (?:access|enter|get in(?:to)?|open))\b/.test(s) && !/\bdeliver/.test(s)) return {action:'keys'};
      if (key==='status') s=s.replace(/^no (?=(?:were|we|im|i|its|the|running|late|behind)\b)/,'');
      if (/\b(?:no|not|never|dont|doesnt|cant|cannot|wont|isnt|arent|without)\b/.test(s)) return {};
      if (key==='task') return {task:choice(s,[['ducts',/\b(?:ducts?|ductwork|ducting)\b/],['fans',/\bfans?\b/]])};
      if (key==='status') return {status:choice(s,[['late',/\b(?:late|behind|delayed|a delay)\b/],['onTime',/\bon (?:schedule|time|track)\b/]])};
      if (key==='action') return {action:choice(s,[['keys',/\b(?:keys?|access)\b/],['delivery',/\bdeliver(?:y|ies)\b/]])};
      return {owner:choice(s,[['me',/\b(?:me|myself|ill|i (?:can|will|am responsible|am going to)|im (?:going to|responsible))\b/],['manager',/\b(?:manager|foreman|supervisor)\b/]])};
    },
    models:{
      task:a=>'We’re fitting the '+a.task+'.',
      status:a=>'We’re '+progressEN(a).toLowerCase()+'.',
      action:a=>'We need to '+actionEN(a)+'.',
      owner:a=>(a.owner==='me'?'I’ll':'The site manager will')+' '+actionEN(a)+'.'
    },
    finish:a=>({
      en:'Thanks. I’ll put that in the minutes. '+(a.owner==='me'?'You’ll':'The site manager will')+' '+actionEN(a)+'.',
      fr:'Merci, je le note dans le compte rendu. '+(a.owner==='me'?'Tu vas':'Le chef de chantier va')+' '+actionFR(a)+'.',
      slip:[capital(a.task)+' · '+progressEN(a),a.action==='keys'?'Get the keys':'Confirm delivery',a.owner==='me'?'You':'Site manager']
    })
  },
  cafe: {
    keys:['drink','size','place','pay'],
    prompts:[
      () => phrase('Morning! What can I get you?', 'Bonjour ! Qu’est-ce que je te sers ?', 'Commande une boisson en anglais.', 'Could I have a coffee, please?', 'one / two · coffee · tea · cappuccino · latte · water · espresso · orange juice · apple juice · hot chocolate'),
      a => phrase(capital(orderName(a,false,true)) + '. What size would you like?', 'D’accord ! Quelle taille veux-tu ?', 'Choisis une taille.', a.qty===2?'Both medium, please.':'A medium one, please.', 'small · medium · large'),
      a => phrase(capital(orderName(a,true,true)) + '. For here or to go?', 'Sur place ou à emporter ?', 'Dis où tu vas boire ta commande.', 'To go, please.', 'for here · to go'),
      a => phrase('That’ll be £' + money(a) + '. Cash or card?', 'Ça fera ' + money(a) + (money(a)===1?' livre':' livres') + '. Espèces ou carte ?', 'Dis comment tu paies.', 'Can I pay by card?', 'cash · card')
    ],
    read(s, key) {
      if(key==='pay') return {pay:pay(s)};
      // « without sugar » précise la boisson, ce n’est pas un refus.
      s = s.replace(/ (?:with no|without|and no|no) (?:any )?(?:sugar|milk|ice|cream|foam)\b/g, '');
      if (/\b(?:dont|do not|not|never|no|hate|without)\b/.test(s)) return {};
      if (key === 'drink' && !/^(?:(?:hi|hello|hey|morning|good morning|yes|please|thanks|well|um|sorry) )*(?:(?:could|can|may) i (?:please )?(?:get|order|have)|(?:id|i would|i d) (?:really )?(?:like|love)|i (?:want|need|would like to order)|ill (?:take|have|get)|i will (?:take|have|get)|give me|a |an |one |two |1 |2 |some |cup of |just |(?:small|medium|large|regular|coffee|tea|latte|cappuccino|water|espresso|orange juice|apple juice|hot chocolate)\b)/.test(s)) return {};
      const qty=quantity(s);
      if (!qty || /\b(?:or|and) (?:one|two|1|2|another)\b/.test(s)) return {};
      const values = {drink:drink(s),size:size(s),place:place(s),pay:pay(s)};
      if(key==='drink' && qty===2) values.qty=2;
      // Évite de traiter « I'd like to go ... » comme une commande à emporter.
      if (/\blike to go\b/.test(s)) delete values.place;
      return values;
    },
    models: {
      drink:(a,d) => {const noun=orderName(a,!!d.size); return 'Could I have ' + (a.qty===2?'':article(noun)) + noun + (d.place ? ' '+a.place : '') + ', please?';},
      size:a => a.qty===2?'Both '+a.size+', please.':'A ' + a.size + ' one, please.', place:a => a.place === 'to go' ? 'To go, please.' : 'For here, please.',
      pay:a => a.pay === 'card' ? 'Can I pay by card?' : 'I’ll pay in cash, thanks.'
    },
    finish:a => ({
      en:(a.qty===2?'Here are your ':'Here’s your ')+orderName(a)+' '+a.place+'. Have a great day!',
      fr:'Ta commande est prête. Bonne journée !',
      slip:[orderName(a), a.place, '£'+money(a)+' · '+a.pay]
    })
  },
  gare: {
    keys:['city','ticket','time','ask'],
    prompts:[
      () => phrase('I can help with your ticket. Where are you heading?', 'Je peux t’aider à prendre ton billet. Où vas-tu ?', 'Demande un billet pour Londres, Oxford ou Brighton.', 'I’d like a ticket to Oxford, please.', 'London · Oxford · Brighton'),
      a => a.routeQuery ? phrase('For '+a.city+', it’s platform '+rail({...a,time:'09:00'})+' at nine or '+rail({...a,time:'11:00'})+' at eleven. Single or return?',
        'Pour '+a.city+', quai '+rail({...a,time:'09:00'})+' à 9 h ou quai '+rail({...a,time:'11:00'})+' à 11 h. Aller simple ou aller-retour ?',
        'Choisis ton billet.', 'A single, please.', 'single · return') : phrase('To '+a.city+', right? Single or return?', 'Pour '+a.city+', c’est ça ? Aller simple ou aller-retour ?', 'Précise le type de billet.', 'A return ticket, please.', 'single · return'),
      a => phrase('Trains to '+a.city+' leave at nine and eleven. Which one works for you?', 'Les trains pour '+a.city+' partent à 9 h et à 11 h. Lequel te convient ?', 'Choisis un départ.', 'I’ll take the earlier one.', 'nine · eleven · earlier · later'),
      a => phrase('You’re on the '+a.time+' to '+a.city+'. Any questions?', 'Tu prends le train de '+a.time+' pour '+a.city+'. Une question ?', 'Demande le quai ou le prix du billet.', 'Which platform does it leave from?', 'platform · how much · price')
    ],
    read(s,key) {
      if (asksLocation(s)) {
        const to=city(s);
        if (!to || to==='?' || /\b(?:not|from|no)\b/.test(s)) return {};
        if (key==='city') return {city:to,routeQuery:true};
        if (key==='ask') return {city:to,ask:'platform'};
      }
      if (key === 'ask') {
        if (!/^(?:(?:and|please|sorry|yes|excuse me) )*(?:what|which|how|where|can|could|do you know|whats|(?:id|i would) like to know|i (?:want|need) to know)\b/.test(s)) return {};
        return {ask:choice(s,[['platform', /\b(?:platform|track)\b/],['price', /\b(?:cost|fare|price|how much)\b/]])};
      }
      if (/\b(?:not|dont|never|no)\b/.test(s)) return {};
      if (key==='city' && /\b(?:london|oxford|brighton) (?:is|was|has)\b/.test(s)) return {};
      if (key==='city' && !/^(?:(?:hi|hello|hey|thanks|yes|sure|please|good morning) )*(?:london|oxford|brighton|to |im (?:going|heading|travelling|traveling|off)|i am (?:going|heading|travelling|traveling)|i (?:want|need|would like)|id like|a (?:ticket|single|return|one way|round trip)|one (?:ticket|single|return|way)|(?:can|could|may) i )/.test(s)) return {};
      const time = /\b(?:(?:half|quarter) (?:past|to)|(?:nine|eleven|9|09|11) (?:(?!00\b)\d{1,2}|fifteen|thirty|forty|pm))\b/.test(s) ? '' : departure(s);
      return {city:city(s),ticket:ticket(s),time};
    },
    models:{
      city:(a,d) => a.routeQuery?'Which platform does the train to '+a.city+' leave from?':'I’d like a '+(d.ticket ? a.ticket+' ' : '')+'ticket to '+a.city+(d.time ? ' at '+a.time : '')+', please.',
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
      () => phrase('What’s wrong with the ventilation?', 'Qu’est-ce qui ne va pas avec la ventilation ?', 'Signale un bruit, une panne ou une bouche bouchée.', 'The fan is making a noise.', 'fan · vent · noisy · blocked · not working · weak airflow'),
      () => phrase('Which room is it in?', 'Dans quelle pièce est le problème ?', 'Précise la pièce concernée.', 'It’s in the kitchen.', 'kitchen · bathroom · toilet · living room · bedroom · office'),
      a => phrase('I’ll check the '+a.room+'. How long has this been happening?', 'Je vérifierai '+roomFR[a.room]+'. Depuis combien de temps ça dure ?', 'Indique depuis quand tu as ce problème.', 'It started yesterday.', 'yesterday · this morning · two days · three days · a few days · a week · last week'),
      () => phrase('I can come tomorrow. Morning or afternoon?', 'Je peux passer demain. Le matin ou l’après-midi ?', 'Fixe le créneau de la visite.', 'Tomorrow afternoon works for me.', 'morning · afternoon')
    ],
    read(s,key) {
      if (key==='visit') return {visit:/\b(?:yesterday|this morning|last week)\b/.test(s)?'':visit(s)};
      if (key==='since' && /\b(?:in (?:a )?few days|from now|tomorrow|next week)\b/.test(s)) return {};
      if (key==='issue' && /\b(?:blocked|clogged|obstructed)\b/.test(s)
          && !/\b(?:vents?|airflow|ducts?|ventilation|filter|grille|it|its)\b/.test(s)) return {};
      if (key==='issue' && !/\b(?:air|airflow|vents?|fan|extractor|ventilation|ducts?|grille|filter|unit|system|it|its|there|theres)\b/.test(s) && !/^(?:a |too |some )?(?:noise|noisy)$/.test(s)) return {};
      if (/\b(?:isnt|not|no|never)\s+(?:very |too )?(?:noisy|noise|loud|weak|broken|low|rattling|blocked|clogged|obstructed)\b/.test(s)) return {};
      if (key!=='issue' && /\b(?:not|dont|never|no)\b/.test(s)) return {};
      return {issue:issue(s),room:rooms(s),since:since(s)};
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
  if (id==='cafe' && facts.offer) return {index:0,key:'drink',...phrase(
    'Yes, we have '+facts.offer+'. Would you like some?', 'Oui, on en a. Tu en veux ?',
    'Confirme ou demande une autre boisson.', 'Yes, please.', 'yes · no thanks · another drink'
  )};
  const index=scene.keys.findIndex(key=>!facts[key]);
  return index < 0 ? {done:true,...scene.finish(facts)} : {index, key:scene.keys[index],...scene.prompts[index](facts)};
}

export function respond(id, facts, raw) {
  const scene=scenes[id], current=turn(id,facts);
  if(current.done) return {done:true};
  const text=raw.trim().slice(0,240), s=clean(text).replace(/\b(?:leo|marcus|nora|priya)\b ?/g,'').replace(/\bappel\b/g,'apple').trim();
  if (/^(?:sorry |please )?(?:(?:could|can|would) you (?:please )?)?(?:repeat(?: that| it)?|say that again|pardon|sorry|i didnt understand)(?: please)?$/.test(s)) return {retry:'Je te répète la question plus lentement.',repeat:true};
  let read;
  if (id==='cafe' && current.key==='drink' && wantsMenu(s)) {
    const offer=drink(s);
    if (!offer || offer==='?' || /\b(?:no|not|without)\b/.test(s)) return {retry:'Demande une seule boisson de la carte.'};
    return {facts:{offer},model:'Do you have '+offer+'?',text,advice:'Tu as demandé si la boisson était disponible. Tu peux maintenant confirmer ou changer d’avis.'};
  }
  if (id==='cafe' && facts.offer && /^(?:no|no thanks|no thank you)$/.test(s))
    return {facts:{},model:'No, thank you.',text,advice:''};
  if (id==='cafe' && facts.offer && /^(?:yes|sure|ok|okay|please)\b/.test(s) && !drink(s)) {
    read=scene.read(s+' '+facts.offer,current.key);
    if (!read.drink && /^(?:sure|ok|okay)(?: please)?$/.test(s)) read={drink:facts.offer};
  } else read=scene.read(s,current.key);
  if (id==='cafe' && current.key==='drink' && !quantity(s)) return {retry:'Commande une ou deux boissons identiques pour cette scène.'};
  if (Object.keys(facts).some(key=>read[key] && read[key]!==facts[key]))
    return {retry:'Tu as changé un détail. Reviens à la réponse précédente avec la flèche ou recommence la scène.'};
  if (read[current.key]==='?') return {retry:'J’ai compris plusieurs possibilités. Choisis-en une.'};
  // Boisson absente de la carte ou mal écrite : le dire, au lieu de prétendre ne pas comprendre la phrase.
  if (id==='cafe' && current.key==='drink' && !read.drink && !/\b(?:dont|not|never|no|hate|without)\b/.test(s)
    && /\b(?:have|get|like|want|take|order|need) (?:a|an|some|one|two|the|\d+) (?!drink\b)\w/.test(s))
    return {retry:'Je n’ai pas reconnu cette boisson. À la carte : '+drinks.join(', ')+'.'};
  if (!read[current.key]) return {retry:'Je n’ai pas compris ta réponse. Essaie une phrase plus simple ou ouvre l’indice.'};
  const next={...facts}, added={};
  if(id==='cafe') {
    delete next.offer;
    if(read.qty) next.qty=read.qty;
  }
  if(id==='gare' && read.routeQuery) next.routeQuery=true;
  for (const key of scene.keys) {
    if (read[key] && read[key]!=='?' && !next[key]) next[key]=added[key]=read[key];
  }
  let model=scene.models[current.key](next,added);
  if(id==='cafe') {
    if(current.key==='size' && added.place) model=(next.qty===2?'Both '+next.size:'A '+next.size+' one')+' '+next.place+', please.';
    if(added.pay && current.key!=='pay') model+=' '+scene.models.pay(next);
  }
  if(id==='gare' && current.key==='ticket' && added.time) model+=' '+scene.models.time(next);
  if(id==='chantier' && current.key!=='since' && added.since) model+=' '+scene.models.since(next);
  let advice='';
  if (id==='cafe' && current.key==='drink' && /^i want\b/.test(s)) advice='« I want » se comprend. Pour commander poliment, essaie « Could I have…? »';
  else if (current.key==='since' && /\bsince (?:two|three|2|3|a few|a) (?:days|weeks?|month)\b/.test(s)) advice='Pour une durée, utilise « for ». Garde « since » pour le point de départ.';
  else if (s.split(' ').length<=2) advice='Ta réponse courte fonctionne. Entraîne-toi aussi avec la phrase complète.';
  return {facts:next,model,advice,text};
}

/* Vocabulaire de chaque scène, toutes réponses possibles confondues : aide la transcription sans souffler la bonne. */
export const TERMS = {
  cafe: [...drinks, 'small', 'medium', 'large', 'for here', 'to go', 'take away', 'cash', 'card', 'contactless', 'Can I have', 'Could I have', 'I’d like', 'please', 'Leo'],
  gare: ['London', 'Oxford', 'Brighton', 'single', 'return', 'ticket', 'nine', 'eleven', 'earlier', 'later', 'train', 'platform', 'how much', 'price', 'Marcus'],
  chantier: ['fan', 'vent', 'duct', 'filter', 'ventilation', 'airflow', 'noisy', 'noise', 'blocked', 'not working', 'broken', 'weak', 'kitchen', 'bathroom', 'toilet', 'bedroom', 'living room', 'office', 'yesterday', 'this morning', 'for two days', 'since Monday', 'a few days', 'last week', 'morning', 'afternoon', 'Nora'],
  fournisseur: ['air filters', 'vents', 'quote', 'six', 'twelve', 'twenty-four', 'a dozen', 'deliver', 'delivery', 'Thursday', 'Friday', 'email', 'call me back', 'Priya'],
  reunion: ['ducts', 'ductwork', 'fans', 'on schedule', 'on time', 'running late', 'behind schedule', 'delay', 'keys', 'access', 'delivery', 'confirm', 'I’ll take care of it', 'site manager', 'foreman', 'Nora']
};
