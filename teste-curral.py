from pathlib import Path
import json,shutil
p=Path('dist')
out=Path('previa')
out.mkdir(exist_ok=True)
s=(p/'nuvem.js').read_text()
rotulo='CURRAL · TESTE 1.49'
assert "curralVersion='" + rotulo.split()[-1] + "'" in s, 'Versão de teste incompatível'
def take(a,b):return s[s.index(a):s.index(b,s.index(a))]
js=take('function weightNumber','function indexWeights')+take('function excelBook','function excelCut')+take('const geneticsSites=','function searchGenetics')
js+='\n'.join(x for x in s.splitlines() if x.startswith(('function rpPlain(','function bullCode(')))
js+="""
const sending=false,activeBase='',activeHerd=null,userId=()=>''
function inFarm(){return true}
function allSessions(){return JSON.parse(localStorage.getItem(storeKey)||'[]')}
function sendPending(){}
let offlineState='Verificando uso offline…'
function readyStatus(){
 const el=$('ready')
 if(el)el.textContent=offlineState
}
const originalHome=home
home=function(){originalHome();readyStatus()}
home()
async function prepareOffline(){
 try{
  if(!navigator.serviceWorker)throw new Error('Sem suporte a service worker')
  const reg=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'})
  await Promise.race([navigator.serviceWorker.ready,new Promise((_,fail)=>setTimeout(()=>fail(new Error('Tempo de instalação excedido')),12000))])
  if(!reg.active || !navigator.serviceWorker.controller)throw new Error('Sem controle local')
  offlineState='Pronto para uso offline'
 }catch(e){
  console.warn('Prévia offline',e.name,e.message)
  offlineState='Uso offline indisponível. Mantenha a conexão.'
 }
 readyStatus()
}
if(navigator.serviceWorker)navigator.serviceWorker.addEventListener('controllerchange',()=>{if(navigator.serviceWorker.controller){offlineState='Pronto para uso offline';readyStatus()}})
prepareOffline()
"""
html=(p/'index.html').read_text().split('<script src="config.js">')[0]
html=html.replace('rp-modelo-sessoes-1','rp-teste116-sessoes').replace('rp-cp-20261218-local','rp-teste116-legacy').replace("btn('Conta','account()')","'<span class=\"pill\">Teste</span>'").replace('A sessão vai à Central após o encerramento e a sincronização.','Teste local. Sem envio à Central.')
html=html.replace('REPROGEN Curral','Curral · Teste').replace('Neste aparelho · ','Apenas teste · ')
html=html.replace("show('home',toolsBar()+","show('home',").replace('<h2>O que você vai fazer?</h2>','')
html=html.replace("+' registrados':'Escolha o grupo e as atividades do dia.'", "+' registrados':''").replace('<p>Veja a ficha completa e edite o cadastro.</p>','')
html=html.replace('Teste local. Sem envio à Central.', 'Teste local · Sem envio à Central<div id="ready" role="status"></div>').replace('Registrado no aparelho. Confira a sincronização em Sessões e pendências.', 'Salvo neste navegador de teste. Sem envio à Central.')
html=html.replace("</style>", "</style>"+'<style>\n#app:has(>.hero){padding-block:12px 16px}\n#app>.hero{padding:14px 16px;margin:0 0 12px}\n#app>.hero h1{font-size:24px;margin:4px 0}\n#app>.hero .nums{margin-top:14px;gap:18px}\n#app>.hero .nums b{font-size:21px}\n#app>.hero .nums span{font-size:14px}\n#app>.hero>svg{width:43%}\n#app:has(>.hero) .cards{gap:9px;margin:0}\n#app:has(>.hero) .card{min-height:66px;padding:10px 14px;gap:12px}\n#app:has(>.hero) .card b{font-size:18px}\n#app:has(>.hero) .card p:empty{display:none}\n#app:has(>.hero) .symbol{height:40px;width:40px;border-radius:12px}\n#app:has(>.hero)>.panel{padding:0 14px;margin:9px 0}\n#app:has(>.hero) .item{min-height:56px;font-size:16px;margin-bottom:0}\n#app:has(>.hero) .foot{font-size:14px;margin:12px 0 0;line-height:1.5}\n@media(max-width:380px){#app>.hero>svg{width:34%}}\n</style>',1)
(out/'index.html').write_text(html+'<script>'+js+'</script></html>')
assert 'supabase.co' not in html+js and 'account()' not in html
for name in ['icon192.png','icon512.png','catalogo.json']:shutil.copy(p/name,out/name)
m=json.loads((p/'manifest.webmanifest').read_text())
m.update(name='REPROGEN Curral · Teste',short_name='Curral Teste',description='Manejo simulado de IATF')
(out/'manifest.webmanifest').write_text(json.dumps(m))
(out/'sw.js').write_text("""
const name='rp-teste-VERSAO', files=['index.html','manifest.webmanifest','icon192.png','icon512.png']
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
""".replace('VERSAO',rotulo.split()[-1].replace('.','-')))
