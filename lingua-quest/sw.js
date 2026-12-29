/* Lingua Quest hors ligne. Réseau d’abord (pour recevoir les mises à jour), cache si hors ligne.
   Change VERSION à chaque mise à jour des fichiers. Ne touche qu’aux caches « lingua-quest- ». */
const VERSION = 'lingua-quest-v22';
const FILES = [
  './', 'index.html', 'style.css', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png',
  'js/app.js', 'js/logic.js', 'js/ctx.js', 'js/ui.js', 'js/audio.js', 'js/content.js', 'js/play.js', 'js/codexview.js', 'js/conversation.js', 'js/parcours.js',
  'data/codex.js', 'data/tenses.js', 'data/toeic.js', 'data/world.js', 'data/conversations.js', 'data/parcours.js',
  'sons/son-juste.mp3', 'sons/son-faux.mp3', 'sons/son-combo.mp3', 'sons/son-victoire.mp3', 'sons/son-temps.mp3', 'sons/son-micro.mp3',
  'img/photo-banc.webp', 'img/photo-filtre.webp', 'img/photo-fleurs.webp',
  'img/photo-four.webp', 'img/photo-livres.webp', 'img/photo-mesure.webp',
  'img/photo-plans.webp', 'img/photo-port.webp', 'img/photo-quai.webp',
  'img/photo-serre.webp', 'img/photo-serveurs.webp', 'img/photo-velo.webp',
  'img/parole-leo.webp', 'img/parole-marcus.webp', 'img/parole-nora.webp',
  'img/scene-eveil.webp', 'img/scene-lanternes.webp', 'img/scene-leo.webp',
  'img/scene-marcus.webp', 'img/scene-matin.webp', 'img/scene-ombre.webp',
  'img/scene-priya.webp', 'img/scene-studio.webp', 'img/scene-tour.webp',
  'img/titre.webp', 'img/carte.webp', 'img/heros-toi.webp', 'img/combattant.webp', 'img/stratege.webp', 'img/explorateur.webp', 'img/technicien.webp', 'img/cafe.webp',
  'img/boss-1.webp', 'img/boss-2.webp', 'img/boss-3.webp', 'img/boss-4.webp', 'img/boss-5.webp', 'img/boss-6.webp',
  'img/photo-bureau.webp', 'img/photo-livraison.webp', 'img/photo-restaurant.webp', 'img/photo-chantier.webp',
  'img/decor-maple.webp', 'img/decor-marche.webp', 'img/decor-archives.webp', 'img/decor-gare.webp', 'img/decor-tour.webp', 'img/decor-forteresse.webp',
  'img/perso-nora.webp', 'img/perso-leo.webp', 'img/perso-priya.webp', 'img/perso-marcus.webp'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('lingua-quest-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  /* polices Google : cache au premier passage, pour l’affichage hors ligne */
  if (u.origin !== location.origin) {
    if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
      e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { const cp = res.clone(); caches.open(VERSION).then(c => c.put(r, cp)); return res; })));
    }
    return;
  }
  const fromCache = () => caches.match(r, { ignoreSearch: true }).then(m => m || (r.mode === 'navigate' ? caches.match('index.html') : undefined));
  const net = fetch(r).then(res => {
    if (res.ok) { const cp = res.clone(); caches.open(VERSION).then(c => c.put(r, cp)); }
    return res;
  });
  /* réseau faible : au-delà de 4 s, on sert la copie du téléphone (si elle existe) au lieu de faire attendre */
  const slow = new Promise(ok => setTimeout(ok, 4000)).then(fromCache).then(m => m || net);
  e.respondWith(Promise.race([net, slow]).catch(() => fromCache().then(m => m || net)));
});
