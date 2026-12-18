const cacheName='gtaSalon-shell-0.2.1'
const files=['./','index.html','style.css?v=3','app.js?v=3','catalog.js','render.js?v=3','ticket.js?v=2','icon.png','mirror.webp?v=1','poster.webp?v=1','her.webp?v=1','him.webp?v=1','scenes.webp?v=1','sunset.webp?v=1']
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!files.some(f=>new URL(f,self.registration.scope).href===e.request.url))return
 e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error();return r}).catch(async()=> (await caches.open(cacheName)).match(e.request)))
})
