/* Le parcours de Mamoudou : deux semaines de sept jours, deux blocs dans l’ordre choisi.
   Contenu seulement. Le tirage, la reprise et l’écran sont dans js/parcours.js. */
import { expand } from '../js/logic.js';

export const NOTIONS = {
  habitude: { label: 'Parler de ses horaires', aide: 'Dis « I work » pour ton métier et « I’m working » pour une activité en cours.', simple: ['I start at eight.', 'Je commence à huit heures.'] },
  routine: { label: 'Dire ce qu’on fait et ce qu’on ne fait pas', aide: 'Dis « I go home » pour rentrer et « I don’t go out » pour dire que tu ne sors pas.', simple: ['I go home. I don’t go out.', 'Je rentre. Je ne sors pas.'] },
  passe: { label: 'Raconter ce qui est terminé', aide: 'Au passé : « I was », « I went ». Après « didn’t », le verbe reste à la base.', simple: ['I went to work. I didn’t finish late.', 'Je suis allé au travail. Je n’ai pas fini tard.'] },
  rdv: { label: 'Déplacer un rendez-vous', aide: 'Refuse avec « I can’t », puis propose avec « Could we…? » ou « How about…? ».', simple: ['I can’t make it in the morning. How about two?', 'Je ne peux pas venir le matin. Et à quatorze heures ?'] },
  quiquoi: { label: 'Dire qui fait quoi, et quand', aide: '« Send » : envoyer. « Pick up » : passer prendre. « Bring » : apporter.', simple: ['I’ll send the address today.', 'J’enverrai l’adresse aujourd’hui.'] },
  duree: { label: 'Dire depuis quand', aide: 'Utilise « since » pour le début et « for » pour la durée. Si ça continue, dis « I’ve been… ».', simple: ['Since September. For three months.', 'Depuis septembre. Depuis trois mois.'] },
  avenir: { label: 'Parler de ses projets', aide: '« I’d like to » et « I hope to » sont suivis du verbe à la base.', simple: ['I’d like to travel.', 'J’aimerais voyager.'] }
};

/* Expressions à retrouver, suivies par la révision espacée (« p: » + identifiant) */
const X = (id, en, fr, ex, exFr) => ({ id, en, fr, ex, exFr });
export const EXPRESSIONS = [
  X('get-to-work', 'get to work', 'arriver au travail', 'I usually get to work at eight.', 'J’arrive en général au travail à huit heures.'),
  X('straight-to', 'go straight to', 'aller directement à', 'Tomorrow I’m going straight to the site.', 'Demain, je vais directement sur le chantier.'),
  X('bring', 'bring', 'apporter', 'I’ll bring the plans.', 'J’apporterai les plans.'),
  X('go-home', 'go home', 'rentrer chez soi', 'After work, I go home.', 'Après le travail, je rentre chez moi.'),
  X('go-out', 'go out', 'sortir (le soir, avec des amis)', 'I don’t go out during the week.', 'Je ne sors pas en semaine.'),
  X('be-free', 'be free', 'être disponible', 'Are you free on Thursday?', 'Tu es disponible jeudi ?'),
  X('last-night', 'last night', 'hier soir, la nuit dernière', 'The train was late last night.', 'Le train avait du retard hier soir.'),
  X('miss', 'miss', 'rater, manquer', 'I missed the start of the concert.', 'J’ai manqué le début du concert.'),
  X('it-was-fine', 'it was fine', 'ça allait, c’était en bon état', 'I didn’t replace the motor because it was fine.', 'Je n’ai pas remplacé le moteur, car il était en bon état.'),
  X('instead-of', 'instead of', 'au lieu de', 'Could you come at three instead of ten?', 'Pourriez-vous venir à quinze heures au lieu de dix heures ?'),
  X('make-it', 'I can’t make it', 'je ne peux pas venir', 'I can’t make it in the morning.', 'Je ne peux pas venir le matin.'),
  X('call-back', 'call back', 'rappeler', 'Please call me back.', 'Rappelez-moi, s’il vous plaît.'),
  X('pick-up', 'pick up', 'passer prendre, récupérer', 'The driver will pick up the boxes at two.', 'Le chauffeur récupérera les cartons à quatorze heures.'),
  X('by-noon', 'by noon', 'au plus tard à midi', 'Could you send it by noon?', 'Tu peux l’envoyer au plus tard à midi ?'),
  X('on-my-way', 'on my way', 'sur mon chemin, en route', 'I can pick up the pizzas on my way.', 'Je peux prendre les pizzas sur mon chemin.'),
  X('since-september', 'since September', 'depuis septembre (point de départ)', 'I’ve worked here since September.', 'Je travaille ici depuis septembre.'),
  X('for-three-months', 'for three months', 'depuis trois mois (durée)', 'I’ve known my team for three months.', 'Je connais mon équipe depuis trois mois.'),
  X('not-yet', 'not yet', 'pas encore', 'I haven’t visited a site yet.', 'Je n’ai pas encore visité de chantier.'),
  X('id-like-to', 'I’d like to', 'j’aimerais', 'I’d like to work abroad.', 'J’aimerais travailler à l’étranger.'),
  X('i-hope-to', 'I hope to', 'j’espère', 'I hope to find a job in Dublin.', 'J’espère trouver un emploi à Dublin.'),
  X('abroad', 'abroad', 'à l’étranger', 'She works abroad.', 'Elle travaille à l’étranger.'),
  // Semaine 2
  X('ask-quote', 'ask for a quote', 'demander un devis', 'Could I ask for a quote for twelve filters?', 'Pourrais-je avoir un devis pour douze filtres ?'),
  X('in-stock', 'in stock', 'en stock', 'Are these filters in stock?', 'Ces filtres sont-ils en stock ?'),
  X('lead-time', 'lead time', 'délai entre commande et livraison', 'What’s the lead time?', 'Quel est le délai de livraison ?'),
  X('running-late', 'run late', 'avoir du retard', 'I’m running late.', 'Je suis en retard.'),
  X('push-back', 'push back', 'repousser à plus tard', 'Can we push the meeting back to ten?', 'Peut-on repousser la réunion à dix heures ?'),
  X('work-for-you', 'Does that work for you?', 'Est-ce que ça te convient ?', 'How about ten? Does that work for you?', 'Et à dix heures ? Ça te convient ?'),
  X('stop-working', 'stop working', 'tomber en panne', 'The fan stopped working yesterday.', 'Le ventilateur est tombé en panne hier.'),
  X('find-out', 'find out', 'découvrir, apprendre', 'How did you find out?', 'Comment l’as-tu appris ?'),
  X('back-on', 'be back on', 'être de nouveau en marche', 'The heating is back on.', 'Le chauffage est de nouveau en marche.'),
  X('work-out', 'work out', 'faire du sport', 'I work out twice a week.', 'Je fais du sport deux fois par semaine.'),
  X('take-day-off', 'take a day off', 'prendre un jour de repos', 'I usually take a day off on Sunday.', 'Je prends en général un jour de repos le dimanche.'),
  X('feel-like', 'feel like doing something', 'avoir envie de faire quelque chose', 'I don’t feel like going out.', 'Je n’ai pas envie de sortir.'),
  X('in-charge', 'be in charge of', 'être responsable de', 'She’s in charge of the site.', 'Elle est responsable du chantier.'),
  X('check-in-with', 'check in with', 'faire un point avec', 'I check in with the team at nine.', 'Je fais un point avec l’équipe à neuf heures.'),
  X('every-other', 'every other day', 'un jour sur deux', 'He visits the site every other day.', 'Il passe sur le chantier un jour sur deux.'),
  X('wait-for', 'wait for', 'attendre quelqu’un ou quelque chose', 'I’m waiting for the driver.', 'J’attends le chauffeur.'),
  X('on-the-way', 'be on the way', 'être en route', 'The driver is on the way.', 'Le chauffeur est en route.'),
  X('so-far', 'so far', 'jusqu’à présent', 'So far, we’ve received two boxes.', 'Jusqu’à présent, nous avons reçu deux cartons.'),
  X('apply-for', 'apply for', 'postuler à', 'I’d like to apply for this job.', 'J’aimerais postuler à cet emploi.'),
  X('gain-experience', 'gain experience', 'acquérir de l’expérience', 'I hope to gain experience on site.', 'J’espère acquérir de l’expérience sur le terrain.'),
  X('feel-confident', 'feel confident', 'se sentir à l’aise, en confiance', 'I want to feel confident speaking English.', 'Je veux me sentir à l’aise quand je parle anglais.')
];
export const EXPR_BY_ID = Object.fromEntries(EXPRESSIONS.map(e => [e.id, e]));

/* ---------- Messages à écouter : l’idée générale, puis le détail utile ---------- */
function message(id, notion, text, mot, general, detail) {
  const base = { type: 'listen', skill: 'listening', diff: 1, tags: ['parcours'], notion, msg: id, audio: [['F', text]], transcript: text, mot };
  return [
    { ...base, id: id + '-g', suite: true, prompt: 'Écoute sans lire. Quelle est l’idée générale ?', question: general.q, options: general.o, answer: 0, explain: general.e },
    { ...base, id: id + '-d', prompt: 'Réécoute le même message. Cherche le détail utile.', question: detail.q, options: detail.o, answer: 0, explain: detail.e }
  ];
}

/* ---------- Réponses libres ----------
   must : ce que la phrase doit contenir (formulations équivalentes admises), avec un conseil en français.
   no   : formes à corriger, avec un seul conseil. court : une réponse brève mais juste est validée. */
const libre = (id, notion, o) => ({ id, notion, type: 'speak', mode: 'libre', skill: 'speaking', diff: 1, tags: ['parcours'], prompt: 'Réponds avec tes mots.', question: '', no: [], ...o });
const dire = (id, notion, o) => libre(id, notion, { immediat: true, prompt: 'Redis l’idée sans le modèle.', ...o });
const repete = (id, notion, target, fr) => ({ id, notion, type: 'speak', mode: 'repeat', skill: 'speaking', diff: 1, tags: ['parcours'], prompt: 'Écoute puis répète la phrase.', target, fr });
const ordre = (id, notion, phrase, fr) => ({ id, notion, type: 'order', skill: 'grammar', diff: 1, tags: ['parcours'], prompt: 'Remets la phrase dans l’ordre.', words: phrase.split(' '), answer: phrase, fr, explain: NOTIONS[notion].aide });

