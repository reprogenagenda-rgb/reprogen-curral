
const name='rp-teste-117-v1', files=['index.html','manifest.webmanifest','icon192.png','icon512.png']
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(files.map(f=>new Request(new URL(f,self.registration.scope),{cache:'reload'})))).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.delete('rp-teste-116-v2').then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);u.search=''
 if(u.href===self.registration.scope)u.pathname+='index.html'
 if(u.href===self.registration.scope+'inicio.html')u.href=self.registration.scope+'index.html'
 if(!files.some(f=>new URL(f,self.registration.scope).href===u.href))return
 e.respondWith(caches.open(name).then(async c=>await c.match(u.href)||fetch(e.request)))
})
