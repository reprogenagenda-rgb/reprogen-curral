const prefix='rp-curral-',version=prefix+'1-16'
const files=['touros.js','central.webmanifest','index.html','central.html','config.js','nuvem.js','manifest.webmanifest','icon192.png','icon512.png']
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(version)
 await cache.addAll(files.map(file=>new Request(new URL(file,self.registration.scope),{cache:'reload'})))
 const js=await cache.match(new URL('nuvem.js',self.registration.scope).href)
 if(!js||!(await js.text()).includes("const appVersion='"+version.slice(prefix.length).replace('-','.')+"'"))throw Error('Publicação incompleta')
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url)
 if(e.request.method!=='GET'||url.origin!==self.location.origin)return
 url.search='';if(url.href===self.registration.scope)url.pathname+='index.html';if(url.pathname.endsWith('/central'))url.pathname+='.html'
 if(!files.some(k=>url.href===new URL(k,self.registration.scope).href))return
 e.respondWith(caches.open(version).then(async c=>{const hit=await c.match(url.href);if(!hit)return fetch(e.request);return hit.redirected?new Response(hit.body,{headers:hit.headers,status:hit.status}):hit}))
})

self.addEventListener('message',e=>{if(e.data==='version')e.ports[0]?.postMessage(version.slice(prefix.length).replace('-','.'))})