const NUM = 'one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve';
const HEURE = `\\b(?:\\d{1,2}|${NUM}|noon|midday)\\b`;
const JOUR = '\\b(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|today|next week)\\b';
const VERBES = 'go|play|watch|cook|eat|have|read|rest|relax|sleep|do|meet|see|take|run|train|work|study|listen|spend|stay|call|make|clean|walk|drive|get|come|prepare|finish|like|pick|learn|practice|practise|visit|help|talk|speak|buy|start|wake|leave|arrive|wash|shop|enjoy|exercise|swim|cycle|write|use|pray|return';
const HABITUDE = `\\b(?:i|we) (?:(?:usually|often|always|normally|sometimes|just|generally|mostly) )*(?:${VERBES})\\b`;
const REFUS = '\\b(?:cannot|not|no|sorry|busy|unfortunately|afraid|impossible)\\b';
const DUREE = `(?:\\d{1,2}|a|an|${NUM}|several|many|a few|a couple of) (?:days?|weeks?|months?|years?)`;
const PROJET = '\\b(?:would (?:really |also |love )?(?:like |love )?to|want to|hope to|plan to|going to|will|planning to|hoping to)\\b';
const SANS_TO = [[`\\bwould (?:really |also )?like (?:work|speak|travel|pass|have|be|go|find|learn|become|visit|live|do|get)\\b`, 'Ajoute « to » : « I’d like to work ».'], [`\\bhope (?:work|speak|travel|pass|have|be|go|find|learn|become|visit|live|get)\\b`, 'Ajoute « to » : « I hope to find ».']];
const GO_TO_HOME = ['\\bgo(?:ing)? to (?:my )?home\\b', 'On dit « go home », sans « to ».'];
const DID_PASSE = [`\\bdid not (?:went|was|had|did|saw|worked|finished|played|watched|visited|called|cooked|(?!need\\b|feed\\b|succeed\\b)\\w+ed)\\b`, 'Après « didn’t », le verbe reste à la base : « I didn’t go », « I didn’t finish ».'];
const HIER_PRESENT = [`\\b(?:yesterday|last \\w+) i (?:go|work|watch|play|eat|see|do|have|am|visit|finish)\\b|\\bi (?:go|work|watch|play|eat|see|have|visit|finish) (?:[a-z]+ ){0,4}(?:yesterday|last (?:night|week|weekend|saturday|sunday))\\b`, 'C’est terminé : mets le verbe au passé, comme « I went » ou « I worked ».'];
const PASSE = '\\b(?:i|we|it) (?:(?:also|just|then|only) )?(?:was|were|went|did|had|saw|ate|slept|met|got|took|made|came|ran|read|bought|drove|spent|stayed|left|wrote|spoke|woke|(?!need\\b|feed\\b)\\w+ed)\\b';
const SINCE_DUREE = [`\\bsince (?:about |almost )?${DUREE}\\b`, 'Avec une durée, utilise « for » : « for three months ».'];
const PRESENT_SINCE = ['\\bi (?:work|am working|am|know) (?:[a-z]+ ){0,4}(?:since|for)\\b', 'L’action continue : « I’ve worked here since… » ou « I’ve known… for… ».'];
const FOR_DATE = ['\\bfor (?:january|february|march|april|may|june|july|august|september|october|november|december|20\\d\\d)\\b', 'Avec un point de départ, utilise « since » : « since September ».'];

// Les critères gardent le format [source, conseil] utilisé par evalLibre.
const regle = (re, conseil) => [re.source, conseil];
const retard = regle(/\b(?:late|delayed|behind schedule|delay)\b/, 'Pour annoncer un retard, utilise « late » ou « delayed ».');
const devis = regle(/\b(?:quote|quotation|estimate|price|cost|how much|pricing)\b/, 'Pour une demande de prix, tu peux dire « a quote ».');
const invitation = regle(/\b(?:can|could|would|shall|let us|what about|how about|free|available|instead|works|better|meet|suggest|good for|prefer|please)\b/, 'Fais une proposition avec « How about…? » ou « Could we…? ».');
const dureeAttente = regle(/\b(?:for (?:about |almost |over )?(?:twenty|20) (?:minutes?|mins?)|(?:twenty|20) (?:minutes?|mins?) (?:now|so far))\b/, 'Pour la durée, dis « for twenty minutes ».');
const depuisMinutes = regle(/\bsince (?:about |almost )?(?:\d+|[a-z]+) (?:minutes?|mins?|hours?)\b/, 'Donne la durée avec « for », par exemple « for twenty minutes ».');
const but = regle(/\b(?:because|so (?:that )?(?:i|we)|(?:in order )?to (?:work|study|live|travel|talk|speak|meet|pass|get|be|become|find|understand|communicate|help|improve|learn|visit|earn|feel|make|manage|apply|use|go|read|watch|follow|build|join)|for (?:my|work|school|travel|a|the)|to (?:have|score|achieve|reach|communicate|find|understand|discuss|read|talk|call))\b/, 'Ajoute une raison avec « because » ou un objectif avec « to ».');

