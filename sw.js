const cacheName='gtaSalon-shell-0.1.0'
const files=['./','index.html','style.css','app.js','catalog.js','render.js','ticket.js','icon.png','mirror.webp','poster.webp','her.webp','him.webp','scenes.webp','sunset.webp']
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!files.some(f=>new URL(f,self.registration.scope).href===e.request.url))return
 e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error();return r}).catch(async()=> (await caches.open(cacheName)).match(e.request)))
})
