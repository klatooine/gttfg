// Deja la app entera en el móvil: abre al instante y sin conexión.
// Cada versión publicada se descarga en segundo plano y se usa en la siguiente apertura.
const C='gttfg-__VERSION__',F=['./','app.css','app.js','logica.js','plan.js','barlow-400.woff2','barlow-600.woff2','barlow-condensed-700.woff2','yellowtail.woff2','cielo.svg','icono.svg','icono-192.png','manifest.webmanifest'].map(f=>new URL(f,self.registration.scope).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
// Otras webs pueden compartir dominio con esta: solo se borran las cachés propias.
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('gttfg-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);u.search=u.hash='';
  if(e.request.method==='GET'&&F.includes(u.href))e.respondWith(caches.open(C).then(c=>c.match(u.href)).then(r=>r||fetch(e.request)));
});
