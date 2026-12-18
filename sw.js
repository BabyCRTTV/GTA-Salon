const cacheName='gtaSalon-shell-0.4.0'
const files=['./','index.html','style.css?v=40','collections.css?v=40','ui/barlow.woff2','ui/outfit.woff2','ui/icons.js','app.js?v=40','catalog.js?v=40','render.js?v=40','ticket.js?v=2','samples.js','styling.js?v=40','collections.js?v=40','preview.js?v=40','floor.js?v=40','icon.png','mirror.webp?v=1','poster.webp?v=1','her.webp?v=1','him.webp?v=1','scenes.webp?v=1','sunset.webp?v=1','lounge.webp','wordmark.webp','outfits1.webp','outfits2.webp','outfits3.webp']
const floorAssets=['ui/world.min.js?v=40','ui/avatar.min.js?v=40','Unreal/Content/Salon/world.json?v=30','ui/room.json?v=30',...Array.from({length:7},(_,i)=>'ui/salon0'+i+'.bin?v=30')]
const scope=new URL(self.registration.scope)
const known=new Set([...files,...floorAssets].map(x=>new URL(x,scope).href))
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url)
 if(e.request.method!=='GET'||url.origin!==scope.origin)return
 const home=e.request.mode==='navigate'&&[scope.pathname,scope.pathname+'index.html'].includes(url.pathname)
 const fitting=url.pathname.startsWith(scope.pathname+'models/')&&url.search==='?v=40'
 if(!home&&!fitting&&!known.has(url.href))return
 const key=home?scope.href:url.href
 e.respondWith((async()=>{
   const cache=await caches.open(cacheName)
   if(!home){const found=await cache.match(key);if(found)return found}
   try{
     const response=await fetch(e.request,{cache:'no-cache'})
     if(!response.ok)throw Error('Offline')
     if(!home)await cache.put(key,response.clone())
     return response
   }catch(err){return (await cache.match(key))||Response.error()}
 })())
})