export const DAYS = [
  {
    n: 1, notion: 'habitude', titre: 'Un collègue présente ses horaires', defi: 'Décrire ton poste et ton heure d’arrivée', phrase: 'I usually get to work at eight.',
    a: message('pc1a', 'habitude', 'Hi, it’s Alex. I usually get to the office at eight, but tomorrow I’m going straight to the site. Could you meet me there at eight thirty? I’ll bring the plans.',
      ['straight to', 'directement à, sans passer ailleurs'],
      { q: 'Pourquoi Alex appelle-t-il ?', o: ['Pour fixer un rendez-vous.', 'Pour annuler une visite.', 'Pour te demander les plans.'], e: '« Could you meet me there? » propose un rendez-vous. Les plans, c’est Alex qui les apporte.' },
      { q: 'Où et quand dois-tu retrouver Alex demain ?', o: ['Sur le chantier à 8 h 30.', 'Au bureau à 8 h.', 'Au bureau à 8 h 30.', 'Sur le chantier à 8 h.'], e: '« Usually » décrit l’habitude, « tomorrow » introduit le changement. « There » renvoie au chantier. Le rendez-vous est à 8 h 30.' }),
    b: message('pc1b', 'habitude', 'Hi, it’s Nina. I usually train on Mondays, but this week I’m playing on Wednesday. The match starts at seven in the evening, so let’s meet at the station at six thirty.',
      ['train', 's’entraîner (ici, un verbe)'],
      { q: 'De quoi parle le message ?', o: ['D’un match et d’un rendez-vous.', 'D’un train en retard.', 'D’un entraînement reporté à lundi.'], e: '« The match starts at seven » et « let’s meet at the station » : on se retrouve avant le match.' },
      { q: 'À quelle heure faut-il être à la gare ?', o: ['À 18 h 30.', 'À 19 h.', 'À 18 h.', 'À 19 h 30.'], e: 'Le match commence à 19 h. Le rendez-vous à la gare est avant, à « six thirty ».' }),
    exprs: ['get-to-work', 'straight-to', 'bring'],
    ordre: ordre('pc1-o', 'habitude', 'I usually get to work at eight', 'J’arrive en général au travail à huit heures.'),
    rep: repete('pc1-r', 'habitude', 'I usually get to work at eight.', 'J’arrive en général au travail à huit heures.'),
    sans: dire('pc1-s', 'habitude', { fr: 'Dis que tu arrives en général au travail à huit heures.', model: 'I usually get to work at eight.', start: 'I usually…', indice: '« Arriver au travail » se dit « get to work ».', must: [['\\b(?:usually|normally|generally|always|often|every day)\\b', 'Ajoute un mot d’habitude, comme « usually ».'], ['\\b(?:get|arrive|start|begin|come|am at)\\b', 'Dis que tu arrives : « I get to work ».'], ['\\b(?:8|eight)\\b', 'Donne l’heure : « at eight ».']] }),
    l1: libre('pc1-l1', 'habitude', { question: 'What time do you usually get to work?', fr: 'Donne ton heure d’arrivée.', model: 'I usually get to work at eight thirty.', start: 'I usually get to work at…', indice: 'Une heure précise se dit avec « at ».', court: true, must: [[HEURE, 'Donne une heure : « at eight ».']], no: [['\\bi am (?:arrive|get|start|work)\\b', 'Enlève « am » et dis « I arrive at work at eight » ou « I get to work at eight ».']] }),
    l2: libre('pc1-l2', 'habitude', { question: 'What’s your job, and what are you working on this week?', fr: 'Présente ton poste, puis ce que tu fais cette semaine.', model: 'I work in ventilation. This week, I’m working on a new site.', start: 'I work… This week, I’m…', indice: 'Ton métier : « I work… ». Cette semaine : « I’m working… ».', must: [['\\bi (?:work|manage|install|design|prepare|help|am (?:an?|the|in)|do|study)\\b', 'Présente ton poste : « I work in… » ou « I’m a… ».'], ['\\b(?:i am|we are|am|are) (?:currently |also )?\\w+ing\\b', 'Pour cette semaine, utilise « I’m …ing » : « I’m working on… ».']], no: [['\\bi am work\\b', 'Pour ton métier, dis « I work in ventilation ».']] }),
    autre: libre('pc1-x', 'habitude', { question: 'And what time do you usually finish?', fr: 'Même structure, autre moment : donne ton heure de fin.', model: 'I usually finish at five.', start: 'I usually finish at…', indice: 'Garde la même phrase et change le verbe : « finish ».', court: true, must: [[HEURE, 'Donne une heure : « at five ».']], no: [['\\bi am finish\\b', 'Enlève « am » : « I finish at… ».']] }),
    conv: [
      libre('pc1-c1', 'habitude', { qui: 'nora', question: 'Tomorrow, the client wants to see you at eight thirty. Where will you meet Alex?', fr: 'Alex va directement sur le chantier. Indique votre lieu de rendez-vous.', model: 'I’ll meet Alex at the construction site.', start: 'At the…', indice: 'Alex va directement sur le chantier : « the site ».', court: true, must: [['\\b(?:on ?site|site|building site|construction site)\\b', 'Alex t’attend sur le chantier : « at the site ».']], no: [['\\bnot (?:at|on|to) (?:the )?(?:construction |building )?site\\b', 'Alex va justement sur le chantier : « at the site ».']] }),
      libre('pc1-c2', 'habitude', { qui: 'nora', question: 'What is Alex going to bring?', fr: 'Alex apporte les plans. Dis-le à Nora.', model: 'Alex is going to bring the plans.', start: 'Alex is going to…', indice: 'Le mot ressemble au français : « the plans ».', court: true, must: [['\\bplans?\\b', 'Alex apporte les plans : « the plans ».']], no: [['\\b(?:not|never|no) (?:bring(?:ing)? )?(?:the |any )?plans?\\b', 'Alex apporte bien les plans. Dis « the plans ».']] })
    ],
    mission: 'cafe'
  },
  {
    n: 2, notion: 'routine', titre: 'Un ami propose une sortie après le travail', defi: 'Dire ce que tu fais d’habitude et ce que tu ne fais pas', phrase: 'After work, I usually go home. I don’t go out.',
    a: message('pc2a', 'routine', 'Hey, it’s Sam. Are you free after work on Thursday? A few of us are going bowling at seven. We don’t usually stay late, so you’ll be home by ten. Text me if you want to come.',
      ['text me', 'envoie-moi un message'],
      { q: 'Quel est le but du message ?', o: ['Te proposer une sortie.', 'Annuler une soirée.', 'Décaler un rendez-vous.'], e: '« Are you free after work? » et « if you want to come » : c’est une invitation.' },
      { q: 'Que faut-il faire pour venir ?', o: ['Envoyer un message à Sam.', 'Réserver une piste.', 'Rejoindre Sam à dix heures.'], e: '« Text me » : envoie-moi un message. « By ten » veut dire « au plus tard à dix heures ».' }),
    b: message('pc2b', 'routine', 'Hi, it’s Laura from the office. We don’t usually work on Saturdays, but the team is coming in this weekend to finish the report. You don’t have to come. Just send me your figures by Friday.',
      ['figures', 'les chiffres'],
      { q: 'De quoi parle Laura ?', o: ['D’un samedi travaillé.', 'D’une réunion chaque samedi.', 'D’un rapport déjà terminé.'], e: '« We don’t usually work on Saturdays, but… » annonce une exception.' },
      { q: 'Que te demande Laura ?', o: ['D’envoyer tes chiffres pour vendredi.', 'De venir travailler samedi au bureau.', 'De finir le rapport sans aide.'], e: '« You don’t have to come » : tu n’es pas obligé de venir. « By Friday » fixe la date limite.' }),
    exprs: ['go-home', 'go-out', 'be-free'],
    ordre: ordre('pc2-o', 'routine', 'I don’t go out during the week', 'Je ne sors pas en semaine.'),
    rep: repete('pc2-r', 'routine', 'After work, I usually go home. I don’t go out.', 'Après le travail, je rentre en général chez moi. Je ne sors pas.'),
    sans: dire('pc2-s', 'routine', { fr: 'Dis que tu rentres après le travail et que tu ne sors pas.', model: 'After work, I usually go home. I don’t go out.', start: 'After work, I…', indice: 'Deux verbes : « go home » et « go out ».', must: [['\\b(?:go|get|come|return|head) (?:back |straight )?home\\b', 'Rentrer : « I go home ».'], ['\\b(?:do not|never) (?:usually |really )?go out\\b', 'Ne pas sortir : « I don’t go out ».']], no: [GO_TO_HOME] }),
    l1: libre('pc2-l1', 'routine', { question: 'What do you usually do after work?', fr: 'Raconte une habitude.', model: 'I usually go home and watch TV.', start: 'After work, I usually…', indice: 'Présent simple : « I go », « I watch », « I cook ».', must: [[HABITUDE, 'Dis une habitude au présent simple : « I go… », « I watch… ».']], no: [GO_TO_HOME, ['\\bi am (?:go|watch|play|cook|eat)\\b', 'Enlève « am » : « I go », « I watch ».']] }),
    l2: libre('pc2-l2', 'routine', { question: 'What don’t you do during the week?', fr: 'Dis une chose que tu ne fais pas.', model: 'I don’t go out during the week.', start: 'I don’t…', indice: 'La négation : « I don’t » suivi du verbe.', must: [[`\\bi (?:do not|never) (?:usually |really |often )?(?:${VERBES}|smoke|drink)\\b`, 'Utilise « I don’t » suivi du verbe : « I don’t play ».']], no: [['\\bi am do not\\b', 'Pour une habitude, dis « I don’t » puis le verbe.'], ['\\bi am not (?:go|play|work|watch|cook)\\b', 'Pour une habitude : « I don’t go », pas « I’m not go ».']] }),
    autre: libre('pc2-x', 'routine', { question: 'What do you usually do on Sunday morning?', fr: 'Même structure, autre moment de la semaine.', model: 'On Sunday morning, I usually sleep late and play football.', start: 'On Sunday morning, I…', indice: 'Présent simple : « I sleep », « I play ».', must: [[HABITUDE, 'Dis une habitude au présent simple : « I play… ».']], no: [GO_TO_HOME, ['\\bi am (?:go|watch|play|cook|eat|sleep)\\b', 'Enlève « am » : « I play », « I sleep ».']] }),
    conv: [
      libre('pc2-c1', 'routine', { qui: 'leo', question: 'Are you free on Thursday evening?', fr: 'Réponds comme tu veux : oui ou non.', model: 'Yes, I’m free after six.', start: 'Yes, I’m… / Sorry, I’m…', indice: 'Tu peux dire « I’m free » ou « I’m busy ».', court: true, must: [['\\b(?:yes|no|sure|sorry|busy|free|maybe|can|cannot|course|yeah|love|working)\\b', 'Dis si tu es disponible : « I’m free » ou « I’m busy ».']] }),
      libre('pc2-c2', 'routine', { qui: 'leo', question: 'We could go bowling at seven. What do you think?', fr: 'Accepte, refuse ou propose autre chose.', model: 'Sounds good, but I don’t want to go home late.', start: 'Sounds good… / I’d rather…', indice: 'Accepter : « Sounds good ». Refuser : « Sorry, I can’t ».', court: true, must: [['\\b(?:yes|yeah|sure|great|good|love|like|sounds|cannot|sorry|no|not|would|rather|prefer|ok|okay|perfect|let us|fine|nice|cool|idea)\\b', 'Réagis à la proposition : « Sounds good » ou « Sorry, I can’t ».']] })
    ],
    mission: 'cafe'
  },
  {
    n: 3, notion: 'passe', titre: 'Un technicien résume sa visite', defi: 'Raconter hier en trois phrases', phrase: 'I was at work. I went to a site. I didn’t finish late.',
    a: message('pc3a', 'passe', 'Hello, this is Ben. I went to the school this morning. I changed two filters and checked the fan. I didn’t replace the motor because it was fine. I’ll send the report tonight.',
      ['it was fine', 'il était en bon état'],
      { q: 'Quel est le but du message ?', o: ['Faire le point après une visite.', 'Demander des filtres.', 'Reporter une visite.'], e: '« I went », « I changed », « I checked » : Ben raconte ce qui est fait.' },
      { q: 'Qu’est-ce que Ben n’a pas remplacé ?', o: ['Le moteur du ventilateur.', 'Les filtres.', 'Le ventilateur et les filtres.'], e: '« I didn’t replace the motor because it was fine » : le moteur était en bon état.' }),
    b: message('pc3b', 'passe', 'Hi, it’s Chloe. The train was late last night, so I missed the start of the concert. I didn’t get home until midnight, but the music was great.',
      ['I missed', 'j’ai manqué, j’ai raté'],
      { q: 'Que raconte Chloe ?', o: ['Une soirée avec un contretemps.', 'Un concert annulé.', 'Un voyage pour le travail.'], e: 'Il y a eu un retard, mais « the music was great ».' },
      { q: 'Pourquoi Chloe a manqué le début du concert ?', o: ['Le train avait du retard.', 'Le concert a commencé à minuit.', 'La salle était trop loin.'], e: '« The train was late, so I missed the start » : « so » introduit la conséquence.' }),
    exprs: ['last-night', 'miss', 'it-was-fine'],
    ordre: ordre('pc3-o', 'passe', 'I didn’t work last Sunday', 'Je n’ai pas travaillé dimanche dernier.'),
    rep: repete('pc3-r', 'passe', 'I was at work. I went to a site. I didn’t finish late.', 'J’étais au travail. Je suis allé sur un chantier. Je n’ai pas fini tard.'),
    sans: dire('pc3-s', 'passe', { fr: 'Raconte : tu étais au travail, tu es allé sur un chantier, tu n’as pas fini tard.', model: 'I was at work. I went to a site. I didn’t finish late.', start: 'I was…', indice: 'Trois verbes : « was », « went », « didn’t finish ».', must: [['\\bi was\\b', 'Pour « j’étais » : « I was ».'], ['\\bwent\\b', 'Pour « je suis allé » : « I went ».'], ['\\bdid not finish\\b', 'Pour « je n’ai pas fini » : « I didn’t finish ».']], no: [DID_PASSE] }),
    l1: libre('pc3-l1', 'passe', { question: 'What did you do yesterday?', fr: 'Raconte une ou deux actions d’hier.', model: 'Yesterday I worked in the morning. Then I went to the gym.', start: 'Yesterday, I…', indice: 'Au passé : « I went », « I worked », « I had ».', must: [[PASSE, 'Mets ton verbe au passé : « I went », « I worked ».']], no: [DID_PASSE, HIER_PRESENT] }),
    l2: libre('pc3-l2', 'passe', { question: 'What didn’t you do last weekend?', fr: 'Dis une chose que tu n’as pas faite.', model: 'I didn’t go out last weekend.', start: 'I didn’t…', indice: 'Après « didn’t », le verbe ne change pas.', must: [['\\bi (?:did not \\w+|was not)\\b', 'Utilise « I didn’t » suivi du verbe : « I didn’t go out ».']], no: [DID_PASSE] }),
    autre: libre('pc3-x', 'passe', { question: 'What did you do last Saturday?', fr: 'Même structure, autre jour.', model: 'Last Saturday, I saw my friends and we watched a match.', start: 'Last Saturday, I…', indice: 'Au passé : « I saw », « I watched », « I went ».', must: [[PASSE, 'Mets ton verbe au passé : « I saw », « I watched ».']], no: [DID_PASSE, HIER_PRESENT] }),
    conv: [
      libre('pc3-c1', 'passe', { qui: 'nora', question: 'How was your last day at work?', fr: 'Dis comment ça s’est passé.', model: 'It was busy, but it went well.', start: 'It was…', indice: 'Commence par « It was ».', court: true, must: [['\\b(?:was|went|good|great|fine|ok|okay|bad|difficult|hard|long|busy|easy|nice|tiring|well)\\b', 'Donne ton avis : « It was good ».']] }),
      libre('pc3-c2', 'passe', { qui: 'nora', question: 'Did you finish everything?', fr: 'Dis ce qui est fini ou non.', model: 'No, I didn’t. I still need to send the report.', start: 'Yes, I did. / No, I didn’t…', indice: 'Réponse brève : « Yes, I did » ou « No, I didn’t ».', court: true, must: [['\\b(?:yes|no|did|finished|not|almost|everything|yeah)\\b', 'Réponds : « Yes, I did » ou « No, I didn’t ».']], no: [DID_PASSE] })
    ],
    mission: 'reunion'
  },
  {
    n: 4, notion: 'rdv', titre: 'Un client change son rendez-vous', defi: 'Refuser le matin et proposer l’après-midi', phrase: 'I can’t make it in the morning. Could we meet at two instead?',
    a: message('pc4a', 'rdv', 'Good morning, this is Mrs. Reed. I have an appointment tomorrow at ten, but I can’t make it in the morning. Could you come at three in the afternoon instead of ten? If not, please call me back.',
      ['instead of', 'au lieu de'],
      { q: 'Que veut Mrs. Reed ?', o: ['Déplacer un rendez-vous.', 'Annuler définitivement une visite.', 'Confirmer l’heure prévue.'], e: '« Could you come at three? » propose une autre heure le même jour.' },
      { q: 'Quelle nouvelle heure est proposée ?', o: ['15 h.', '10 h.', '13 h.', '17 h.'], e: '« At three in the afternoon instead of ten » : le rendez-vous passe de 10 h à 15 h. L’ancien horaire vient après « instead of ».' }),
    b: message('pc4b', 'rdv', 'Hi, this is the sports club. The class on Tuesday is in room two instead of room five, because of the repairs. It still starts at six. Please bring your card.',
      ['still', 'toujours (rien n’a changé)'],
      { q: 'Quel est le but du message ?', o: ['Signaler un changement de salle.', 'Annuler le cours de mardi.', 'Demander une carte perdue.'], e: '« In room two instead of room five » : la salle change.' },
      { q: 'Qu’est-ce qui ne change pas ?', o: ['L’heure du cours.', 'La salle.', 'La salle et l’heure.'], e: '« It still starts at six » : « still » indique que l’heure reste la même.' }),
    exprs: ['instead-of', 'make-it', 'call-back'],
    ordre: ordre('pc4-o', 'rdv', 'Could we meet at two instead of ten', 'Pourrait-on se voir à quatorze heures au lieu de dix heures ?'),
    rep: repete('pc4-r', 'rdv', 'I can’t make it in the morning. Could we meet at two instead?', 'Je ne peux pas venir le matin. On pourrait se voir à quatorze heures à la place ?'),
    sans: dire('pc4-s', 'rdv', { fr: 'Refuse le matin et propose quatorze heures.', model: 'I can’t make it in the morning. Could we meet at two instead?', start: 'I can’t…', indice: 'Deux temps : « I can’t make it », puis « Could we…? ».', must: [[REFUS, 'Refuse d’abord : « I can’t make it in the morning ».'], ['\\b(?:2|two|14)\\b', 'Propose l’heure : « at two ».']] }),
    l1: libre('pc4-l1', 'rdv', { question: 'Can we meet tomorrow at nine in the morning?', fr: 'Refuse le matin et propose une heure l’après-midi.', model: 'Sorry, I can’t make it in the morning. How about three in the afternoon?', start: 'Sorry, I can’t… How about…?', indice: 'Proposer : « How about three? » ou « Could we meet at three? ».', must: [[REFUS, 'Refuse d’abord : « I can’t in the morning ».'], ['\\b(?:afternoon|after lunch|[1-6]|1[3-8]|one|two|three|four|five|six)\\b', 'Propose une heure l’après-midi : « at three ».']] }),
    l2: libre('pc4-l2', 'rdv', { question: 'The client wants to come on Monday, but you’re only free on Wednesday. What do you say?', fr: 'Propose mercredi au lieu de lundi.', model: 'I’m not free on Monday. Could you come on Wednesday instead?', start: 'I’m not free on Monday…', indice: 'Tu peux terminer par « instead », comme dans « Could you come on Wednesday instead? »', must: [['\\bwednesday\\b', 'Propose le bon jour : « Wednesday ».'], ['\\b(?:instead|not|cannot|sorry|only|could|can|how about|what about|free|available|prefer|better|busy|would)\\b', 'Fais une proposition : « Could you come on Wednesday? ».']], no: [['\\bmonday (?:is|works|would be) (?:ok|okay|fine|good|perfect|great)\\b', 'Lundi n’est pas possible : propose « Wednesday ».'], ['\\bnot (?:free |available )?on wednesday\\b', 'C’est mercredi que tu es libre : « on Wednesday ».']] }),
    autre: libre('pc4-x', 'rdv', { question: 'Do you want to have dinner on Friday evening?', fr: 'Même structure avec un ami : refuse vendredi et propose un autre jour.', model: 'Sorry, I can’t make it on Friday. How about Saturday?', start: 'Sorry, I can’t… How about…?', indice: 'Refuse, puis propose : « How about Saturday? ».', must: [[REFUS, 'Refuse d’abord : « Sorry, I can’t make it on Friday ».'], ['\\b(?:monday|tuesday|wednesday|thursday|saturday|sunday|tomorrow|next week|another day)\\b', 'Propose un autre jour : « How about Saturday? ».']] }),
    conv: [
      libre('pc4-c1', 'rdv', { qui: 'marcus', question: 'I’m sorry, I need to move our appointment. What time works for you?', fr: 'Donne un moment qui te convient.', model: 'Two in the afternoon works for me.', start: '… works for me.', indice: '« Two o’clock works for me ».', court: true, must: [[`${HEURE}|\\b(?:morning|afternoon|evening|any ?time|tonight)\\b`, 'Donne une heure ou un moment : « two in the afternoon ».']] }),
      libre('pc4-c2', 'rdv', { qui: 'marcus', question: 'Perfect. Could you confirm the day and the time?', fr: 'Confirme un jour et une heure.', model: 'Yes, Thursday at two.', start: 'Yes, … at …', indice: 'Le jour, puis « at » et l’heure.', court: true, must: [[JOUR, 'Donne le jour : « Thursday ».'], [HEURE, 'Donne aussi l’heure : « at two ».']] })
    ],
    mission: 'chantier'
  },
  {
    n: 5, notion: 'quiquoi', titre: 'Le fournisseur réclame une information', defi: 'Expliquer qui envoie quoi, et quand', phrase: 'I’ll send the address today. The driver will pick up the boxes at two.',
    a: message('pc5a', 'quiquoi', 'Hello, this is Maya from the warehouse. Your filters are ready, but I still need the site address. Could you send it to me by noon? Our driver will pick up the boxes at two and bring them to you tomorrow.',
      ['pick up', 'passer prendre, récupérer'],
      { q: 'Pourquoi Maya appelle-t-elle ?', o: ['Il lui manque l’adresse.', 'Les filtres sont en rupture.', 'La livraison est annulée.'], e: '« I still need the site address » : il manque encore l’adresse du chantier.' },
      { q: 'Que dois-tu envoyer, et pour quand ?', o: ['L’adresse du chantier, au plus tard à midi.', 'Les filtres, au plus tard à midi.', 'L’adresse du chantier, à 14 h.', 'Les cartons, demain.'], e: '« It » renvoie à l’adresse et « by noon » fixe la limite. À 14 h, c’est le chauffeur qui récupère les cartons.' }),
    b: message('pc5b', 'quiquoi', 'Hi, it’s Tom. I can pick up the pizzas on my way, but I can’t bring drinks. Could you buy some water and juice? Everyone is arriving at eight.',
      ['on my way', 'sur mon chemin'],
      { q: 'De quoi parle Tom ?', o: ['De l’organisation d’un repas.', 'D’une commande au restaurant du bureau.', 'D’un retard de livraison.'], e: 'Tom prend les pizzas et les invités arrivent à huit heures.' },
      { q: 'De quoi dois-tu t’occuper ?', o: ['De l’eau et du jus.', 'Des pizzas.', 'Des pizzas et des boissons.'], e: '« I can’t bring drinks. Could you buy some water and juice? » : les boissons sont pour toi.' }),
    exprs: ['pick-up', 'by-noon', 'on-my-way'],
    ordre: ordre('pc5-o', 'quiquoi', 'I will send you the address by noon', 'Je t’enverrai l’adresse au plus tard à midi.'),
    rep: repete('pc5-r', 'quiquoi', 'I’ll send the address today. The driver will pick up the boxes at two.', 'J’enverrai l’adresse aujourd’hui. Le chauffeur récupérera les cartons à quatorze heures.'),
    sans: dire('pc5-s', 'quiquoi', { fr: 'Dis que tu envoies l’adresse aujourd’hui et que le chauffeur récupère les cartons à quatorze heures.', model: 'I’ll send the address today. The driver will pick up the boxes at two.', start: 'I’ll send…', indice: '« Envoyer » : send. « Récupérer » : pick up.', must: [['\\bsend(?:ing)?\\b', 'Envoyer : « I’ll send ».'], ['\\baddress\\b', 'L’adresse : « the address » (deux d).'], ['\\b(?:pick(?:s|ing)? (?:\\w+ ){0,3}up|collect\\w*|get|take)\\b', 'Récupérer : « pick up the boxes ».']] }),
    l1: libre('pc5-l1', 'quiquoi', { question: 'Who needs to send what, and when?', fr: 'Maya attend l’adresse du chantier pour midi au plus tard. Dis ce que tu dois lui envoyer et pour quand.', model: 'I need to send the site address to Maya by noon.', start: 'I need to send…', indice: 'Qui, quoi, quand : « I need to send … by … ».', must: [['\\b(?:i|we)\\b', 'Dis qui doit agir en commençant par « I » ou « we ».'], ['\\b(?:send|give|email|text|share)\\w*\\b', 'Dis l’action : « I need to send ».'], ['\\baddress\\b', 'Dis quoi : « the address ».'], ['\\b(?:noon|midday|12|twelve)\\b', 'Donne la limite exacte avec « by noon ».']], no: [['\\b(?:after (?:noon|midday|twelve|12)|tomorrow|(?:do not|will not|cannot) (?:need to )?send)\\b', 'Maya a besoin de l’adresse aujourd’hui, au plus tard à midi.']] }),
    l2: libre('pc5-l2', 'quiquoi', { question: 'What will the driver do?', fr: 'Le chauffeur récupère les cartons et les livre demain. Explique les deux étapes.', model: 'The driver will pick up the boxes today and deliver them tomorrow.', start: 'The driver will…', indice: 'D’abord « pick up », ensuite « bring ».', must: [['\\b(?:pick(?:s|ing)? (?:\\w+ ){0,3}up|collect\\w*|get|take)\\b', 'D’abord, récupérer : « pick up the boxes ».'], ['\\b(?:bring|brings|deliver|delivers|drop|come)\\b', 'Ensuite, apporter : « bring them ».']] }),
    autre: libre('pc5-x', 'quiquoi', { question: 'You’re having dinner with friends. Who is bringing what?', fr: 'Même idée entre amis : dis ce que tu apportes et ce qu’un ami apporte.', model: 'I’ll bring the drinks and my friend will bring a cake.', start: 'I’ll bring…', indice: '« I’ll bring … and my friend will bring … ».', must: [['\\bi (?:will |am |can )?(?:bring|bringing|buy|buying|make|making|pick)\\b', 'Dis ce que tu apportes : « I’ll bring… ».'], ['\\b(?:he|she|they|friends?|brother|sister|you|we|\\w+ (?:is|will) (?:bring|bringing|buy|buying|make|making))\\b', 'Ajoute l’autre personne : « my friend will bring… ».']] }),
    conv: [
      libre('pc5-c1', 'quiquoi', { qui: 'priya', question: 'I still don’t have the address. When can you send it?', fr: 'Propose un moment pour l’envoi.', model: 'I can send it in ten minutes.', start: 'I can send it…', indice: '« today », « by noon », « in ten minutes ».', court: true, must: [[`${HEURE}|\\b(?:today|tomorrow|now|morning|afternoon|tonight|minutes?|right away|soon|immediately|hour)\\b`, 'Dis quand : « today » ou « in ten minutes ».']] }),
      libre('pc5-c2', 'quiquoi', { qui: 'priya', question: 'Thanks. Can you pick up the boxes, or should we bring them to you?', fr: 'Choisis une solution.', model: 'Could you bring them to the site, please?', start: 'Could you… / We can…', indice: '« Pick up » si tu vas les chercher, « bring » si on te les apporte.', court: true, must: [['\\b(?:pick|collect|bring|deliver|come|get|send)\\b', 'Choisis : « We can pick them up » ou « Please bring them ».']] })
    ],
    mission: 'fournisseur'
  },
  {
    n: 6, notion: 'duree', titre: 'Un nouvel apprenti parle de son expérience', defi: 'Dire depuis quand tu travailles dans l’entreprise', phrase: 'I’ve worked here since September.',
    a: message('pc6a', 'duree', 'Hi, I’m Leah, the new apprentice. I’ve been here since September. I’ve worked in the office for three months, but I haven’t visited a site yet. Could I come with you next week?',
      ['not … yet', 'pas encore'],
      { q: 'Pourquoi Leah te parle-t-elle ?', o: ['Pour demander à t’accompagner sur un chantier.', 'Pour te prévenir de son départ.', 'Pour te demander de changer de bureau.'], e: '« Could I come with you next week? » est une demande.' },
      { q: 'Depuis quand Leah est-elle dans l’entreprise ?', o: ['Depuis septembre.', 'Depuis trois semaines.', 'Depuis la semaine dernière.'], e: '« Since September » donne le point de départ. « For three months » donne la durée.' }),
    b: message('pc6b', 'duree', 'Hi, it’s Marco from the running group. I’ve run with this club for five years, but we’ve only trained here since May. The track is great. Come on Sunday if you like.',
      ['track', 'la piste'],
      { q: 'Que fait Marco dans ce message ?', o: ['Il présente le club et t’invite.', 'Il annule la séance de dimanche.', 'Il cherche un nouveau club.'], e: '« Come on Sunday if you like » : c’est une invitation.' },
      { q: 'Depuis combien de temps Marco court avec ce club ?', o: ['Depuis cinq ans.', 'Depuis mai.', 'Depuis dimanche.'], e: '« For five years » concerne le club. « Since May » concerne seulement la piste.' }),
    exprs: ['since-september', 'for-three-months', 'not-yet'],
    ordre: ordre('pc6-o', 'duree', 'I have worked here since September', 'Je travaille ici depuis septembre.'),
    rep: repete('pc6-r', 'duree', 'I’ve worked here since September. I’ve known my team for three months.', 'Je travaille ici depuis septembre. Je connais mon équipe depuis trois mois.'),
    sans: dire('pc6-s', 'duree', { fr: 'Dis que tu travailles ici depuis septembre et que tu connais ton équipe depuis trois mois.', model: 'I’ve worked here since September. I’ve known my team for three months.', start: 'I’ve worked…', indice: '« Since » avec septembre, « for » avec trois mois.', must: [['\\bsince september\\b', 'Point de départ : « since September ».'], ['\\bfor (?:about )?(?:3|three) months\\b', 'Durée : « for three months ».']], no: [SINCE_DUREE, FOR_DATE, PRESENT_SINCE] }),
    l1: libre('pc6-l1', 'duree', { question: 'How long have you worked for your company?', fr: 'Donne une durée ou un point de départ.', model: 'I’ve worked there since September.', start: 'I’ve worked there…', indice: '« Since » + date, ou « for » + durée.', court: true, must: [[`\\bsince \\w+|\\b(?:for )?(?:about |almost |over |nearly |more than )?${DUREE}\\b`, 'Dis depuis quand : « since September » ou « for three months ».']], no: [SINCE_DUREE, FOR_DATE, PRESENT_SINCE] }),
    l2: libre('pc6-l2', 'duree', { question: 'What have you learned since you started?', fr: 'Dis une chose que tu as apprise.', model: 'I’ve learned to read plans and prepare quotes.', start: 'I’ve learned to…', indice: 'Pour une compétence, dis « I’ve learned to » puis le verbe.', must: [['\\bi (?:have (?:\\w+ )?)?(?:learned|learnt|discovered|improved|understood|seen|met|done|started|worked|used|visited|become)\\b', 'Commence par « I’ve learned… ».']], no: [['\\bi have learn\\b', 'Après « have », dis « learned » ou « learnt ».']] }),
    autre: libre('pc6-x', 'duree', { question: 'How long have you known your best friend?', fr: 'Même structure, hors du travail.', model: 'I’ve known him for ten years.', start: 'I’ve known…', indice: '« For » + durée, ou « since » + point de départ.', court: true, must: [[`\\bsince \\w+|\\b(?:for )?(?:about |almost |over |nearly |more than )?${DUREE}\\b`, 'Dis depuis quand : « for ten years » ou « since school ».']], no: [SINCE_DUREE, FOR_DATE, PRESENT_SINCE] }),
    conv: [
      libre('pc6-c1', 'duree', { qui: 'priya', question: 'Are you new here? How long have you been here?', fr: 'Réponds, puis dis depuis quand tu es là.', model: 'Not really. I’ve been here since September.', start: 'I’ve been here…', indice: '« I’ve been here since… ».', court: true, must: [['\\b(?:(?:since|for|started in|started on|joined in|joined on) \\w+|(?:a|an|\\d+|\\w+) (?:days?|weeks?|months?|years?)|just started|just joined|first day)\\b', 'Réponds : « Yes, I started in September ».']], no: [SINCE_DUREE, FOR_DATE, PRESENT_SINCE] }),
      libre('pc6-c2', 'duree', { qui: 'priya', question: 'Have you ever worked on a construction site?', fr: 'Oui, non, ou pas encore.', model: 'Yes, I have. I’ve worked on three sites.', start: 'Yes, I have. / Not yet…', indice: 'Réponse brève : « Yes, I have » ou « Not yet ».', court: true, must: [['\\b(?:yes|no|not|have|never|once|yeah|several|many)\\b', 'Réponds : « Yes, I have » ou « Not yet ».']] })
    ],
    mission: 'chantier'
  },
  {
    n: 7, notion: 'avenir', titre: 'Un ami parle de ses projets', defi: 'Te présenter, puis parler de ton avenir', phrase: 'I’d like to speak English fluently. I hope to pass the TOEIC.',
    a: message('pc7a', 'avenir', 'Hey, it’s Jamie. I’m finishing my course in June. After that, I’d like to work abroad for a year. I hope to find a job in Dublin, so I’m practising my English every evening.',
      ['abroad', 'à l’étranger'],
      { q: 'De quoi parle Jamie ?', o: ['De ses projets après sa formation.', 'De ses vacances à Dublin.', 'De son emploi actuel à l’étranger.'], e: '« I’d like to » et « I hope to » parlent de projets, pas encore réalisés.' },
      { q: 'Que fait Jamie pour se préparer ?', o: ['Travailler son anglais chaque soir.', 'Chercher un logement à Dublin.', 'Commencer une formation en juin.'], e: '« So I’m practising my English every evening » : « so » introduit la conséquence. En juin, la formation se termine.' }),
    b: message('pc7b', 'avenir', 'Hello, this is the training centre. We’d like to offer you a place on the safety course. It starts on the third of March and lasts two days. Please reply by Friday if you want to come.',
      ['lasts', 'dure'],
      { q: 'Quel est le but du message ?', o: ['Te proposer une place en formation.', 'Annuler une formation.', 'Te demander tes résultats.'], e: '« We’d like to offer you a place » : on te propose une place.' },
      { q: 'Combien de temps dure la formation ?', o: ['Deux jours.', 'Un jour.', 'Une semaine.'], e: '« Lasts two days » donne la durée. « The third of March » est la date de début.' }),
    exprs: ['id-like-to', 'i-hope-to', 'abroad'],
    ordre: ordre('pc7-o', 'avenir', 'I would like to work abroad one day', 'J’aimerais travailler à l’étranger un jour.'),
    rep: repete('pc7-r', 'avenir', 'I’d like to speak English fluently. I hope to find a good job.', 'J’aimerais parler anglais couramment. J’espère trouver un bon emploi.'),
    sans: dire('pc7-s', 'avenir', { fr: 'Dis que tu aimerais parler anglais couramment et que tu espères trouver un bon emploi.', model: 'I’d like to speak English fluently. I hope to find a good job.', start: 'I’d like to…', indice: '« I’d like to » puis « I hope to ».', must: [['\\b(?:would (?:really )?(?:like|love) to|want to)\\b', 'J’aimerais : « I’d like to ».'], ['\\bhope to\\b', 'J’espère : « I hope to ».']], no: SANS_TO }),
    l1: libre('pc7-l1', 'avenir', { question: 'What would you like to do in the next two years?', fr: 'Donne un projet.', model: 'I’d like to become a project manager.', start: 'I’d like to…', indice: '« I’d like to » ou « I hope to », puis le verbe.', must: [[PROJET + '\\s+\\w+', 'Commence par « I’d like to… » ou « I hope to… ».']], no: SANS_TO }),
    l2: libre('pc7-l2', 'avenir', { question: 'Can you introduce yourself and tell me about your plans?', fr: 'Présente-toi, puis parle d’un projet.', model: 'I’m an apprentice in ventilation. I hope to manage my own projects.', start: 'I’m… I hope to…', indice: 'Deux phrases : « I’m… », puis « I’d like to… ».', must: [['\\b(?:i am|my name|i work|i study)\\b', 'Présente-toi : « I’m… » ou « I work… ».'], [PROJET + '\\s+\\w+', 'Ajoute un projet : « I’d like to… ».']], no: SANS_TO }),
    autre: libre('pc7-x', 'avenir', { question: 'Which country would you like to visit one day?', fr: 'Même structure, pour un voyage.', model: 'I’d like to visit Japan because I love the food.', start: 'I’d like to visit…', indice: '« I’d like to visit », puis le pays.', court: true, must: [['\\b(?!(?:yes|no|not|the|sorry|maybe|know|what|okay|would|like|to|visit|go)\\b)(?:[a-z]{4,}|usa|uk|uae|us)\\b', 'Nomme un pays : « I’d like to visit Japan ».']], no: SANS_TO }),
    conv: [], mission: 'gare', bilan: true
  },
  // Semaine 2. Les données utiles à une réponse sont aussi données dans le bloc maison.
  {
    n: 8, notion: 'quiquoi', titre: 'Une relance chez le fournisseur', defi: 'Demander un devis et vérifier le délai', phrase: 'Could you send me a quote for twelve filters?',
    a: message('pc8a', 'quiquoi', 'Hi, it’s Kate from West Air. Thanks for your message. All twelve filters are in stock. I’ll email you the quote this afternoon. If you order today, we can deliver on Friday, not Thursday.',
      ['in stock', 'disponible en stock'],
      { q: 'Pourquoi Kate rappelle-t-elle ?', o: ['Pour donner suite à la demande de devis.', 'Pour signaler une erreur de facturation.', 'Pour demander un acompte au client.'], e: 'Kate a les filtres et va envoyer le devis. La commande reste à passer.' },
      { q: 'Que recevras-tu cet après-midi ?', o: ['Le devis.', 'Le colis.', 'La facture.'], e: 'Kate envoie le devis par mail cet après-midi. La livraison est possible vendredi.' }),
    b: message('pc8b', 'quiquoi', 'Hey, it’s Josh. I’ve booked a table for six people at eight tonight. Could you pick up the cake on your way? I’ll bring the candles. The bakery closes at seven.',
      ['candles', 'bougies'],
      { q: 'Qu’organise Josh ?', o: ['Un dîner pour six personnes.', 'Un cours de pâtisserie.', 'Une livraison au bureau.'], e: 'Josh a réservé une table. Il répartit les préparatifs du repas.' },
      { q: 'Que dois-tu faire avant 19 h ?', o: ['Récupérer le gâteau.', 'Réserver une table.', 'Aller acheter les bougies.'], e: 'Josh apporte les bougies. La boulangerie ferme une heure avant le dîner.' }),
    exprs: ['ask-quote', 'in-stock', 'lead-time'],
    ordre: ordre('pc8-o', 'quiquoi', 'Could you send me a quote', 'Pourriez-vous m’envoyer un devis ?'),
    rep: repete('pc8-r', 'quiquoi', 'Could you send me a quote for twelve filters?', 'Pourriez-vous m’envoyer un devis pour douze filtres ?'),
    sans: dire('pc8-s', 'quiquoi', { fr: 'Demande poliment un devis pour douze filtres.', model: 'Could you send me a quote for twelve filters?', start: 'Could you…', indice: 'Utilise « for » devant la quantité.', must: [devis, regle(/\b(?:twelve|12|a dozen) (?:air |new )?filters\b/, 'Précise « twelve filters ».'), regle(/\b(?:could|can|would|please|may|how much)\b/, 'Essaie « Could you…? » ou ajoute « please ».')] }),
    l1: libre('pc8-l1', 'quiquoi', { question: 'What would you like a quote for?', fr: 'Indique le produit et sa quantité. Il te faut douze filtres.', model: 'We need twelve filters.', start: 'We need…', indice: 'Le nombre se place avant le produit.', court: true, must: [regle(/\b(?:twelve|12|a dozen)\b/, 'Indique la quantité demandée, « twelve ».'), regle(/\bfilters\b/, 'Nomme le produit au pluriel, « filters ».')], no: [regle(/\b(?:not|no|do not need) (?:12|twelve|filters)\b/, 'Confirme que tu veux les douze filtres.')] }),
    l2: libre('pc8-l2', 'quiquoi', { question: 'We have the filters. What else do you need to know?', fr: 'Demande quand la livraison est possible.', model: 'When can you deliver them?', start: 'When can you…', indice: 'Tu peux aussi poser la question avec « lead time ».', must: [regle(/\b(?:when|how long|what|could|can|would|is|do|how soon|what is|how quickly)\b/, 'Pose une question, par exemple avec « When…? ».'), regle(/\b(?:deliver\w*|lead time|arriv\w*|get them|receive\w*|shipping)\b/, 'Demande la date ou le délai de livraison.')] }),
    autre: libre('pc8-x', 'quiquoi', { question: 'You need two train tickets. What do you ask at the station?', fr: 'Demande le prix de deux billets.', model: 'How much are two tickets?', start: 'How much…', indice: 'Deux billets se dit « two tickets ».', must: [devis, regle(/\b(?:two|2) (?:train |return |single )?tickets\b/, 'Précise qu’il te faut deux billets.')] }),
    conv: [
      libre('pc8-c1', 'quiquoi', { qui: 'priya', question: 'Should I call you or email you the quote?', fr: 'Demande à recevoir le devis par mail.', model: 'By email, please.', start: 'By…', indice: 'Pour le mode d’envoi, pense à « by ».', court: true, must: [regle(/\be ?mail\b/, 'Choisis le mail avec « by email ».')], no: [regle(/\b(?:no|not|do not|never) (?:by )?e ?mail\b/, 'Tu souhaites bien le recevoir par mail.')] }),
      libre('pc8-c2', 'quiquoi', { qui: 'priya', question: 'We can deliver on Friday. Where should we take the filters?', fr: 'Indique que la livraison se fait directement sur le chantier.', model: 'Please deliver them to the site.', start: 'To the…', indice: 'Le chantier se dit « the site ».', court: true, must: [regle(/\b(?:site|onsite|jobsite)\b/, 'Indique la destination avec « to the site ».')], no: [regle(/\bnot (?:to |at |on )?(?:the )?site\b/, 'Le chantier est bien la destination.')] })
    ], mission: 'fournisseur'
  },
  {
    n: 9, notion: 'rdv', titre: 'Le train prend du retard', defi: 'Prévenir un collègue et décaler une réunion', phrase: 'I’m running late. Could we meet at ten instead?',
    a: message('pc9a', 'rdv', 'Hi, it’s Dan. My train is running twenty minutes late. I won’t make it to our nine thirty meeting. Could we push it back to ten? Let’s still meet in the main office.',
      ['push it back', 'le décaler à plus tard'],
      { q: 'Que demande Dan ?', o: ['De commencer la réunion plus tard.', 'De déplacer la réunion en ligne.', 'De le retrouver à la gare.'], e: 'Dan garde le lieu et propose une heure plus tardive.' },
      { q: 'À quelle heure propose-t-il de commencer ?', o: ['À 10 h.', 'À 9 h 30.', 'À 9 h 50.'], e: 'Dan propose « ten ». Les vingt minutes concernent le train, il ne faut pas les ajouter à l’ancien horaire.' }),
    b: message('pc9b', 'rdv', 'Hi, this is Green Street Dental. Your dentist is away on Tuesday. We can see you on Thursday at the same time, or on Friday morning. Please call us today to tell us which day you prefer.',
      ['away', 'absent'],
      { q: 'Que propose le cabinet ?', o: ['Deux autres créneaux de visite.', 'Un changement de dentiste.', 'Une visite à domicile.'], e: 'Le dentiste est absent mardi. Le cabinet propose jeudi ou vendredi.' },
      { q: 'Quand faut-il rappeler ?', o: ['Aujourd’hui.', 'Jeudi matin.', 'Vendredi matin.'], e: '« Call us today » fixe le moment de l’appel. Les autres jours concernent le rendez-vous.' }),
    exprs: ['running-late', 'push-back', 'work-for-you'],
    ordre: ordre('pc9-o', 'rdv', 'Can we meet at ten instead', 'On peut se voir à dix heures à la place ?'),
    rep: repete('pc9-r', 'rdv', 'I’m running late. Could we meet at ten instead?', 'Je suis en retard. Pourrait-on se voir à dix heures à la place ?'),
    sans: dire('pc9-s', 'rdv', { fr: 'Annonce ton retard et propose dix heures.', model: 'I’m running late. Could we meet at ten instead?', start: 'I’m…', indice: 'Fais deux phrases. Donne le problème puis l’heure.', must: [retard, invitation, regle(/\b(?:10|ten)\b/, 'Propose dix heures avec « at ten ».')] }),
    l1: libre('pc9-l1', 'rdv', { question: 'Where are you? We’re waiting for you.', fr: 'Explique que ton train a du retard.', model: 'Sorry, my train is delayed.', start: 'Sorry, my…', indice: 'Le sujet est « my train ».', must: [regle(/\b(?:train|rail|rer|metro)\b/, 'Indique le moyen de transport.'), retard], no: [regle(/\b(?:is not|not|never) (?:running )?(?:late|delayed)\b/, 'Ici, le train a bien du retard.')] }),
    l2: libre('pc9-l2', 'rdv', { question: 'What time would be better for you?', fr: 'Propose de reporter la réunion à dix heures.', model: 'How about ten?', start: 'How about…', indice: 'Une question courte suffit.', must: [regle(/\b(?:ten|10)\b/, 'Le nouvel horaire est dix heures.'), invitation], no: [regle(/\b(?:not|cannot meet|busy) (?:at )?(?:ten|10)\b/, 'Propose dix heures comme solution.')] }),
    autre: libre('pc9-x', 'rdv', { question: 'Dinner is at seven. Is that OK?', fr: 'Tu arrives tard. Propose huit heures à la place.', model: 'Could we make it eight instead?', start: 'Could we…', indice: '« Make it eight » permet de proposer huit heures.', must: [regle(/\b(?:eight|8|20)\b/, 'Donne la nouvelle heure, « eight ».'), invitation] }),
    conv: [
      libre('pc9-c1', 'rdv', { qui: 'marcus', question: 'Do we need to change the meeting place too?', fr: 'Dis que le lieu reste le même.', model: 'No, same place.', start: 'No…', indice: '« Same » veut dire « même ».', court: true, must: [regle(/\b(?:no|same|as planned|do not|nope|usual place)\b/, 'Tu peux dire « No, same place ».')], no: [regle(/\b(?:not the same|different place)\b/, 'Le lieu reste le même.')] }),
      libre('pc9-c2', 'rdv', { qui: 'marcus', question: 'Can you text me when you arrive?', fr: 'Confirme que tu lui écriras en arrivant.', model: 'Sure, I’ll text you when I get there.', start: 'Sure, I’ll…', indice: 'Utilise « when I arrive » ou « when I get there ».', must: [regle(/\b(?:text|message|sms)\b/, 'Précise que tu enverras un message.'), regle(/\b(?:arriv\w*|get there|am there|reach|upon arrival)\b/, 'Ajoute le moment de ton arrivée.')], no: [regle(/\b(?:cannot|will not) (?:text|send|message)\b/, 'Confirme que tu lui écriras.'), regle(/\bwhen i will\b/, 'Après « when », dis « when I arrive ».')] })
    ], mission: 'gare'
  },
  {
    n: 10, notion: 'passe', titre: 'Une panne dans la salle des serveurs', defi: 'Raconter ce qui s’est passé et ce qui a été fait', phrase: 'The fan stopped working, so I called the technician.',
    a: message('pc10a', 'passe', 'Hi, it’s Lisa. Yesterday the temperature went up in the server room. We found out that one of the fans had stopped working. A technician replaced it this morning. It’s cooler now, but we’re still waiting for his report.',
      ['went up', 'a augmenté'],
      { q: 'Quel est le sujet du message ?', o: ['Une panne et sa réparation.', 'Une visite à programmer.', 'Un nouveau contrat de maintenance.'], e: 'Lisa raconte la hausse de température et le remplacement du ventilateur.' },
      { q: 'Qu’attend encore Lisa ?', o: ['Le rapport du technicien.', 'La livraison du ventilateur.', 'La venue du technicien.'], e: 'Le ventilateur a été remplacé ce matin. « Still waiting for his report » indique ce qui manque.' }),
    b: message('pc10b', 'passe', 'Hi, it’s Max. I left my bag on the bus yesterday. I called the bus company last night and they found it. I picked it up this morning. My keys were inside, but my phone was at home all along.',
      ['all along', 'depuis le début'],
      { q: 'Que raconte Max ?', o: ['Comment il a récupéré son sac perdu.', 'Comment il a réparé son téléphone.', 'Pourquoi il a dû prendre le bus.'], e: 'Max a oublié son sac dans le bus et a pu le récupérer le lendemain.' },
      { q: 'Où était son téléphone ?', o: ['Chez lui.', 'Dans son sac.', 'Dans le bus.'], e: '« At home all along » signifie qu’il était resté chez lui tout ce temps.' }),
    exprs: ['stop-working', 'find-out', 'back-on'],
    ordre: ordre('pc10-o', 'passe', 'The fan stopped working yesterday', 'Le ventilateur est tombé en panne hier.'),
    rep: repete('pc10-r', 'passe', 'The fan stopped working, so I called the technician.', 'Le ventilateur est tombé en panne, alors j’ai appelé le technicien.'),
    sans: dire('pc10-s', 'passe', { fr: 'Dis que le ventilateur est tombé en panne et que tu as appelé le technicien.', model: 'The fan stopped working, so I called the technician.', start: 'The fan…', indice: 'Relie les deux faits avec « so ».', must: [regle(/\bfan\b/, 'Indique quel appareil est concerné.'), regle(/\b(?:stopped|failed|broke|was not working|did not work|was broken)\b/, 'Décris la panne au passé.'), regle(/\b(?:called|phoned|rang|contacted) (?:a |the |our |my )?(?:technician|engineer|tech)\b/, 'Dis qui tu as appelé, par exemple « I called the technician ».')], no: [DID_PASSE] }),
    l1: libre('pc10-l1', 'passe', { question: 'What happened in the server room yesterday?', fr: 'Explique que la température a augmenté.', model: 'The temperature went up.', start: 'The temperature…', indice: 'Le passé de « go up » est « went up ».', must: [regle(/\b(?:temperatures?|temp|room|it|server room)\b/, 'Parle de la température ou de la salle.'), regle(/\b(?:went up|increased|rose|got (?:too |much |very )?(?:hot|hotter|warm|warmer)|was (?:too |very )?hot|started to rise|heated up)\b/, 'Dis « went up » ou « got hotter ».')], no: [DID_PASSE] }),
    l2: libre('pc10-l2', 'passe', { question: 'Did the technician replace the motor?', fr: 'Non, il a remplacé le ventilateur. Corrige ton collègue.', model: 'No, he replaced the fan.', start: 'No, he…', indice: '« Replace » prend la terminaison « -ed » au passé.', must: [regle(/\b(?:replaced|changed|swapped|installed|fitted|put in)\b/, 'Indique ce qu’il a fait au passé.'), regle(/\bfan\b/, 'Précise qu’il s’agit du ventilateur.')], no: [DID_PASSE, regle(/\b(?:replaced|changed) (?:the |a )?motor\b|\b(?:did not|never) (?:replace|change) (?:the )?fan\b/, 'C’est le ventilateur qui a été remplacé.')] }),
    autre: libre('pc10-x', 'passe', { question: 'Your phone stopped working yesterday. What did you do?', fr: 'Imagine une action que tu as faite hier.', model: 'I took it to a repair shop.', start: 'I…', indice: 'Tu peux utiliser « took », « bought » ou « called ».', must: [[PASSE, 'Raconte ton action au passé.']], no: [DID_PASSE, HIER_PRESENT] }),
    conv: [
      libre('pc10-c1', 'passe', { qui: 'nora', question: 'When did the fan stop working?', fr: 'Réponds que c’était hier.', model: 'Yesterday.', start: 'It was…', indice: 'Pense au jour juste avant aujourd’hui.', court: true, must: [regle(/\byesterday\b/, 'Hier se dit « yesterday ».')], no: [regle(/\bnot yesterday\b/, 'C’était bien hier.')] }),
      libre('pc10-c2', 'passe', { qui: 'nora', question: 'Have you received the report yet?', fr: 'Dis que tu attends toujours le rapport.', model: 'Not yet. I’m still waiting for it.', start: 'Not…', indice: 'Tu peux répondre en deux mots.', court: true, must: [regle(/\b(?:not yet|have not|still waiting|not received|waiting for|has not|no report|no)\b/, 'Dis « Not yet » pour « pas encore ».')] })
    ], mission: 'reunion'
  },
  {
    n: 11, notion: 'routine', titre: 'Après le travail, salle ou repos ?', defi: 'Parler de tes habitudes et décliner une sortie', phrase: 'I usually work out after work, but tonight I’m staying home.',
    a: message('pc11a', 'routine', 'Hey, it’s Ali. I usually work out after work, but I’m taking a day off from the gym today. I don’t feel like going out either. Do you want to come over and watch the match at my place?',
      ['come over', 'passer chez quelqu’un'],
      { q: 'Que propose Ali ce soir ?', o: ['De regarder un match chez lui.', 'De suivre un cours à la salle.', 'De prendre un verre après le sport.'], e: '« At my place » veut dire « chez moi ». Ali t’invite à regarder le match.' },
      { q: 'Que fait-il normalement après le travail ?', o: ['Une séance de sport.', 'Des courses.', 'Une sieste.'], e: '« Usually » annonce son habitude. Aujourd’hui, il fait une pause.' }),
    b: message('pc11b', 'routine', 'Hello, this is River Pool. We usually close at nine on weekdays. This Friday, the pool will close at six for a school event. The gym upstairs will stay open until nine as usual.',
      ['as usual', 'comme d’habitude'],
      { q: 'Pourquoi la piscine appelle-t-elle ?', o: ['Pour annoncer un changement d’horaire.', 'Pour proposer une nouvelle inscription.', 'Pour confirmer un cours de natation.'], e: 'Un événement scolaire modifie exceptionnellement l’heure de fermeture de la piscine.' },
      { q: 'Qu’est-ce qui reste ouvert vendredi à 20 h ?', o: ['La salle de sport.', 'La piscine et la salle.', 'La piscine seule.'], e: 'La piscine ferme à 18 h, la salle à 21 h.' }),
    exprs: ['work-out', 'take-day-off', 'feel-like'],
    ordre: ordre('pc11-o', 'routine', 'I don’t feel like going out', 'Je n’ai pas envie de sortir.'),
    rep: repete('pc11-r', 'routine', 'I usually work out after work, but tonight I’m staying home.', 'Je fais généralement du sport après le travail, mais ce soir je reste chez moi.'),
    sans: dire('pc11-s', 'routine', { fr: 'Dis que tu fais du sport après le travail, mais que ce soir tu restes chez toi.', model: 'I usually work out after work, but tonight I’m staying home.', start: 'After work, I…', indice: 'Utilise « but tonight » pour introduire ce qui change.', must: [regle(/\b(?:work out|train|gym|exercise|sports?|workout)\b/, 'Parle de ton activité physique.'), regle(/\bafter (?:work|my shift|i finish work)\b/, 'Précise à quel moment tu fais du sport.'), regle(/\b(?:tonight|this evening)\b/, 'Introduis le changement avec « tonight ».'), regle(/\b(?:stay(?:ing)? (?:at )?home|home|my place)\b/, 'Pour rester chez toi, dis « stay home ».')], no: [GO_TO_HOME] }),
    l1: libre('pc11-l1', 'routine', { question: 'How often do you work out?', fr: 'Donne ta fréquence, même si tu ne fais jamais de sport.', model: 'I go to the gym three times a week.', start: 'I usually…', indice: 'Une fois se dit « once », deux fois « twice ».', court: true, must: [regle(/\b(?:daily|on (?:mon|tues|wednes|thurs|fri|satur|sun)days?|often|sometimes|rarely|regularly|never|hardly ever|once|twice|every (?:other )?(?:day|week|weekend)|weekends?|(?:times?|days?) (?:a |per |each )?week|do not (?:work out|exercise|train|go to the gym)|not (?:often|much|anymore))\b/, 'Indique une fréquence avec « twice a week » ou « never ».')] }),
    l2: libre('pc11-l2', 'routine', { question: 'Why don’t you want to go out tonight?', fr: 'Donne une raison de rester chez toi.', model: 'I’m tired and I need to rest.', start: 'I’m… / I have…', indice: 'Tu peux parler de fatigue ou d’une obligation.', court: true, must: [regle(/\b(?:tired|exhausted|sick|ill|busy|rest|sleep|early|work|homework|study|studying|money|plans|training|family|do not feel (?:like|well)|not feeling|headache|cold|exam|worn out|stay (?:at )?home|stay in)\b/, 'Donne une raison, par exemple « I’m tired ».')], no: [regle(/\bi am do not\b/, 'Dis « I don’t » directement devant le verbe.')] }),
    autre: libre('pc11-x', 'routine', { question: 'What do you usually do on your day off?', fr: 'Décris une activité pendant ton jour de repos.', model: 'I usually spend time with my family.', start: 'I usually…', indice: 'Utilise le présent simple pour une habitude.', must: [[HABITUDE, 'Commence par « I » puis une activité au présent.']], no: [GO_TO_HOME] }),
    conv: [
      libre('pc11-c1', 'routine', { qui: 'leo', question: 'Do you feel like going out tonight?', fr: 'Refuse gentiment en anglais.', model: 'Sorry, I don’t feel like going out.', start: 'Sorry… / No…', indice: 'Tu peux dire « No, thanks ».', court: true, must: [regle(/\b(?:no|sorry|cannot|do not|not tonight|not really|not today|rather stay|maybe another|not up for|not feeling)\b/, 'Indique que tu ne souhaites pas sortir.')], no: [regle(/\bfeel like (?:go|to go)\b/, 'Utilise « going » après « feel like ».')] }),
      libre('pc11-c2', 'routine', { qui: 'leo', question: 'What about watching the match at your place?', fr: 'Accepte et propose une heure.', model: 'Sure, come over at eight.', start: 'Sure…', indice: 'Tu peux inviter ton ami avec « come over ».', must: [regle(/\b(?:sure|yes|yeah|great|good|fine|perfect|okay|ok|love|come|works|let us|sounds|why not)\b/, 'Indique ton accord.'), [HEURE, 'Propose une heure, par exemple « at eight ».']] })
    ], mission: 'cafe'
  },
  {
    n: 12, notion: 'habitude', titre: 'Le point du matin sur le chantier', defi: 'Présenter ton rôle et les tâches de ta collègue', phrase: 'I check the plans and she calls the supplier.',
    a: message('pc12a', 'habitude', 'Good morning, it’s Kim. I’m in charge of the site this week. I usually check in with the team at nine. Today I’m meeting the client at nine, so please start without me. I’ll join you at nine fifteen.',
      ['in charge of', 'responsable de'],
      { q: 'Pourquoi Kim laisse-t-elle ce message ?', o: ['Pour dire à son équipe de commencer sans elle.', 'Pour annuler la rencontre avec le client.', 'Pour reporter les travaux à la semaine suivante.'], e: 'Kim demande à l’équipe de commencer sans elle.' },
      { q: 'Quand Kim rejoindra-t-elle l’équipe ?', o: ['À 9 h 15.', 'À 9 h.', 'À 9 h 50.'], e: 'À neuf heures, Kim voit le client. « Nine fifteen » correspond à 9 h 15.' }),
    b: message('pc12b', 'habitude', 'Hi, it’s Ava. I normally take the bus to work. This week I’m cycling because the road near the station is closed to cars and buses. Could you show me where to leave my bike?',
      ['cycle', 'aller à vélo'],
      { q: 'Quel renseignement Ava cherche-t-elle ?', o: ['Où garer son vélo.', 'Où prendre le bus.', 'Où louer un vélo.'], e: '« Where to leave my bike » indique qu’elle cherche un stationnement.' },
      { q: 'Comment se rend-elle au travail d’habitude ?', o: ['En bus.', 'À vélo.', 'En voiture.'], e: 'Écoute « normally » pour la routine et « this week » pour l’exception.' }),
    exprs: ['in-charge', 'check-in-with', 'every-other'],
    ordre: ordre('pc12-o', 'habitude', 'She calls the supplier every morning', 'Elle appelle le fournisseur tous les matins.'),
    rep: repete('pc12-r', 'habitude', 'I check the plans and she calls the supplier.', 'Je vérifie les plans et elle appelle le fournisseur.'),
    sans: dire('pc12-s', 'habitude', { fr: 'Tu vérifies les plans et ta collègue appelle le fournisseur. Dis-le avec « I » et « she ».', model: 'I check the plans and she calls the supplier.', start: 'I check…', indice: 'Le deuxième verbe prend un s.', must: [regle(/\bi (?:check|review|look at|go over) (?:the |our )?(?:plans|drawings)\b/, 'Pour ton rôle, dis « I check the plans ».'), regle(/\bshe (?:calls|phones|contacts|rings) (?:the |our |a )?(?:supplier|vendor)\b/, 'Pour elle, dis « she calls the supplier ».')], no: [regle(/\bshe (?:call|phone|contact|ring)\b/, 'Avec « she », ajoute un s à ce verbe au présent simple.')] }),
    l1: libre('pc12-l1', 'habitude', { question: 'What does Kim do every morning?', fr: 'Dis qu’elle appelle le fournisseur tous les matins.', model: 'She calls the supplier every morning.', start: 'She…', indice: 'Commence par « she » ou « Kim ».', must: [regle(/\b(?:kim|she) (?:usually |normally |always )?(?:calls|phones|contacts|rings|talks to|speaks to)\b/, 'N’oublie pas le s dans « she calls ».'), regle(/\b(?:supplier|vendor)\b/, 'Indique qui elle appelle.')] }),
    l2: libre('pc12-l2', 'habitude', { question: 'And what are you doing right now?', fr: 'Explique que tu vérifies les plans en ce moment.', model: 'I’m checking the plans.', start: 'Right now, I’m…', indice: 'Pour une activité en cours, utilise « I’m » puis le verbe en -ing.', must: [regle(/\bi am (?:just |currently |still |busy )?(?:checking|reviewing|reading|looking at|going over|studying)\b/, 'Utilise une forme comme « I’m checking ».'), regle(/\b(?:plans?|drawings?|blueprints?)\b/, 'Précise le document que tu consultes.')] }),
    autre: libre('pc12-x', 'habitude', { question: 'What does your friend do after work?', fr: 'Imagine une habitude en commençant par « He » ou « She ».', model: 'He goes to the gym.', start: 'He… / She…', indice: 'Le verbe « go » devient « goes ».', must: [regle(/\b(?:he|she|my (?:best )?friend) (?:(?:usually|normally|often|sometimes|always) )?(?:(?:goes|does|has|plays|watches|relaxes|studies|trains|eats|runs|sleeps|listens|cooks|spends|meets|sees|calls|visits|takes|reads|gets|stays|works|drives|walks|picks|helps|swims|shops|cleans|travels|prays|exercises|rests|cycles|comes|makes|likes|practises|practices|enjoys|returns|finishes|starts)\b|is (?:at|in|with|home)\b)/, 'Essaie « He goes… » ou « She plays… ».')], no: [regle(/\b(?:he|she|my (?:best )?friend) (?:is )?(?:go|play|work|do|watch|study|have)\b/, 'Avec « he » et « she », pense à « goes », « does » ou « has ».')] }),
    conv: [
      libre('pc12-c1', 'habitude', { qui: 'priya', question: 'Who’s in charge of the site this week?', fr: 'C’est toi qui es responsable du chantier. Réponds brièvement.', model: 'I am.', start: 'I…', indice: 'Tu peux reprendre uniquement le sujet et le verbe.', court: true, must: [regle(/\b(?:i am|i run|i manage|me)\b/, 'Tu peux simplement dire « I am ».')], no: [regle(/\b(?:not|never)\b/, 'Cette semaine, c’est bien toi.')] }),
      libre('pc12-c2', 'habitude', { qui: 'priya', question: 'How often do you visit the site?', fr: 'Dis que tu y vas un jour sur deux.', model: 'Every other day.', start: 'Every…', indice: 'Tu peux également compter les jours entre deux visites.', court: true, must: [regle(/\b(?:every (?:other|second) day|every (?:2|two) days|on alternate days)\b/, 'Pour un jour sur deux, dis « every other day ».')] })
    ], mission: 'reunion'
  },
  {
    n: 13, notion: 'duree', titre: 'Une livraison qui se fait attendre', defi: 'Distinguer le début de l’attente et sa durée', phrase: 'I’ve been waiting for the driver for twenty minutes.',
    a: message('pc13a', 'duree', 'Hi, it’s Omar. I’ve been waiting at the gate since ten. It’s ten twenty now. The driver just called. He’s on the way and should be here in fifteen minutes. Can you let the team know?',
      ['on the way', 'en route'],
      { q: 'Qu’attend Omar de toi ?', o: ['Que tu préviennes l’équipe.', 'Que tu rappelles le chauffeur.', 'Que tu ouvres le portail.'], e: '« Let the team know » veut dire « prévenir l’équipe ».' },
      { q: 'Combien de temps Omar a-t-il déjà attendu ?', o: ['Vingt minutes.', 'Quinze minutes.', 'Dix minutes.'], e: 'De 10 h à 10 h 20, vingt minutes se sont écoulées. Les quinze minutes sont encore à venir.' }),
    b: message('pc13b', 'duree', 'Hello, this is the repair shop. We’ve had your laptop since Monday. The new screen arrived yesterday and we’ve just fitted it. You can pick it up after four today. Please bring your receipt.',
      ['receipt', 'reçu, ticket de caisse'],
      { q: 'Pourquoi le magasin appelle-t-il ?', o: ['Pour annoncer la fin de la réparation.', 'Pour demander un acompte.', 'Pour proposer un remplacement.'], e: 'L’écran est posé. Le magasin indique quand récupérer l’ordinateur.' },
      { q: 'Depuis quand le magasin a-t-il l’ordinateur ?', o: ['Depuis lundi.', 'Depuis hier.', 'Depuis ce matin.'], e: 'Le magasin a l’ordinateur depuis lundi. C’est l’écran qui est arrivé hier.' }),
    exprs: ['wait-for', 'on-the-way', 'so-far'],
    ordre: ordre('pc13-o', 'duree', 'I have been here since ten', 'Je suis ici depuis dix heures du matin.'),
    rep: repete('pc13-r', 'duree', 'I’ve been waiting for the driver for twenty minutes.', 'J’attends le chauffeur depuis vingt minutes.'),
    sans: dire('pc13-s', 'duree', { fr: 'Dis que tu attends le chauffeur depuis vingt minutes.', model: 'I’ve been waiting for the driver for twenty minutes.', start: 'I’ve been…', indice: 'Le premier « for » introduit la personne et le second la durée.', must: [regle(/\bi have been waiting\b/, 'L’attente continue. Dis « I’ve been waiting ».'), regle(/\bfor (?:the |our |my |a )?driver\b/, 'Dis qui tu attends avec « for the driver ».'), dureeAttente], no: [depuisMinutes] }),
    l1: libre('pc13-l1', 'duree', { question: 'How long have you been waiting?', fr: 'Tu attends de 10 h à 10 h 20. Donne la durée.', model: 'For twenty minutes.', start: 'For…', indice: 'Donne le temps écoulé, pas l’heure de début.', court: true, must: [regle(/\b(?:20|twenty) (?:minutes?|mins?)\b/, 'Donne la durée en minutes.')], no: [depuisMinutes, regle(/\b(?:ago|in (?:20|twenty)|i (?:wait|am waiting) for)\b/, 'Si tu attends toujours, dis « I’ve been waiting for twenty minutes ».')] }),
    l2: libre('pc13-l2', 'duree', { question: 'What time did you get to the gate? Are you still there?', fr: 'Réponds en une phrase avec « since ». Tu es au portail depuis 10 h.', model: 'I’ve been here since ten.', start: 'I’ve been… / Since…', indice: 'L’heure de départ vient après « since ».', court: true, must: [regle(/\bsince (?:ten|10)\b/, 'Le point de départ est dix heures du matin.')], no: [depuisMinutes, PRESENT_SINCE, regle(/\bsince (?:ten|10) (?:thirty|twenty|[1-9]|[1-5]\d|0[1-9])\b/, 'Tu as commencé à attendre à 10 h pile.')] }),
    autre: libre('pc13-x', 'duree', { question: 'How long have you been at the gym?', fr: 'Tu es à la salle depuis une heure. Donne la durée.', model: 'I’ve been here for an hour.', start: 'For…', indice: 'On dit « an hour », le h ne s’entend pas.', court: true, must: [regle(/\b(?:(?:an|one|1) hour|(?:sixty|60) minutes)\b/, 'Réponds « for an hour » ou « for sixty minutes ».')], no: [depuisMinutes, PRESENT_SINCE] }),
    conv: [
      libre('pc13-c1', 'duree', { qui: 'marcus', question: 'Is the driver here yet?', fr: 'Il est en route. Dis qu’il n’est pas encore arrivé.', model: 'Not yet. He’s on his way.', start: 'Not…', indice: 'Deux mots peuvent suffire.', court: true, must: [regle(/\b(?:not yet|not here|has not|on (?:his|the) way|no|still waiting)\b/, 'Tu peux répondre « Not yet ».')] }),
      libre('pc13-c2', 'duree', { qui: 'marcus', question: 'When will he get here?', fr: 'Annonce son arrivée dans quinze minutes.', model: 'In fifteen minutes.', start: 'In…', indice: '« In » indique ici le temps qu’il reste à attendre.', court: true, must: [regle(/\bin (?:about |around )?(?:(?:15|fifteen) (?:minutes|mins)|a quarter of an hour)\b/, 'Pour « dans quinze minutes », dis « in fifteen minutes ».')], no: [regle(/\bago\b/, 'Il n’est pas encore arrivé.')] })
    ], mission: 'chantier'
  },
  {
    n: 14, notion: 'avenir', titre: 'Ton premier entretien en anglais', defi: 'Te présenter et expliquer pourquoi tu apprends l’anglais', phrase: 'I’d like to work abroad and gain experience on site.',
    a: message('pc14a', 'avenir', 'Hello, this is Anna from City Air. Thanks for applying for the apprenticeship. We’d like to interview you online on Thursday morning. Please confirm by Tuesday and prepare a short introduction in English. You don’t need any slides.',
      ['apprenticeship', 'formation en apprentissage'],
      { q: 'Que propose Anna ?', o: ['Un entretien en ligne.', 'Une visite sur site.', 'Un contrat à signer.'], e: '« We’d like to interview you » annonce un entretien. Le poste n’est pas encore attribué.' },
      { q: 'Quelle est la date limite pour répondre ?', o: ['Mardi.', 'Jeudi matin.', 'Vendredi soir.'], e: '« By Tuesday » signifie « au plus tard mardi ». Jeudi est le jour de l’entretien.' }),
    b: message('pc14b', 'avenir', 'Hi, it’s Eva. I’m thinking of moving to Dublin next year. I’d like to improve my English before I go. There’s a free conversation group near the station on Wednesdays. Would you like to come with me this week?',
      ['thinking of', 'envisager de'],
      { q: 'Pourquoi Eva t’appelle-t-elle ?', o: ['Pour t’inviter à un échange en anglais.', 'Pour te demander de réserver un train.', 'Pour te proposer une colocation à Dublin.'], e: 'Eva aimerait que tu l’accompagnes au groupe de conversation.' },
      { q: 'Quand le groupe se réunit-il ?', o: ['Le mercredi.', 'Le jeudi soir.', 'Le week-end.'], e: '« On Wednesdays » indique un rendez-vous chaque mercredi.' }),
    exprs: ['apply-for', 'gain-experience', 'feel-confident'],
    ordre: ordre('pc14-o', 'avenir', 'I want to gain experience on site', 'Je veux acquérir de l’expérience sur le terrain.'),
    rep: repete('pc14-r', 'avenir', 'I’d like to work abroad and gain experience on site.', 'J’aimerais travailler à l’étranger et acquérir de l’expérience sur le terrain.'),
    sans: dire('pc14-s', 'avenir', { fr: 'Dis que tu aimerais travailler à l’étranger et acquérir de l’expérience sur le terrain.', model: 'I’d like to work abroad and gain experience on site.', start: 'I’d like to…', indice: 'Relie les deux objectifs avec « and ».', must: [[PROJET, 'Introduis ton projet avec « I’d like to ».'], regle(/\bwork (?:abroad|overseas|in another country)\b/, 'Indique où tu veux travailler.'), regle(/\bexperience\b/, 'Mentionne l’expérience recherchée.'), regle(/\b(?:on ?site|in the field|on (?:a |the )?(?:construction )?sites?)\b/, 'Précise « on site » pour le terrain.')], no: SANS_TO }),
    l1: libre('pc14-l1', 'avenir', { question: 'Tell me about yourself. What would you like to do after your degree?', fr: 'Présente ton métier ou tes études et donne un projet après ton diplôme.', model: 'I work in ventilation. I’d like to manage projects abroad.', start: 'I work… / I’m…', indice: 'Parle d’abord du présent puis de la suite.', must: [regle(/\bi (?:work (?:in|for|as|on|at)|am (?:an?|studying|working|in|currently)|study|specialise|specialize|do an apprenticeship)\b|\bmy (?:job|degree|field)\b/, 'Dis ce que tu fais actuellement.'), [PROJET + '\\s+\\w+', 'Ajoute ton projet après les études.']], no: [...SANS_TO, regle(/\bi am (?:work|study|student|apprentice)\b/, 'Dis « I work » pour ton métier ou « I’m a student » pour tes études.')] }),
    l2: libre('pc14-l2', 'avenir', { question: 'Why do you want to improve your English?', fr: 'Donne une raison concrète en commençant par « To… » ou « Because… ».', model: 'To speak with clients from other countries.', start: 'To… / Because…', indice: 'Tu peux évoquer ton métier, un voyage ou ton diplôme.', must: [but, regle(/\b(?:clients?|customers?|people|colleagues?|suppliers?|team|friends?|world|family|career|job|work|future|travel|abroad|english|degree|master|studies|study|school|exam|test|toeic|score|850|projects?|meetings?|business|university|films?|movies|shows?|series|confident|confidence|fluent\w*|opportunities|countries|interview|books?|company|promotion|life)\b/, 'Précise ton objectif personnel ou professionnel.')] }),
    autre: libre('pc14-x', 'avenir', { question: 'Imagine your next job. What would you like to do?', fr: 'Cite une activité que tu aimerais faire dans ton prochain poste.', model: 'I’d like to visit construction sites.', start: 'I’d like to…', indice: 'Choisis une action précise, par exemple « visit » ou « manage ».', must: [[PROJET, 'Introduis ton souhait avec « I’d like to ».'], regle(/\b(?:visit|manage|lead|design|install|meet|help|speak|work|build|learn|travel|repair|run|supervise|coordinate|prepare|sell|negotiate|train|develop|become|be|make|earn|gain|do|go|teach|create|improve|use|check|talk|handle|plan|study|write|start)\b/, 'Ajoute une action après « to ».')], no: SANS_TO }),
    conv: [], mission: 'reunion', bilan: true
  }
];

