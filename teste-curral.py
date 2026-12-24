from pathlib import Path
import json,shutil
p=Path('dist')
out=Path('previa')
out.mkdir(exist_ok=True)
s=(p/'nuvem.js').read_text()
def take(a,b):return s[s.index(a):s.index(b,s.index(a))]
js=take('function weightNumber','function indexWeights')+take('function excelBook','function excelCut')+take('const geneticsSites=','function searchGenetics')
js+='\n'.join(x for x in s.splitlines() if x.startswith(('function rpPlain(','function bullCode(')))
js+="""
const sending=false,activeBase=''
function inFarm(){return true}
function allSessions(){return JSON.parse(localStorage.getItem(storeKey)||'[]')}
function sendPending(){}
function toolsBar(){
 return '<div class="panel"><small class="gold">CURRAL · TESTE 1.31</small><p>Animais fictícios · dados salvos neste aparelho</p>'+
 btn('DG + Ressincronização','setup();if(page===&quot;setup&quot;)dgCombo()')+btn('Iniciar ciclo · D0','setup();if(page===&quot;setup&quot;)toggle(0)','primary')+btn('Testar IATF com A001','quickStart()')+
 '<p id="ready" role="status">Preparando uso offline…</p></div>'
}
function quickStart(){
 if(!sessions[0]||sessions[0].end){
 const now=new Date()
 const s={envio:crypto.randomUUID(),date:now.toLocaleDateString('sv-SE'),start:now.toLocaleTimeString('pt-BR'),farm:rows[0][0],team:'Teste',ops:['IATF'],filters:{},expected:rows.length,records:[]}
 if(!put([s,...sessions]))return
 }
 if(!sessions[0].guia)setGuide({modo:'usual'})
 work()
 if(sessions[0].ops.includes('IATF'))openRow(lookup.A001)
}
function readyStatus(){
 if($('ready'))$('ready').textContent=(navigator.serviceWorker?.controller?'Pronto para uso offline':'Preparando uso offline…')+' · '+(navigator.onLine?'Com internet':'Sem internet')
}
const originalHome=home
home=function(){originalHome();readyStatus()}
home()
if(navigator.serviceWorker){
 navigator.serviceWorker.addEventListener('controllerchange',readyStatus)
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).then(readyStatus).catch(()=>{if($('ready'))$('ready').textContent='Não foi possível preparar o uso offline.'})
}
addEventListener('online',readyStatus)
addEventListener('offline',readyStatus)
"""
html=(p/'index.html').read_text().split('<script src="config.js">')[0]
html=html.replace('rp-modelo-sessoes-1','rp-teste116-sessoes').replace('rp-cp-20261218-local','rp-teste116-legacy').replace("btn('Conta','account()')","'<span class=\"pill\">Teste</span>'").replace('A sessão vai à Central após o encerramento e a sincronização.','Teste local. Sem envio à Central.')
html=html.replace('REPROGEN Curral','Curral · Teste').replace('Neste aparelho · ','Apenas teste · ')
(out/'index.html').write_text(html+'<script>'+js+'</script></html>')
assert 'supabase.co' not in html+js and 'account()' not in html
for name in ['icon192.png','icon512.png','catalogo.json']:shutil.copy(p/name,out/name)
m=json.loads((p/'manifest.webmanifest').read_text())
m.update(name='REPROGEN Curral · Teste',short_name='Curral Teste',description='Manejo simulado de IATF')
(out/'manifest.webmanifest').write_text(json.dumps(m))
(out/'sw.js').write_text("""
const name='rp-teste-119-v1', files=['index.html','manifest.webmanifest','icon192.png','icon512.png']
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(files.map(f=>new Request(new URL(f,self.registration.scope),{cache:'reload'})))).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.delete('rp-teste-118-v1').then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);u.search=''
 if(u.href===self.registration.scope)u.pathname+='index.html'
 if(u.href===self.registration.scope+'inicio.html')u.href=self.registration.scope+'index.html'
 if(!files.some(f=>new URL(f,self.registration.scope).href===u.href))return
 e.respondWith(caches.open(name).then(async c=>await c.match(u.href)||fetch(e.request)))
})
""")
