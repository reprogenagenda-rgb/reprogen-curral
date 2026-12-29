
const name='rp-teste-1-49', files=['index.html','manifest.webmanifest','icon192.png','icon512.png']
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(['index.html']).then(()=>Promise.allSettled(files.slice(1).map(f=>c.add(f))))).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('rp-teste-')&&x!==name).map(x=>caches.delete(x)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);u.search=''
 if(u.origin!==self.location.origin)return
 if(u.href===self.registration.scope)u.pathname+='index.html'
 if(u.href===self.registration.scope+'inicio.html')u.href=self.registration.scope+'index.html'
 if(!files.some(f=>new URL(f,self.registration.scope).href===u.href))return
 e.respondWith(caches.open(name).then(async c=>await c.match(u.href)||fetch(e.request)))
})