export const PARCOURS_ITEMS = DAYS.flatMap(d => [...d.a, ...d.b, d.ordre, d.rep, d.sans, d.l1, d.l2, d.autre, ...d.conv]);

/* Texte comparé : minuscules, sans ponctuation ni contraction */
export function plat(text) {
  return expand(text).replace(/\b(\w+)'ll\b/g, '$1 will').replace(/\b(\w+)'ve\b/g, '$1 have').replace(/\b(\w+)'re\b/g, '$1 are').replace(/\b(\w+)'d\b/g, '$1 would')
    .replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
}
/* Une réponse libre : juste ou non, avec un seul conseil à la fois */
export function evalLibre(it, text) {
  const t = plat(text), words = t ? t.split(' ').length : 0;
  if (!words) return { ok: false, tip: 'Dis au moins un mot en anglais.', court: true };
  for (const [re, tip] of it.no || []) if (new RegExp(re).test(t)) return { ok: false, tip, court: false };
  for (const [re, tip] of it.must) if (!new RegExp(re).test(t)) return { ok: false, tip, court: false };
  const court = words < 4;
  if (words < 3 && !it.court) return { ok: false, tip: 'L’idée est là. Fais une phrase complète, comme « ' + it.start.split(' / ')[0] + ' ».', court };
  return { ok: true, tip: '', court };
}
