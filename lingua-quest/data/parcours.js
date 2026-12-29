/* Le parcours de Mamoudou : sept journées en deux blocs (transports, puis chez soi).
   Contenu seulement. Le tirage, la reprise et l’écran sont dans js/parcours.js. */
import { expand } from '../js/logic.js';

export const NOTIONS = {
  habitude: { label: 'Parler de ses horaires', aide: 'Habitude : « I work ». En ce moment : « I’m working ».', simple: ['I start at eight.', 'Je commence à huit heures.'] },
  routine: { label: 'Dire ce qu’on fait et ce qu’on ne fait pas', aide: '« I go home » s’emploie sans « to ». Pour le contraire : « I don’t go out ».', simple: ['I go home. I don’t go out.', 'Je rentre. Je ne sors pas.'] },
  passe: { label: 'Raconter ce qui est terminé', aide: 'Au passé : « I was », « I went ». Après « didn’t », le verbe reste à la base.', simple: ['I went to work. I didn’t finish late.', 'Je suis allé au travail. Je n’ai pas fini tard.'] },
  rdv: { label: 'Déplacer un rendez-vous', aide: 'Refuse avec « I can’t », puis propose avec « Could we…? » ou « How about…? ».', simple: ['I can’t in the morning. How about two?', 'Je ne peux pas le matin. À deux heures ?'] },
  quiquoi: { label: 'Dire qui fait quoi, et quand', aide: '« Send » : envoyer. « Pick up » : passer prendre. « Bring » : apporter.', simple: ['I’ll send the address today.', 'J’envoie l’adresse aujourd’hui.'] },
  duree: { label: 'Dire depuis quand', aide: '« Since » avec un point de départ, « for » avec une durée.', simple: ['Since September. For three months.', 'Depuis septembre. Depuis trois mois.'] },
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
  X('abroad', 'abroad', 'à l’étranger', 'She works abroad.', 'Elle travaille à l’étranger.')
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

export const DAYS = [
  {
    n: 1, notion: 'habitude', titre: 'Un collègue présente ses horaires', defi: 'Décrire ton poste et ton heure d’arrivée', phrase: 'I usually get to work at eight.',
    a: message('pc1a', 'habitude', 'Hi, it’s Alex. I usually get to the office at eight, but tomorrow I’m going straight to the site. Could you meet me there at eight thirty? I’ll bring the plans.',
      ['straight to', 'directement à, sans passer ailleurs'],
      { q: 'Pourquoi Alex appelle ?', o: ['Pour fixer un rendez-vous demain.', 'Pour annuler une visite.', 'Pour te demander les plans.'], e: '« Could you meet me there? » propose un rendez-vous. Les plans, c’est Alex qui les apporte.' },
      { q: 'Où et quand dois-tu retrouver Alex demain ?', o: ['Sur le chantier à 8 h 30.', 'Au bureau à 8 h.', 'Au bureau à 8 h 30.', 'Sur le chantier à 8 h.'], e: '« Usually » décrit l’habitude, « tomorrow » introduit le changement. « There » renvoie au chantier. Le rendez-vous est à 8 h 30.' }),
    b: message('pc1b', 'habitude', 'Hi, it’s Nina. I usually train on Mondays, but this week I’m playing on Wednesday. The match starts at seven in the evening, so let’s meet at the station at six thirty.',
      ['train', 's’entraîner (ici, un verbe)'],
      { q: 'De quoi parle le message ?', o: ['D’un match et d’un rendez-vous.', 'D’un train en retard.', 'D’un entraînement annulé.'], e: '« The match starts at seven » et « let’s meet at the station » : on se retrouve avant le match.' },
      { q: 'À quelle heure faut-il être à la gare ?', o: ['À 18 h 30.', 'À 19 h.', 'À 18 h.', 'À 19 h 30.'], e: 'Le match commence à 19 h. Le rendez-vous à la gare est avant, à « six thirty ».' }),
    exprs: ['get-to-work', 'straight-to', 'bring'],
    ordre: ordre('pc1-o', 'habitude', 'I usually get to work at eight', 'J’arrive en général au travail à huit heures.'),
    rep: repete('pc1-r', 'habitude', 'I usually get to work at eight.', 'J’arrive en général au travail à huit heures.'),
    sans: dire('pc1-s', 'habitude', { fr: 'Dis que tu arrives en général au travail à huit heures.', model: 'I usually get to work at eight.', start: 'I usually…', indice: '« Arriver au travail » se dit « get to work ».', must: [['\\b(?:usually|normally|generally|always|often|every day)\\b', 'Ajoute un mot d’habitude, comme « usually ».'], ['\\b(?:get|arrive|start|begin|come|am at)\\b', 'Dis que tu arrives : « I get to work ».'], ['\\b(?:8|eight)\\b', 'Donne l’heure : « at eight ».']] }),
    l1: libre('pc1-l1', 'habitude', { question: 'What time do you usually get to work?', fr: 'Donne ton heure d’arrivée.', model: 'I usually get to work at eight thirty.', start: 'I usually get to work at…', indice: 'Une heure précise se dit avec « at ».', court: true, must: [[HEURE, 'Donne une heure : « at eight ».']], no: [['\\bi am (?:arrive|get|start|work)\\b', 'Enlève « am » : « I get to work at… ».']] }),
    l2: libre('pc1-l2', 'habitude', { question: 'What’s your job, and what are you working on this week?', fr: 'Présente ton poste, puis ce que tu fais cette semaine.', model: 'I work in ventilation. This week, I’m working on a new site.', start: 'I work… This week, I’m…', indice: 'Ton métier : « I work… ». Cette semaine : « I’m working… ».', must: [['\\bi (?:work|manage|install|design|prepare|help|am (?:an?|the|in)|do|study)\\b', 'Présente ton poste : « I work in… » ou « I’m a… ».'], ['\\b(?:i am|we are|am|are) (?:currently |also )?\\w+ing\\b', 'Pour cette semaine, utilise « I’m …ing » : « I’m working on… ».']], no: [['\\bi am work\\b', '« I work » ou « I’m working », mais pas « I am work ».']] }),
    autre: libre('pc1-x', 'habitude', { question: 'And what time do you usually finish?', fr: 'Même structure, autre moment : donne ton heure de fin.', model: 'I usually finish at five.', start: 'I usually finish at…', indice: 'Garde la même phrase et change le verbe : « finish ».', court: true, must: [[HEURE, 'Donne une heure : « at five ».']], no: [['\\bi am finish\\b', 'Enlève « am » : « I finish at… ».']] }),
    conv: [
      libre('pc1-c1', 'habitude', { qui: 'nora', question: 'Tomorrow, the client wants to see you at eight thirty. Where will you meet Alex?', fr: 'Souviens-toi du message d’Alex.', model: 'I’ll meet Alex at the construction site.', start: 'At the…', indice: 'Alex va directement sur le chantier : « the site ».', court: true, must: [['\\b(?:on ?site|site|building site|construction site)\\b', 'Alex t’attend sur le chantier : « at the site ».']], no: [['\\bnot (?:at|on|to) (?:the )?(?:construction |building )?site\\b', 'Alex va justement sur le chantier : « at the site ».']] }),
      libre('pc1-c2', 'habitude', { qui: 'nora', question: 'Good. And what is Alex going to bring?', fr: 'Dis ce qu’Alex apporte.', model: 'Alex is going to bring the plans.', start: 'Alex is going to…', indice: 'Le mot ressemble au français : « the plans ».', court: true, must: [['\\bplans?\\b', 'Alex apporte les plans : « the plans ».']] })
    ],
    mission: 'cafe'
  },
  {
    n: 2, notion: 'routine', titre: 'Un ami propose une sortie après le travail', defi: 'Dire ce que tu fais d’habitude et ce que tu ne fais pas', phrase: 'After work, I usually go home. I don’t go out.',
    a: message('pc2a', 'routine', 'Hey, it’s Sam. Are you free after work on Thursday? A few of us are going bowling at seven. We don’t usually stay late, so you’ll be home by ten. Text me if you want to come.',
      ['text me', 'envoie-moi un message'],
      { q: 'Quel est le but du message ?', o: ['Te proposer une sortie.', 'Annuler une soirée.', 'Changer d’heure de travail.'], e: '« Are you free after work? » et « if you want to come » : c’est une invitation.' },
      { q: 'Que faut-il faire pour venir ?', o: ['Envoyer un message à Sam.', 'Réserver une piste.', 'Rejoindre Sam à dix heures.'], e: '« Text me » : envoie-moi un message. Dix heures, c’est l’heure du retour.' }),
    b: message('pc2b', 'routine', 'Hi, it’s Laura from the office. We don’t usually work on Saturdays, but the team is coming in this weekend to finish the report. You don’t have to come. Just send me your figures by Friday.',
      ['figures', 'les chiffres'],
      { q: 'De quoi parle Laura ?', o: ['D’un travail exceptionnel ce week-end.', 'D’une réunion chaque samedi.', 'D’un rapport déjà terminé.'], e: '« We don’t usually work on Saturdays, but… » annonce une exception.' },
      { q: 'Que te demande Laura ?', o: ['D’envoyer tes chiffres au plus tard vendredi.', 'De venir travailler samedi.', 'De finir le rapport sans aide.'], e: '« You don’t have to come » : tu n’es pas obligé de venir. « By Friday » fixe la date limite.' }),
    exprs: ['go-home', 'go-out', 'be-free'],
    ordre: ordre('pc2-o', 'routine', 'I don’t go out during the week', 'Je ne sors pas en semaine.'),
    rep: repete('pc2-r', 'routine', 'After work, I usually go home. I don’t go out.', 'Après le travail, je rentre en général chez moi. Je ne sors pas.'),
    sans: dire('pc2-s', 'routine', { fr: 'Dis que tu rentres après le travail et que tu ne sors pas.', model: 'After work, I usually go home. I don’t go out.', start: 'After work, I…', indice: 'Deux verbes : « go home » et « go out ».', must: [['\\b(?:go|get|come|return|head) (?:back |straight )?home\\b', 'Rentrer : « I go home ».'], ['\\b(?:do not|never) (?:usually |really )?go out\\b', 'Ne pas sortir : « I don’t go out ».']], no: [GO_TO_HOME] }),
    l1: libre('pc2-l1', 'routine', { question: 'What do you usually do after work?', fr: 'Raconte une habitude.', model: 'I usually go home and watch a series.', start: 'After work, I usually…', indice: 'Présent simple : « I go », « I watch », « I cook ».', must: [[HABITUDE, 'Dis une habitude au présent simple : « I go… », « I watch… ».']], no: [GO_TO_HOME, ['\\bi am (?:go|watch|play|cook|eat)\\b', 'Enlève « am » : « I go », « I watch ».']] }),
    l2: libre('pc2-l2', 'routine', { question: 'What don’t you do during the week?', fr: 'Dis une chose que tu ne fais pas.', model: 'I don’t go out during the week.', start: 'I don’t…', indice: 'La négation : « I don’t » suivi du verbe.', must: [[`\\bi (?:do not|never) (?:usually |really |often )?(?:${VERBES}|smoke|drink)\\b`, 'Utilise « I don’t » suivi du verbe : « I don’t play ».']], no: [['\\bi am not (?:go|play|work|watch|cook)\\b', 'Pour une habitude : « I don’t go », pas « I’m not go ».']] }),
    autre: libre('pc2-x', 'routine', { question: 'What do you usually do on Sunday morning?', fr: 'Même structure, autre moment de la semaine.', model: 'On Sunday morning, I usually sleep late and play football.', start: 'On Sunday morning, I…', indice: 'Présent simple : « I sleep », « I play ».', must: [[HABITUDE, 'Dis une habitude au présent simple : « I play… ».']], no: [GO_TO_HOME, ['\\bi am (?:go|watch|play|cook|eat|sleep)\\b', 'Enlève « am » : « I play », « I sleep ».']] }),
    conv: [
      libre('pc2-c1', 'routine', { qui: 'leo', question: 'Are you free on Thursday evening?', fr: 'Réponds comme tu veux : oui ou non.', model: 'Yes, I’m free after six.', start: 'Yes, I’m… / Sorry, I’m…', indice: '« I’m free » ou « I’m busy ».', court: true, must: [['\\b(?:yes|no|sure|sorry|busy|free|maybe|can|cannot|course|yeah|love|working)\\b', 'Dis si tu es disponible : « I’m free » ou « I’m busy ».']] }),
      libre('pc2-c2', 'routine', { qui: 'leo', question: 'We could go bowling at seven. What do you think?', fr: 'Accepte, refuse ou propose autre chose.', model: 'Sounds good, but I don’t want to go home late.', start: 'Sounds good… / I’d rather…', indice: 'Accepter : « Sounds good ». Refuser : « Sorry, I can’t ».', court: true, must: [['\\b(?:yes|yeah|sure|great|good|love|like|sounds|cannot|sorry|no|not|would|rather|prefer|ok|okay|perfect|let us|fine|nice|cool|idea)\\b', 'Réagis à la proposition : « Sounds good » ou « Sorry, I can’t ».']] })
    ],
    mission: 'cafe'
  },
  {
    n: 3, notion: 'passe', titre: 'Un technicien résume sa visite', defi: 'Raconter hier en trois phrases', phrase: 'I was at work. I went to a site. I didn’t finish late.',
    a: message('pc3a', 'passe', 'Hello, this is Ben. I went to the school this morning. I changed two filters and checked the fan. I didn’t replace the motor because it was fine. I’ll send the report tonight.',
      ['it was fine', 'il était en bon état'],
      { q: 'Quel est le but du message ?', o: ['Faire le point après une visite.', 'Demander des filtres.', 'Reporter une visite.'], e: '« I went », « I changed », « I checked » : Ben raconte ce qui est fait.' },
      { q: 'Qu’est-ce que Ben n’a pas remplacé ?', o: ['Le moteur.', 'Les filtres.', 'Le ventilateur et les filtres.'], e: '« I didn’t replace the motor because it was fine » : le moteur était en bon état.' }),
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
      libre('pc3-c2', 'passe', { qui: 'nora', question: 'Did you finish everything?', fr: 'Dis ce qui est fini ou non.', model: 'Yes, I did. But I didn’t send the report.', start: 'Yes, I did. / No, I didn’t…', indice: 'Réponse brève : « Yes, I did » ou « No, I didn’t ».', court: true, must: [['\\b(?:yes|no|did|finished|not|almost|everything|yeah)\\b', 'Réponds : « Yes, I did » ou « No, I didn’t ».']], no: [DID_PASSE] })
    ],
    mission: 'reunion'
  },
  {
    n: 4, notion: 'rdv', titre: 'Un client change son rendez-vous', defi: 'Refuser le matin et proposer l’après-midi', phrase: 'I can’t make it in the morning. Could we meet at two instead?',
    a: message('pc4a', 'rdv', 'Good morning, this is Mrs. Reed. I have an appointment tomorrow at ten, but I can’t make it in the morning. Could you come at three in the afternoon instead of ten? If not, please call me back.',
      ['instead of', 'au lieu de'],
      { q: 'Que veut Mrs. Reed ?', o: ['Déplacer un rendez-vous.', 'Annuler définitivement une visite.', 'Confirmer l’heure prévue.'], e: '« Could you come at three? » propose une autre heure le même jour.' },
      { q: 'Quelle nouvelle heure est proposée ?', o: ['15 h.', '10 h.', '13 h.', '17 h.'], e: '« At three in the afternoon instead of ten » : trois heures remplace dix heures. L’ancien horaire vient après « instead of ».' }),
    b: message('pc4b', 'rdv', 'Hi, this is the sports club. The class on Tuesday is in room two instead of room five, because of the repairs. It still starts at six. Please bring your card.',
      ['still', 'toujours (rien n’a changé)'],
      { q: 'Quel est le but du message ?', o: ['Signaler un changement de salle.', 'Annuler le cours de mardi.', 'Demander une carte perdue.'], e: '« In room two instead of room five » : la salle change.' },
      { q: 'Qu’est-ce qui ne change pas ?', o: ['L’heure du cours.', 'La salle.', 'La salle et l’heure.'], e: '« It still starts at six » : « still » indique que l’heure reste la même.' }),
    exprs: ['instead-of', 'make-it', 'call-back'],
    ordre: ordre('pc4-o', 'rdv', 'Could we meet at two instead of ten', 'Pourrait-on se voir à quatorze heures au lieu de dix heures ?'),
    rep: repete('pc4-r', 'rdv', 'I can’t make it in the morning. Could we meet at two instead?', 'Je ne peux pas venir le matin. On pourrait se voir à quatorze heures à la place ?'),
    sans: dire('pc4-s', 'rdv', { fr: 'Refuse le matin et propose quatorze heures.', model: 'I can’t make it in the morning. Could we meet at two instead?', start: 'I can’t…', indice: 'Deux temps : « I can’t make it », puis « Could we…? ».', must: [[REFUS, 'Refuse d’abord : « I can’t make it in the morning ».'], ['\\b(?:2|two|14)\\b', 'Propose l’heure : « at two ».']] }),
    l1: libre('pc4-l1', 'rdv', { question: 'Can we meet tomorrow at nine in the morning?', fr: 'Refuse le matin et propose une heure l’après-midi.', model: 'Sorry, I can’t in the morning. How about three in the afternoon?', start: 'Sorry, I can’t… How about…?', indice: 'Proposer : « How about three? » ou « Could we meet at three? ».', must: [[REFUS, 'Refuse d’abord : « I can’t in the morning ».'], ['\\b(?:afternoon|after lunch|[1-6]|1[3-8]|one|two|three|four|five|six)\\b', 'Propose une heure l’après-midi : « at three ».']] }),
    l2: libre('pc4-l2', 'rdv', { question: 'The client wants to come on Monday, but you’re only free on Wednesday. What do you say?', fr: 'Propose mercredi au lieu de lundi.', model: 'I’m not free on Monday. Could you come on Wednesday instead?', start: 'I’m not free on Monday…', indice: '« Instead » se place à la fin : « Could you come on Wednesday instead? ».', must: [['\\bwednesday\\b', 'Propose le bon jour : « Wednesday ».'], ['\\b(?:instead|not|cannot|sorry|only|could|can|how about|what about|free|available|prefer|better|busy|would)\\b', 'Fais une proposition : « Could you come on Wednesday? ».']], no: [['\\bmonday (?:is|works|would be) (?:ok|okay|fine|good|perfect|great)\\b', 'Lundi n’est pas possible : propose « Wednesday ».'], ['\\bnot (?:free |available )?on wednesday\\b', 'C’est mercredi que tu es libre : « on Wednesday ».']] }),
    autre: libre('pc4-x', 'rdv', { question: 'Do you want to have dinner on Friday evening?', fr: 'Même structure avec un ami : refuse vendredi et propose un autre jour.', model: 'Sorry, I can’t on Friday. How about Saturday?', start: 'Sorry, I can’t… How about…?', indice: 'Refuse, puis propose : « How about Saturday? ».', must: [[REFUS, 'Refuse d’abord : « Sorry, I can’t on Friday ».'], ['\\b(?:monday|tuesday|wednesday|thursday|saturday|sunday|tomorrow|next week|another day)\\b', 'Propose un autre jour : « How about Saturday? ».']] }),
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
      { q: 'Pourquoi Maya appelle ?', o: ['Il lui manque une information.', 'Les filtres sont en rupture.', 'La livraison est annulée.'], e: '« I still need the site address » : il manque encore l’adresse du chantier.' },
      { q: 'Que dois-tu envoyer, et pour quand ?', o: ['L’adresse du chantier, au plus tard à midi.', 'Les filtres, au plus tard à midi.', 'L’adresse du chantier, à 14 h.', 'Les cartons, demain.'], e: '« It » renvoie à l’adresse et « by noon » fixe la limite. À 14 h, c’est le chauffeur qui récupère les cartons.' }),
    b: message('pc5b', 'quiquoi', 'Hi, it’s Tom. I can pick up the pizzas on my way, but I can’t bring drinks. Could you buy some water and juice? Everyone is arriving at eight.',
      ['on my way', 'sur mon chemin'],
      { q: 'De quoi parle Tom ?', o: ['De l’organisation d’un repas.', 'D’une commande au restaurant du bureau.', 'D’un retard de livraison.'], e: 'Tom prend les pizzas et les invités arrivent à huit heures.' },
      { q: 'De quoi dois-tu t’occuper ?', o: ['De l’eau et du jus.', 'Des pizzas.', 'Des pizzas et des boissons.'], e: '« I can’t bring drinks. Could you buy some water and juice? » : les boissons sont pour toi.' }),
    exprs: ['pick-up', 'by-noon', 'on-my-way'],
    ordre: ordre('pc5-o', 'quiquoi', 'I will send you the address by noon', 'Je t’enverrai l’adresse au plus tard à midi.'),
    rep: repete('pc5-r', 'quiquoi', 'I’ll send the address today. The driver will pick up the boxes at two.', 'J’enverrai l’adresse aujourd’hui. Le chauffeur récupérera les cartons à quatorze heures.'),
    sans: dire('pc5-s', 'quiquoi', { fr: 'Dis que tu envoies l’adresse aujourd’hui et que le chauffeur récupère les cartons à quatorze heures.', model: 'I’ll send the address today. The driver will pick up the boxes at two.', start: 'I’ll send…', indice: '« Envoyer » : send. « Récupérer » : pick up.', must: [['\\bsend(?:ing)?\\b', 'Envoyer : « I’ll send ».'], ['\\baddress\\b', 'L’adresse : « the address » (deux d).'], ['\\b(?:pick(?:s|ing)? (?:\\w+ ){0,3}up|collect\\w*|get|take)\\b', 'Récupérer : « pick up the boxes ».']] }),
    l1: libre('pc5-l1', 'quiquoi', { question: 'Who needs to send what, and when?', fr: 'Explique la demande de Maya à un collègue.', model: 'I need to send the site address to Maya by noon.', start: 'I need to send…', indice: 'Qui, quoi, quand : « I need to send … by … ».', must: [['\\b(?:send|give|email|text|share)\\w*\\b', 'Dis l’action : « I need to send ».'], ['\\baddress\\b', 'Dis quoi : « the address ».'], ['\\b(?:noon|midday|12|twelve|today|this morning)\\b', 'Dis quand : « by noon ».']] }),
    l2: libre('pc5-l2', 'quiquoi', { question: 'What will the driver do?', fr: 'Explique les deux étapes du chauffeur.', model: 'The driver will pick up the boxes and bring them tomorrow.', start: 'The driver will…', indice: 'D’abord « pick up », ensuite « bring ».', must: [['\\b(?:pick(?:s|ing)? (?:\\w+ ){0,3}up|collect\\w*|get|take)\\b', 'D’abord, récupérer : « pick up the boxes ».'], ['\\b(?:bring|brings|deliver|delivers|drop|come)\\b', 'Ensuite, apporter : « bring them ».']] }),
    autre: libre('pc5-x', 'quiquoi', { question: 'You’re having dinner with friends. Who is bringing what?', fr: 'Même idée entre amis : dis ce que tu apportes et ce qu’un ami apporte.', model: 'I’ll bring the drinks and my friend will bring a cake.', start: 'I’ll bring…', indice: '« I’ll bring … and my friend will bring … ».', must: [['\\bi (?:will |am |can )?(?:bring|bringing|buy|buying|make|making|pick)\\b', 'Dis ce que tu apportes : « I’ll bring… ».'], ['\\b(?:he|she|they|friends?|brother|sister|you|we|\\w+ (?:is|will) (?:bring|bringing|buy|buying|make|making))\\b', 'Ajoute l’autre personne : « my friend will bring… ».']] }),
    conv: [
      libre('pc5-c1', 'quiquoi', { qui: 'priya', question: 'I still don’t have the address. When can you send it?', fr: 'Donne un moment précis.', model: 'I can send it in ten minutes.', start: 'I can send it…', indice: '« today », « by noon », « in ten minutes ».', court: true, must: [[`${HEURE}|\\b(?:today|tomorrow|now|morning|afternoon|tonight|minutes?|right away|soon|immediately|hour)\\b`, 'Dis quand : « today » ou « in ten minutes ».']] }),
      libre('pc5-c2', 'quiquoi', { qui: 'priya', question: 'Thanks. Can you pick up the boxes, or should we bring them to you?', fr: 'Choisis une solution.', model: 'Could you bring them to the site, please?', start: 'Could you… / We can…', indice: '« Pick up » si tu vas les chercher, « bring » si on te les apporte.', court: true, must: [['\\b(?:pick|collect|bring|deliver|come|get|send)\\b', 'Choisis : « We can pick them up » ou « Please bring them ».']] })
    ],
    mission: 'fournisseur'
  },
  {
    n: 6, notion: 'duree', titre: 'Un nouvel apprenti parle de son expérience', defi: 'Dire depuis quand tu travailles dans l’entreprise', phrase: 'I’ve worked here since September.',
    a: message('pc6a', 'duree', 'Hi, I’m Leah, the new apprentice. I’ve been here since September. I’ve worked in the office for three months, but I haven’t visited a site yet. Could I come with you next week?',
      ['not … yet', 'pas encore'],
      { q: 'Pourquoi Leah te parle ?', o: ['Pour demander à venir sur un chantier.', 'Pour annoncer son départ.', 'Pour changer de bureau.'], e: '« Could I come with you next week? » est une demande.' },
      { q: 'Depuis quand Leah est dans l’entreprise ?', o: ['Depuis septembre.', 'Depuis trois semaines.', 'Depuis la semaine dernière.'], e: '« Since September » donne le point de départ. « For three months » donne la durée.' }),
    b: message('pc6b', 'duree', 'Hi, it’s Marco from the running group. I’ve run with this club for five years, but we’ve only trained here since May. The track is great. Come on Sunday if you like.',
      ['track', 'la piste'],
      { q: 'Que fait Marco dans ce message ?', o: ['Il présente le club et t’invite.', 'Il annule la séance de dimanche.', 'Il cherche un nouveau club.'], e: '« Come on Sunday if you like » : c’est une invitation.' },
      { q: 'Depuis combien de temps Marco court avec ce club ?', o: ['Depuis cinq ans.', 'Depuis mai.', 'Depuis dimanche.'], e: '« For five years » concerne le club. « Since May » concerne seulement la piste.' }),
    exprs: ['since-september', 'for-three-months', 'not-yet'],
    ordre: ordre('pc6-o', 'duree', 'I have worked here since September', 'Je travaille ici depuis septembre.'),
    rep: repete('pc6-r', 'duree', 'I’ve worked here since September. I’ve known my team for three months.', 'Je travaille ici depuis septembre. Je connais mon équipe depuis trois mois.'),
    sans: dire('pc6-s', 'duree', { fr: 'Dis que tu travailles ici depuis septembre et que tu connais ton équipe depuis trois mois.', model: 'I’ve worked here since September. I’ve known my team for three months.', start: 'I’ve worked…', indice: '« Since » avec septembre, « for » avec trois mois.', must: [['\\bsince september\\b', 'Point de départ : « since September ».'], ['\\bfor (?:about )?(?:3|three) months\\b', 'Durée : « for three months ».']], no: [SINCE_DUREE, FOR_DATE, PRESENT_SINCE] }),
    l1: libre('pc6-l1', 'duree', { question: 'How long have you worked for your company?', fr: 'Donne une durée ou un point de départ.', model: 'I’ve worked there since September.', start: 'I’ve worked there…', indice: '« Since » + date, ou « for » + durée.', court: true, must: [[`\\bsince \\w+|\\b(?:for )?(?:about |almost |over |nearly |more than )?${DUREE}\\b`, 'Dis depuis quand : « since September » ou « for three months ».']], no: [SINCE_DUREE, FOR_DATE, PRESENT_SINCE] }),
    l2: libre('pc6-l2', 'duree', { question: 'What have you learned since you started?', fr: 'Dis une chose que tu as apprise.', model: 'I’ve learned to read plans and prepare quotes.', start: 'I’ve learned to…', indice: '« I’ve learned to » suivi du verbe.', must: [['\\bi (?:have (?:\\w+ )?)?(?:learned|learnt|discovered|improved|understood|seen|met|done|started|worked|used|visited|become)\\b', 'Commence par « I’ve learned… ».']], no: [['\\bi have learn\\b', 'Après « have » : « learned ».']] }),
    autre: libre('pc6-x', 'duree', { question: 'How long have you known your best friend?', fr: 'Même structure, hors du travail.', model: 'I’ve known him for ten years.', start: 'I’ve known…', indice: '« For » + durée, ou « since » + point de départ.', court: true, must: [[`\\bsince \\w+|\\b(?:for )?(?:about |almost |over |nearly |more than )?${DUREE}\\b`, 'Dis depuis quand : « for ten years » ou « since school ».']], no: [SINCE_DUREE, FOR_DATE, PRESENT_SINCE] }),
    conv: [
      libre('pc6-c1', 'duree', { qui: 'priya', question: 'Are you new here?', fr: 'Réponds, puis dis depuis quand tu es là.', model: 'Not really. I’ve been here since September.', start: 'I’ve been here…', indice: '« I’ve been here since… ».', court: true, must: [['\\b(?:yes|no|not|since|for|started|new|yeah)\\b', 'Réponds : « Yes, I started in September ».']], no: [SINCE_DUREE, FOR_DATE] }),
      libre('pc6-c2', 'duree', { qui: 'priya', question: 'Have you ever worked on a construction site?', fr: 'Oui, non, ou pas encore.', model: 'Yes, I have. I’ve visited three sites.', start: 'Yes, I have. / Not yet…', indice: 'Réponse brève : « Yes, I have » ou « Not yet ».', court: true, must: [['\\b(?:yes|no|not|have|never|once|yeah|several|many)\\b', 'Réponds : « Yes, I have » ou « Not yet ».']] })
    ],
    mission: 'chantier'
  },
  {
    n: 7, notion: 'avenir', titre: 'Un ami parle de ses projets', defi: 'Te présenter, puis parler de ton avenir', phrase: 'I’d like to speak English easily. I hope to pass the TOEIC.',
    a: message('pc7a', 'avenir', 'Hey, it’s Jamie. I’m finishing my course in June. After that, I’d like to work abroad for a year. I hope to find a job in Dublin, so I’m practising my English every evening.',
      ['abroad', 'à l’étranger'],
      { q: 'De quoi parle Jamie ?', o: ['De ses projets après sa formation.', 'De ses vacances à Dublin.', 'De son emploi actuel à l’étranger.'], e: '« I’d like to » et « I hope to » parlent de projets, pas encore réalisés.' },
      { q: 'Que fait Jamie pour se préparer ?', o: ['Travailler son anglais chaque soir.', 'Chercher un logement à Dublin.', 'Commencer une formation en juin.'], e: '« So I’m practising my English every evening » : « so » introduit la conséquence. En juin, la formation se termine.' }),
    b: message('pc7b', 'avenir', 'Hello, this is the training centre. We’d like to offer you a place on the safety course. It starts on the third of March and lasts two days. Please reply by Friday if you want to come.',
      ['lasts', 'dure'],
      { q: 'Quel est le but du message ?', o: ['Te proposer une place en formation.', 'Annuler une formation.', 'Te demander tes résultats.'], e: '« We’d like to offer you a place » : on te propose une place.' },
      { q: 'Combien de temps dure la formation ?', o: ['Deux jours.', 'Trois jours.', 'Une semaine.'], e: '« Lasts two days » donne la durée. « The third of March » est la date de début.' }),
    exprs: ['id-like-to', 'i-hope-to', 'abroad'],
    ordre: ordre('pc7-o', 'avenir', 'I would like to work abroad one day', 'J’aimerais travailler à l’étranger un jour.'),
    rep: repete('pc7-r', 'avenir', 'I’d like to speak English easily. I hope to find a good job.', 'J’aimerais parler anglais facilement. J’espère trouver un bon emploi.'),
    sans: dire('pc7-s', 'avenir', { fr: 'Dis que tu aimerais parler anglais facilement et que tu espères trouver un bon emploi.', model: 'I’d like to speak English easily. I hope to find a good job.', start: 'I’d like to…', indice: '« I’d like to » puis « I hope to ».', must: [['\\b(?:would (?:really )?(?:like|love) to|want to)\\b', 'J’aimerais : « I’d like to ».'], ['\\bhope to\\b', 'J’espère : « I hope to ».']], no: SANS_TO }),
    l1: libre('pc7-l1', 'avenir', { question: 'What would you like to do in the next two years?', fr: 'Donne un projet.', model: 'I’d like to become a project manager.', start: 'I’d like to…', indice: '« I’d like to » ou « I hope to », puis le verbe.', must: [[PROJET, 'Commence par « I’d like to… » ou « I hope to… ».']], no: SANS_TO }),
    l2: libre('pc7-l2', 'avenir', { question: 'Can you introduce yourself and tell me about your plans?', fr: 'Présente-toi, puis parle d’un projet.', model: 'I’m an apprentice in ventilation. I hope to manage my own sites.', start: 'I’m… I hope to…', indice: 'Deux phrases : « I’m… », puis « I’d like to… ».', must: [['\\b(?:i am|my name|i work|i study)\\b', 'Présente-toi : « I’m… » ou « I work… ».'], [PROJET, 'Ajoute un projet : « I’d like to… ».']], no: SANS_TO }),
    autre: libre('pc7-x', 'avenir', { question: 'Which country would you like to visit one day?', fr: 'Même structure, pour un voyage.', model: 'I’d like to visit Japan because I love the food.', start: 'I’d like to visit…', indice: '« I’d like to visit », puis le pays.', court: true, must: [['\\b(?!(?:yes|no|not|the|sorry|maybe|know|what|okay|would|like|to|visit|go)\\b)[a-z]{4,}\\b', 'Nomme un pays : « I’d like to visit Japan ».']], no: SANS_TO }),
    conv: [], mission: 'gare', bilan: true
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
