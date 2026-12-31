'use strict'
const nativeCentral=!!window.__TAURI__?.core?.invoke
let central=nativeCentral||location.hash==='#central'||location.hash!=='#curral'&&/\/central(?:\.html)?\/?$/.test(location.pathname), authKey='rp.auth.1', endpoint='/rest/v1/rp_curral_pacotes'
let profile=JSON.parse(localStorage.getItem(authKey)||'null'),activeBase='',sending=false,packages=[],installEvent
let activeHerd=null, checkingHerdOwner=null
const userId=()=>profile?.user.id
const fieldHome=home
let alternate=nativeCentral?'':central?'<a href="./index.html">Abrir Curral</a>':'<a href="./central.html">Abrir Central</a>'
function updateMode(){
 document.body.classList.toggle('central',central)
 document.title=central?'REPROGEN Central':'REPROGEN Curral'
 document.querySelector('.brand small').textContent=central?'CENTRAL':'CURRAL'
 home=central?dashboard:fieldHome
 alternate=nativeCentral?'':central?'<a href="./index.html">Abrir Curral</a>':'<a href="./central.html">Abrir Central</a>'
}
updateMode()
addEventListener('hashchange',()=>{
 if(!leave()){history.replaceState(null,'',central?'#central':'#curral');return}
 central=nativeCentral||location.hash==='#central'||(!location.hash&&location.pathname.includes('central'))
 updateMode();boot()
})
// appVersion identifica a entrega offline, inclusive para aparelhos anteriores à 1.32.
const appVersion='1.55', windowsBuild=0
const curralVersion='1.55',centralVersion='1.55',windowsVersion='1.31'
function displayedVersion(){return nativeCentral?windowsVersion:central?centralVersion:curralVersion}
function newerVersion(candidate,installed=nativeCentral?windowsVersion:appVersion){
 const parts=s=>String(s).split('.').map(Number)
 if(!/^\d+\.\d+(\.\d+)?$/.test(candidate))return false
 const a=parts(candidate),b=parts(installed)
 for(let i=0;i<3;i++)if((a[i]||0)!==(b[i]||0))return (a[i]||0)>(b[i]||0)
 return false
}
let available=false, checking=false, updateStatus='', updateFailed=false
function updatePanel(){
 return '<div class="sync" id="appUpdate" style="flex-wrap:wrap;margin:12px 0"><span role="status">Versão '+displayedVersion()+(nativeCentral?' · Windows '+windowsBuild:'')+(updateStatus?' · '+esc(updateStatus):'')+'</span>'+btn(available?(nativeCentral?'Baixar nova versão':'Atualizar agora'):'Verificar atualização do app','appUpdateAction()',available?'primary':'')+(updateFailed?(nativeCentral?btn('Baixar instalador','downloadWindows()'):'<a href="./atualizar.html">Recuperar atualização</a>'):'')+'</div>'
}
function updateText(text){
 updateStatus=text
 const panel=$('appUpdate')
 if(panel)panel.outerHTML=updatePanel()
}
function deadline(task,ms=15000){
 let timer
 return Promise.race([task,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Tempo esgotado')),ms)})]).finally(()=>clearTimeout(timer))
}
async function activeVersion(reg){
 const worker=reg.installing||reg.waiting||reg.active
 if(!worker)throw Error()
 if(worker.state!=='activated'){
  updateText('Baixando atualização…')
  await deadline(new Promise((resolve,reject)=>{
   function changed(){
    if(!['activated','redundant'].includes(worker.state))return
    worker.removeEventListener('statechange',changed)
    if(worker.state==='activated')resolve()
    else reject(Error())
   }
   worker.addEventListener('statechange',changed);changed()
  }),30000)
 }
 const channel=new MessageChannel()
 try{
  return await deadline(new Promise(resolve=>{
   channel.port1.onmessage=e=>resolve(e.data)
   worker.postMessage('version',[channel.port2])
  }),4000)
 }finally{channel.port1.close()}
}
async function downloadWindows(){
 try{
  await window.__TAURI__.core.invoke('open_update')
  updateText('Abra o instalador baixado para concluir a atualização.')
 }catch{updateText('Não foi possível abrir o navegador.')}
}
async function checkApp(){
 if(checking)return
 if(!navigator.onLine)return updateText('Sem internet')
 checking=true;updateFailed=false
 updateText('Verificando…')
 try{
  if(nativeCentral){
   const response=await fetch('https://api.github.com/repos/reprogenagenda-rgb/reprogen-curral/releases/latest',{cache:'no-store',signal:AbortSignal.timeout(12000)})
   if(!response.ok)throw Error()
   const release=await response.json()
   const tag=/^central-v(\d+\.\d+\.\d+)$/.exec(release.tag_name)
   if(!tag||!release.assets?.some(a=>a.name==='Reprogen-Central-Windows-x64.exe'&&a.size>0))throw Error()
   available=newerVersion(tag[1])
   updateText(available?'Central '+tag[1]+' disponível':'Atualizado')
  }else{
   const reg=await deadline(navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}))
   if(!reg.installing&&!reg.waiting)await deadline(reg.update())
   const version=await activeVersion(reg)
   if(!/^\d+\.\d+$/.test(version)||newerVersion(appVersion,version))throw Error()
   available=newerVersion(version)
   updateText(available?'Atualização pronta para abrir':'Atualizado')
   if(available&&!profile&&!dirty&&!sending&&document.querySelector?.('#access')&&!document.querySelector('#email')?.value&&!document.querySelector('#pass')?.value)location.reload()
  }
 }catch{updateFailed=true;updateText('Não foi possível verificar. Confira a conexão e tente novamente.')}
 finally{checking=false}
}
const refusalReasons=new Map([
 [400,'A nuvem recusou os dados deste manejo (HTTP 400).'],
 [403,'Esta conta não tem permissão para enviar este manejo (HTTP 403).'],
 [413,'O manejo excede o tamanho permitido para o envio (HTTP 413).'],
 [422,'A nuvem não aceitou o conteúdo deste manejo (HTTP 422).']
])
function refusalKey(s){return storeKey+'.recusa.'+s.envio}
function refusalReason(s){
 return s.envio?refusalReasons.get(Number(localStorage.getItem(refusalKey(s))))||'':''
}
async function appUpdateAction(){
 if(!available)return checkApp()
 if(typeof document!=='undefined'&&document.querySelector?.('#access')&&($('email')?.value||$('pass')?.value)){
  updateText('Conclua o login ou limpe os campos antes de atualizar.');return
 }
 if(central&&profile&&typeof deskPage!=='undefined'&&deskPage==='import'){
  updateText('Conclua a importação e volte à visão geral para atualizar.');return
 }
 if(sending||dirty||profile&&(allSessions().some(s=>!s.end)||queue().some(s=>!refusalReason(s)))){
  updateText('Conclua e sincronize os manejos no Curral antes de atualizar.')
  return
 }
 if(nativeCentral){
  await downloadWindows()
 }else if(confirm('Reabrir o aplicativo com a nova versão? Os dados salvos serão mantidos.'))location.reload()
}
if(!nativeCentral&&navigator.serviceWorker){
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!checking)checkApp()})
}
if(nativeCentral||navigator.serviceWorker){
 addEventListener('online',checkApp)
 let lastCheck=Date.now()
 if(!nativeCentral)document.addEventListener?.('visibilitychange',()=>{
  if(document.visibilityState==='visible'&&Date.now()-lastCheck>10000){lastCheck=Date.now();checkApp()}
 })
 addEventListener('pageshow',e=>{if(e.persisted)checkApp()})
 addEventListener('focus',()=>{if(Date.now()-lastCheck>120000){lastCheck=Date.now();checkApp()}})
 checkApp()
}

addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e})
function installButton(){
 if(nativeCentral||window.matchMedia?.('(display-mode: standalone)').matches)return ''
 return btn(central?'Instalar Central':'Instalar Curral','install()')
}
function install(){
 if(central&&!location.pathname.includes('central')){location.href='./central.html';return}
 if(installEvent){installEvent.prompt();installEvent=null}
 else alert(central?'No computador, abra a Central no Edge ou Chrome e escolha a opção de instalar este site como aplicativo no menu do navegador.':'No Chrome do Android, abra o menu ⋮ e escolha Instalar aplicativo ou Adicionar à tela inicial.')
}
addEventListener('storage',e=>{if(e.key===authKey&&JSON.parse(e.newValue||'null')?.user.id!==userId()){dirty=false;location.reload()}})
function message(m){if($('cloudMessage'))$('cloudMessage').textContent=m}
function login(create=false){
 $('head').innerHTML='<div class="sync">'+alternate+'</div>'
 $('app').innerHTML='<section class="login"><div class="panel"><div class="symbol">'+icon('lock')+'</div><small class="gold">REPROGEN &nbsp; / &nbsp; '+(central?'CENTRAL':'CURRAL')+'</small><h1>'+(create?'Criar conta':central?'Acessar a Central':'Entrar no Curral')+'</h1><p>'+(central?'Acompanhe os manejos enviados do campo.':'Registre manejos e consulte animais no curral.')+'</p><form id="access"><label>E-mail<input id="email" type="email" required autocomplete="username" placeholder="seu@email.com"></label><label>Senha<input type="password" id="pass" required minlength="8" placeholder="Mínimo de 8 caracteres" autocomplete="'+(create?'new':'current')+'-password"></label><button class="primary">'+(create?'Cadastrar':'Entrar')+'</button><div class="notice" id="cloudMessage" role="status"></div></form><div class="sync">'+btn(create?'Já tenho conta':'Criar conta','login('+!create+')')+installButton()+'</div><p>Use a mesma conta no Curral e na Central. Entre apenas em um dispositivo de confiança. Dados locais permanecem no aparelho após sair.</p>'+updatePanel()+'</div></section>'
 $('access').onsubmit=async e=>{
 e.preventDefault();let b=e.target.querySelector('button');b.disabled=true;message('Conectando…')
 try{
 const r=await request('/auth/v1/'+(create?'signup':'token?grant_type=password'),{email:$('email').value.trim(),password:$('pass').value})
 if(!r.ok)throw Error()
 const a=await r.json()
 if(!a.access_token){login();message('Confira seu e-mail para confirmar a conta e volte aqui para entrar.');return}
 localStorage.setItem(authKey,JSON.stringify(a));location.reload()
 }catch{message(navigator.onLine?'Acesso não concluído. Confira o e-mail, a confirmação da conta e a senha.':'Conecte-se à internet para entrar.');b.disabled=false}
 }
}
function request(path,data,token){
 let headers={'Content-Type':'application/json'}
 if(token)headers.Authorization='Bearer '+token
 return fetch(RP.url+path,{method:data?'POST':'GET',headers,body:data?JSON.stringify(data):undefined,cache:'no-store',signal:AbortSignal.timeout(30000)})
}
function logout(){
 closePlot()
 herdReview=null;waiting=[]
 deskVersion++;reviewVersion++;inspected=null;packages=[];farmHistory=[];historyStatus='';team=[];teamFree=[];teamEdit=null;waItems=[];waSeen='';waReady=false;clearInterval(waTimer);waTimer=0
 const token=profile.access_token
 localStorage.removeItem(authKey)
 request('/auth/v1/logout?scope=local',{},token).catch(()=>{}).finally(()=>location.reload())
 profile=null;login()
}
let refreshing=null
async function currentSession(){
 const uid=userId()
 if(refreshing)return refreshing
 refreshing=refreshLogin()
 try{const a=await refreshing;if(uid!==userId()||uid!==a.user.id)throw Error();return a}finally{refreshing=null}
}
async function refreshLogin(){
 let a=JSON.parse(localStorage.getItem(authKey)||'null')
 if(!a||a.user.id!==userId())throw Error()
 if(a.expires_at*1000<Date.now()+60000){
 const r=await request('/auth/v1/token?grant_type=refresh_token',{refresh_token:a.refresh_token})
 if(!r.ok){if([400,401].includes(r.status)&&localStorage.getItem(authKey)===JSON.stringify(a)){localStorage.removeItem(authKey);location.reload()}throw Error()}
 const updated=await r.json()
 if(localStorage.getItem(authKey)!==JSON.stringify(a)||updated.user.id!==userId())throw Error()
 a=profile=updated;localStorage.setItem(authKey,JSON.stringify(a))
 }
 return a
}
async function cloud(query='',body,target=endpoint){
 const a=await currentSession()
 const r=await request(target+query,body,a.access_token)
 if(userId()!==a.user.id)throw Error()
 if(body&&r.status===409){
  // Só confirme o envio repetido se a leitura confirmar sua existência.
  try{if((await cloud('?select=envio&envio=eq.'+body.envio)).length)return}catch{}
 }
 if(!r.ok)throw Object.assign(new Error('Falha na nuvem (HTTP '+r.status+').'),{status:r.status})
 if(!body)return r.json()
}
// Sessão aberta e encerrada sem nenhum animal fica só no aparelho. Mudança de cadastro e pedido de edição também contam como conteúdo.
function hasContent(s){return !!(s.records?.length||s.ident?.length||s.pedidos?.length||s.correction)}
function queue(){return allSessions().filter(s=>s.end&&hasContent(s)&&!localStorage.getItem(storeKey+s.envio))}
function queueStatus(failed=false){
 const pending=queue()
 const refused=pending.filter(s=>refusalReason(s)).length
 const status=failed?'Falha no envio':navigator.onLine?'Online':'Sem rede'
 const refusals=refused?' · '+refused+' '+(refused===1?'recusado':'recusados')+' pela nuvem':''
 return status+refusals+' · '+(pending.length-refused)+' a enviar'
}
function refusedHistory(){
 const items=queue().flatMap(s=>{
  const reason=refusalReason(s)
  return reason?[fact([operationName(s),s.farm,s.date?.split('-').reverse().join('/')].filter(Boolean).join(' · '),reason)]:[]
 })
 return items.length?'<section class="panel"><h2>Recusados pela nuvem</h2>'+items.join('')+'</section>':''
}
function toolsBar(){return updatePanel()+btn('<span>'+icon('farm')+'Minhas fazendas</span>'+icon('go'),'chooseFarm()','item')+'<div class="sync"><span id="status">'+queueStatus()+'</span>'+btn('Sincronizar','sendPending()')+alternate+'</div>'}
async function sendPending(){
 if(!profile||central||sending)return
 const owner=userId(),slot=storeKey
 const sameAccount=()=>owner===userId()&&slot===storeKey
 sending=true
 let failed=false
 try{
  // Pacote de cadastro é lacrado antes do envio. O que vier depois entra em outro.
  const kept=allSessions()
  if(kept.some(s=>isRegistry(s)&&!s.lacre)){
   kept.forEach(s=>{if(isRegistry(s))s.lacre=true})
   localStorage.setItem(slot,JSON.stringify(kept))
   sessions=kept.filter(inFarm)
  }
  for(const s of queue()){
   if(!sameAccount()||central)break
   if(s.holdBull&&s.records.some(needsBull))continue
   try{
    await cloud('',{envio:s.envio,tipo:'sessao',fazenda:s.farm,dados:s})
   }catch(error){
    if(!sameAccount())break
    if(!refusalReasons.has(error?.status)){failed=true;break}
    localStorage.setItem(refusalKey(s),String(error.status))
    continue
   }
   if(!sameAccount())break
   localStorage.setItem(slot+s.envio,'1')
   if(refusalReason(s))localStorage.removeItem(refusalKey(s))
  }
 }catch{failed=true}
 finally{sending=false}
 if(sameAccount()&&!central){
  if($('status'))$('status').textContent=queueStatus(failed)
  if($('refusedHistory'))$('refusedHistory').innerHTML=refusedHistory()
 }
}
addEventListener('online',()=>{refreshHerdOwner();sendPending()})
function account(){
 show('account',pageHeading('Minha conta',profile.user.email)+'<section class="panel">'+(central?updatePanel()+'<div class="sync">'+alternate+'</div>':toolsBar()+'<div class="notice" id="cloudMessage"></div>'+btn('Instalar Curral','install()'))+'<p>Os dados locais ficam neste dispositivo. Só limpe o armazenamento após conferir os envios na Central.</p>'+btn('Sair da conta','logout()')+'</section>')
}
let deskVersion=0,deskPage='overview',received=[]
function deskShelf(){return JSON.parse(localStorage.getItem(storeKey+'.deskShelf')||'[]')}
async function deskData(slot,data){
 const owner=userId()
 if(!owner)throw Error()
 if(nativeCentral){
 const value=await window.__TAURI__.core.invoke('central_cache',{owner,slot,payload:data?JSON.stringify(data):null})
 if(owner!==userId())throw Error()
 return value?JSON.parse(value):null
 }
 return new Promise((resolve,reject)=>{
 const req=indexedDB.open('rp-desk',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('cache')
 req.onerror=reject
 req.onsuccess=()=>{
 const db=req.result,tx=db.transaction('cache',data?'readwrite':'readonly'),o=tx.objectStore('cache')
 const job=data?o.put(data,[owner,slot]):o.get([owner,slot])
 tx.oncomplete=()=>{db.close();if(owner===userId())resolve(job.result);else reject()}
 tx.onabort=()=>{db.close();reject()}
 }
 })
}
const areas=[['overview','Visão geral','home'],['team','WhatsApp','chat'],['performance','Desempenho','list'],['find','Consultar animal','find'],['sessions','Manejos do Curral','clip'],['farms','Fazendas','farm'],['import','Importar','up']]
// Central Web: a fila pertence à conta neste navegador, não à fazenda inteira.
let farmBoard=null
function farmCards(){
 const pending=queue(),byFarm=new Map(),byBase=new Map()
 const cards=herdOptions.map((h,i)=>{
  const card={h,i,pending:0,done:loadedSessions?0:null,receipt:0,refused:0,ids:new Set(),handled:new Set(),local:new Set()}
  byFarm.set(h.fazenda,byFarm.has(h.fazenda)?null:card)
  byBase.set(h.envio,card)
  return card
 })
 // A base muda a cada importação. Preserve a associação histórica usada por inFarm.
 const findCard=s=>{
  const card=byFarm.get(s.farm)
  if(!s.base||!card||byBase.has(s.base)&&byBase.get(s.base)!==card)return null
  return card
 }
 if(loadedSessions)for(const s of received){
  const c=findCard(s)
  if(!c||!s.envio||!s.end||!hasContent(s)||!Array.isArray(s.ops))continue
  c.ids.add(s.envio)
  if(isRegistry(s)||s.correction||c.handled.has(s.envio))continue
  c.handled.add(s.envio);c.done++
 }
 for(const s of pending){
  const c=findCard(s)
  if(!c||s.envio&&c.local.has(s.envio))continue
  c.local.add(s.envio);c.pending++
  if(c.ids.has(s.envio))c.receipt++
  else if(refusalReason(s))c.refused++
 }
 return cards
}
function renderFarmBoard(only=farmBoard?.only){
 const root=$('herds')
 if(!central||nativeCentral||!root||!farmBoard||farmBoard.owner!==userId())return
 farmBoard.only=only
 const cards=farmCards(),shown=cards.filter(c=>!only||c.pending)
 const buttons=['Todas','Com fila local'].map((label,i)=>'<button aria-pressed="'+(only===!!i)+'" onclick="renderFarmBoard('+!!i+')">'+label+'</button>').join('')
 root.innerHTML=(farmBoard.online?'':'<p>Sem conexão com a Central. Mostrando cópias locais.</p>')+
 '<p class="farmScope">Fila desta conta neste navegador. A situação de outros aparelhos é desconhecida.</p>'+
 '<div class="farmFilters">'+buttons+'</div><div class="farmGrid">'+(shown.map(c=>{
  const h=c.h
  return '<article class="panel farmCard"><h2>'+esc(h.fazenda)+'</h2><p>'+animaisTexto(h)+' · '+(farmBoard.cached.has(h.envio)?'Disponível offline':'Abrir e baixar')+'</p>'+
   fact('Manejos recebidos',c.done===null?'Indisponível':num(c.done))+fact('Fila neste navegador',num(c.pending-c.receipt-c.refused)+' a enviar')+
   (c.receipt?fact('Recebidos sem confirmação local',num(c.receipt)):'')+
   (c.refused?fact('Recusados pela nuvem',num(c.refused)):'')+
   btn('Abrir fazenda '+icon('go'),'inspectFarm('+c.i+')','item')+'</article>'
 }).join('')||'<p>'+(cards.length?'Nenhuma fazenda listada com fila local.':'Nenhuma fazenda disponível. Importe um rebanho na Central ou atualize com internet.')+'</p>')+'</div>'
}
addEventListener('storage',e=>{
 if(central&&!nativeCentral&&deskPage==='farms'&&e.key?.startsWith(storeKey))renderFarmBoard()
})
function deskNav(name){
 deskPage=name
 if(name==='farms')renderFarmBoard()
 for(const [k] of areas){
 const item=$('nav-'+k)
 if(item)item.setAttribute('aria-current',name===k?'page':'false')
 }
 for(const section of ['overview','farms','sessions','team','import']){
 const panel=$('desk-'+section)
 if(panel)panel.hidden=section!==(['performance','find'].includes(name)?'overview':name)
 }
 $('deskTitle').textContent=areas.find(a=>a[0]===name)[1]
 if($('repro')){$('repro').hidden=name!=='overview';$('study').hidden=name==='overview'&&!!inspected;$('study').className=name;if(name==='overview'&&inspected)reproPanel();if(name==='find'&&inspected&&$('animalSearch'))searchHerd()}
 window.scrollTo(0,0)
 for(const el of [$('farmPick'),$('deskSaved'),$('deskTime')])if(el?.style)el.style.display=name==='team'||(!nativeCentral&&name==='farms'&&el!==$('deskTime'))?'none':''
 paintWa()
 if(name==='team')waPage()
 if(name==="import"){showQueue();renderImport();importMode(false)}
 if(name==='find'&&$('animalSearch')){$('animalSearch').focus()}
}
function applySessions(result){
 received=result;packages=applyCorrections(result);loadedSessions=true
 renderFarmBoard()
 if(inspected){syncIdentity();const tag=inspected.matches?.[inspected.focus]?.[8];indexWeights(inspected);filterHerd();reproPanel();if(tag){const i=inspected.matches.findIndex(r=>r[8]===tag);if(i>=0)animalReport(i,false)}}
}
async function dashboard(){
 const id=++deskVersion,owner=userId()
 farmBoard=null;herdOptions=[]
 packages=[];received=[];loadedSessions=false;inspected=null;reviewVersion++
 const ordered=nativeCentral?areas:[...areas.filter(a=>a[0]==='farms'),...areas.filter(a=>a[0]!=='farms')]
 const nav=ordered.map(([k,label,g])=>'<button id="nav-'+k+'" onclick="deskNav(&quot;'+k+'&quot;)">'+icon(g)+label+(k==='team'?'<b class="waBadge" id="waBadge" hidden></b>':'')+'</button>').join('')
 show('home','<div class="desk"><aside><small>ÁREA TÉCNICA</small><nav>'+nav+'</nav><div class="asideFoot">'+installButton()+alternate+'</div></aside><div class="deskMain"><div id="waAlert" aria-live="polite"></div><div class="deskTop"><div><small id="deskFarm" class="gold">REPROGEN CENTRAL</small><h1 id="deskTitle">Visão geral</h1></div><div id="farmPick"></div>'+btn('Atualizar dados','dashboard()','back')+'</div><div class="deskStatus"><span id="deskSaved">Carregando rebanho…</span><span id="deskTime" role="status">Buscando sessões…</span></div><div class="updates">'+updatePanel()+'</div><section id="desk-overview"><div id="repro"></div><div id="study"><p>Consultando fazendas…</p></div></section><section id="desk-farms" hidden><p>Abra uma fazenda para salvar a base e consultar sem internet neste dispositivo.</p>'+inicioBotoes()+'<div id="inicioFazenda"></div><div id="herds">Buscando fazendas…</div><button onclick="deskNav(&quot;import&quot;)">＋ Adicionar outra fazenda</button></section><section id="desk-team" hidden></section><section id="desk-import" hidden class="panel"><div class="columns"><button onclick="importMode(false)" class="gold">Fichas de IATF · Excel</button><button onclick="importMode(true)">Cadastro MultBovinos · 72 colunas</button></div><section id="iatfBox"></section><details id="herdImport"><summary>Cadastro MultBovinos · 72 colunas</summary><div id="waiting"></div><p>Escolha o JSON Reprogen de 72 colunas. Cada arquivo deve conter uma única fazenda. A importação requer internet.</p><input id="herdFile" type="file" accept=".json"><button class="primary" onclick="uploadHerd()">Revisar arquivo</button><div id="cloudMessage" class="notice"></div><div id="review"></div></details></section><section id="desk-sessions" hidden><p>Resultados das sessões enviadas pela equipe. Os filtros desta tela são independentes do cadastro.</p><div id="report" class="panel">Buscando sessões…</div></section></div></div>')
 deskNav(nativeCentral?'overview':'farms');startWa()
 showQueue();if(herdReview&&herdReview.owner===owner)drawReview()
 listHerds().catch(()=>{if(id===deskVersion&&$('study'))$('study').textContent='Não foi possível carregar as fazendas.'})
 let result=[],batch,stamp,stored=false,live=false
 try{
 if(navigator.onLine===false)throw Error()
 do{
 batch=await cloud('?tipo=eq.sessao&select=dados&order=criado.desc,envio.desc&limit=100&offset='+result.length)
 result.push(...batch.map(p=>p.dados))
 }while(batch.length===100)
 if(id!==deskVersion||userId()!==owner||!central)return
 stamp=new Date().toISOString();live=true
 try{await deskData('sessions',{result,stamp});stored=true}catch{}
 }catch{
 if(id!==deskVersion||userId()!==owner)return
 const saved=await deskData('sessions').catch(()=>null)
 if(saved){result=saved.result;stamp=saved.stamp;stored=true}
 }
 if(!central||id!==deskVersion||owner!==userId()||!$('report'))return
 if(!stamp){
 $('deskTime').textContent='Sessões indisponíveis'
 $('report').textContent='Conecte-se e toque em Atualizar para baixar as sessões.'
 return
 }
 $('deskTime').textContent=(live?'Sessões atualizadas':'Cópia local das sessões')+' · '+new Date(stamp).toLocaleString('pt-BR')+(stored?'':' · sem cópia offline')
 applySessions(result)
 $('report').innerHTML='<div class="columns"><label>Fazenda<select id="farmFilter" onchange="renderReport()"><option value="">Todas</option>'+[...new Set(packages.map(s=>s.farm))].map(v=>option(v,v)).join('')+'</select></label><label>Brinco, RFID ou lote<input type="search" id="term" oninput="renderReport()" placeholder="Buscar nos lançamentos"></label><label>Atividade<select id="activity112" onchange="renderReport()"><option value="">Todas</option>'+[...new Set(packages.filter(s=>!isRegistry(s)).flatMap(s=>s.ops))].map(v=>option(v,v)).join('')+'</select></label><label>Mês<input type="month" id="month112" onchange="renderReport()"></label></div><div id="totals"></div>'
 if(inspected)syncReportFarm(inspected.h.fazenda);else renderReport()
}
function syncReportFarm(name){
 const dropdown=$('farmFilter')
 if(dropdown.options&&![...dropdown.options].some(o=>o.value===name))dropdown.add(new Option(name,name))
 dropdown.value=name;renderReport()
}
function renderReport(){
 let farm=$('farmFilter').value,q=key($('term').value),n=0,p=0,v=0,issues=0,ia=0,ndg=0
 let items=packages.map((s,i)=>{
 if(farm&&farm!==s.farm||isRegistry(s))return ''
 if(s.correction)return '<details class="panel"><summary>Correção de pendência · '+esc(s.farm)+' · '+esc(s.correction.id)+'</summary>'+fact('Pendência',s.correction.kind)+fact('Responsável',s.team)+fact('Data da correção',s.start)+btn('Baixar registro de auditoria','saveSession('+i+')')+'</details>'
 const activity=$('activity112')?.value,month=$('month112')?.value
 if(activity&&!s.ops.includes(activity)||month&&!s.date.startsWith(month))return ''
 let data=s.records.filter(r=>!q||[r.id,r.rfid,r.local,r.loteIA,r.loteReprodutivo].some(t=>key(t).includes(q)))
 if(q&&!data.length&&!(s.pedidos||[]).some(x=>key(x.id).includes(q)))return ''
 let detail=data.map(r=>{
 if(s.ops.includes("IATF"))ia++;if(s.ops.some(x=>/^DG/.test(x)))ndg++;n++;let dg=r.values.Resultado||''
 if(dg.startsWith('1'))p++
 if(dg.startsWith('0'))v++
 if(r.issues.length)issues++
 return '<div class="panel">'+animalIdentity(r.id,r.rfid)+' · '+esc(r.loteIA||r.loteReprodutivo||r.local)+Object.entries(r.values).map(([a,b])=>fact(a,b)).join('')+(r.issues.length?'<p class="issue">Pendência · '+esc(r.issues.join(' · '))+'</p>':'')+(r.corrections?.length?'<details><summary>Correções · '+r.corrections.length+'</summary>'+r.corrections.map(c=>fact(c.kind,c.team+' · '+c.time)).join('')+'</details>':'')+'</div>'
 }).join('')
 const asks=(s.pedidos||[]).filter(x=>!q||key(x.id).includes(q));issues+=asks.length
 detail=asks.map(x=>'<div class="panel"><b class="gold">'+esc(x.id)+'</b> · Pedido de edição<p class="issue">'+esc(x.texto)+'. O parto de '+esc(x.parto.split('-').reverse().join('/'))+' não entrou.</p></div>').join('')+detail
 const outcomes=data.map(r=>dgClass(r.values.Resultado)),positives=outcomes.filter(x=>x==='prenhe').length
 const result=s.ops.some(x=>/^DG/.test(x))?positives+' prenhes · '+data.filter(z=>/^0/.test(z.values.Resultado)).length+' vazias'+(s.ops.includes('D0')?' · '+data.filter(z=>hasD0(s,z)).length+' novos D0':''):s.ops.includes('IATF')?data.filter(r=>validBull(r.values.Touro)).length+' com touro':s.ops.includes('Parto')&&data.length?birthWords(birthCount(s,data)):exitWords(data.filter(z=>s.ops.includes('Morte')||isSold(s,z)).map(()=>({tipo:s.ops.includes('Morte')?'Morte':'Venda'}))).slice(0,-3)
 return '<details class="panel"><summary><b>'+esc(s.farm)+'</b> · '+esc(s.date)+' · '+data.length+' registros · '+esc(result)+'<br>'+esc(s.ops.join(' + '))+' · '+esc(s.team)+(s.base?'':' · Simulação')+'</summary><div class="dataList">'+saleFacts(s)+birthFacts(s)+destinoFacts(s)+detail+'</div>'+btn('Baixar sessão completa','saveSession('+i+')')+(isDiagnosis(s.ops)?btn('Excel · IATFs vinculadas ao DG','exportConcept('+i+',true,true)'):'')+(s.ops.includes('IATF')||s.records.some(z=>hasD0(s,z))?btn(isDiagnosis(s.ops)?'Excel · novos D0':'Excel Concept Plus · sessão completa','exportConcept('+i+',true)')+btn('Excel 2027 · conferir classificação','exportConcept2027('+i+',true)'):'')+'</details>'
 }).join('')
 $('totals').innerHTML='<div class="kpis">'+[['IATF lançadas',ia],['DG lançados',ndg],['Com pendência',issues],['A enviar · aparelho',queue().filter(s=>(!farm||s.farm===farm)).length]].map(([a,b])=>'<div class="panel"><small>'+a+'</small><b>'+num(b)+'</b></div>').join('')+'</div><h2>Prenhez entre DG conclusivos · '+(p+v?Math.round(100*p/(p+v))+'%':'—')+'</h2><div class="meter"><span style="width:'+100*p/(p+v||1)+'%"></span><i style="width:'+100*v/(p+v||1)+'%"></i></div><h2>Sessões recebidas</h2>'+(items||'<p>Nenhuma sessão encontrada. Encerre um manejo no Curral e sincronize usando esta conta.</p>')
}
function saveSession(i){let a=document.createElement('a');a.download='Reprogen_'+i+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(received[i]||packages[i])],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
async function boot(){
 if(!profile)return login()
 storeKey='rp.curral.'+userId()
 legacy=[]
 const startingMode=central
 if(!central){
 const current=allSessions().find(s=>!s.end)
 const selected=current?(current.base?current.farm:''):localStorage.getItem(storeKey+'.selected')
 try{
 const cache=selected===''?null:await herdCache(null,selected)||await herdCache()
 if(!profile||central)return
 if(cache&&(!selected||cache.dados[1][0][0]===selected)&&(!current||cache.envio===current.base))activate(cache)
 else if(selected===null||selected===undefined){
   if(navigator.onLine){chooseFarm();sendPending();return}
   else activate({envio:'',dados:db})
 }else if(selected){chooseFarm();return}
 else activate({envio:'',dados:db})
 }catch{if(current?.base||selected||navigator.onLine){chooseFarm();return}activate({envio:'',dados:db})}
 }
 if(profile&&startingMode===central){home();sendPending()}
}
function validateHerd(input){
 const [header,animals]=input,seen=new Set(),farm=animals[0][0]
 if(!Array.isArray(animals)||typeof farm!=='string'||!farm.trim()||farm.length>180||JSON.stringify(header)!==JSON.stringify(cols))throw Error()
 for(const row of animals){
 if(!Array.isArray(row)||row.length!==72||row[0]!==farm||!key(row[8])||row.some(x=>x!==null&&!['number','string'].includes(typeof x)))throw Error()
 for(const id of [row[8],row[4]]){
 if(id===null||id==='')continue
 if(typeof id!=='string'||!key(id)||seen.has(key(id)))throw Error()
 seen.add(key(id))
 }
 }
 return farm
}
function herdCache(data,farm){
 const owner=farm?[userId(),farm]:userId()
 return new Promise((resolve,reject)=>{
 const req=indexedDB.open('curral-1',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('bases')
 req.onerror=reject
 req.onsuccess=()=>{
 const d=req.result,t=d.transaction('bases',data?'readwrite':'readonly'),o=t.objectStore('bases')
 const job=data?o.put(data,owner):o.get(owner)
 t.oncomplete=()=>{d.close();resolve(job.result)}
 t.onabort=reject
 }
 })
}
// Histórico de consulta separado da fila de envios do aparelho.
function fieldCycles(farm,remote,sheets){
 // Todo manejo com animal ou cadastro vem junto: morte, venda, parto e peso lançados em outro aparelho ou pelo WhatsApp.
 const records=remote.filter(t=>t.farm===farm&&t.base&&t.end&&t.envio&&(t.ident?.length||t.records?.length))
 const imported=new Map(),seen=new Set(),conflicts=new Set(),recados=[]
 for(const row of sheets){
  const stamp=dayStamp(row.date)
  if(stamp==null||!key(row.id)||row.annotation)continue
  const date=new Date(stamp).toISOString().slice(0,10),ref='ficha:'+date,k=date+'|'+key(row.id)
  // Sem touro não houve inseminação. O DG anotado continua valendo para a vaca, sem origem conhecida:
  // quem já estava prenha segue prenha e continua avisando antes de um protocolo.
  if(!inseminadaNaFicha(row)&&!/^(MN|MC|REPASSE|MONTA NATURAL)$/.test(semAcento(row.bull))){recados.push({row,date,k});continue}
  if(seen.has(k)){conflicts.add(k);continue}
  seen.add(k)
  if(!imported.has(date))imported.set(date,{farm,envio:ref,base:'ficha',end:date,date,ops:['IATF'],records:[]})
  imported.get(date).records.push({id:row.id,loteIA:row.raw,importDG:row.dg,values:{Touro:row.bull,Inseminador:row.tech,ECC:row.ecc,Categoria:row.category}})
 }
 for(const t of imported.values()){
  const dup=z=>conflicts.has(t.date+'|'+key(z.id))
  if(t.records.some(dup))t.duplicadas=t.records.filter(dup).map(z=>z.id)
  t.records=t.records.filter(z=>!dup(z))
 }
 const avulsos=new Map()
 for(const {row,date,k} of recados){
  const dg=dgLeitura(row.dg)||(/^PRENH/.test(semAcento(row.bull))?'prenhe':'')
  if(seen.has(k)||!['prenhe','vazia'].includes(dg))continue
  seen.add(k)
  if(!avulsos.has(date))avulsos.set(date,{farm,envio:'ficha-dg:'+date,base:'ficha',end:date,date,ops:['DG 30–60'],records:[]})
  avulsos.get(date).records.push({id:row.id,iaRef:'unknown',loteIA:row.raw,values:{Resultado:dg==='prenhe'?'1 · Prenhe':'0 · Vazia'}})
 }
 return records.concat([...imported.values()],[...avulsos.values()])
}
async function prepareCycles(packet,farm,owner){
 const prior=packet.history||[],slot='iatf/'+farm
 const local=await deskData(slot).catch(()=>null)
 if(userId()!==owner)return
 const extra=await loadFichas(farm,owner,local)
 let remote=prior.filter(t=>t.base!=='ficha'),online=false
 if(navigator.onLine&&userId()===owner)try{
  let batch,all=[]
  do{
   batch=await cloud('?tipo=eq.sessao&select=dados&order=criado.desc,envio.desc&limit=100&offset='+all.length)
   if(userId()!==owner||!Array.isArray(batch))return
   all.push(...batch.map(x=>x.dados))
  }while(batch.length===100)
  remote=all;online=true
 }catch{}
 if(userId()!==owner)return
 packet.history=fieldCycles(farm,remote,extra.sheets)
 if(!extra.online&&!extra.sheets.length)packet.history.push(...prior.filter(t=>t.base==='ficha'))
 packet.historyStamp=online&&extra.online?new Date().toISOString():null
}

function somenteConsulta(){
 const conta=userId(),titular=activeHerd?.titular
 return Boolean(conta&&titular&&titular!==conta)
}
function consultationNotice(){
 return somenteConsulta()?'<p class="panel gold" role="status">Esta conta só consulta esta fazenda. O que for lançado fica guardado neste aparelho e não chega à nuvem.</p>':''
}
async function readHerdFields(envio,fields){
 // A rota da função curral-api aceita apenas a seleção original. A leitura REST já usada pelo app passa pelas mesmas permissões do usuário.
 if(new URL(RP.url).hostname!=='wvllsdbpujfzpnwincot.supabase.co')throw Error('Origem do rebanho indisponível')
 const [packet]=await teamCloud('rp_curral_pacotes?tipo=eq.rebanho&select='+fields+'&envio=eq.'+encodeURIComponent(envio))
 return packet
}
async function refreshHerdOwner(){
 const herd=activeHerd,owner=userId()
 if(central||!navigator.onLine||!owner||!herd?.envio||herd.titular||checkingHerdOwner===herd)return
 checkingHerdOwner=herd
 try{
  const data=await readHerdFields(herd.envio,'titular')
  if(herd!==activeHerd||owner!==userId()||central||!data?.titular)return
  herd.titular=data.titular
  if($('consultaAviso'))$('consultaAviso').innerHTML=consultationNotice()
  await herdCache(herd,herd.dados[1][0][0])
 }catch{}
 finally{if(checkingHerdOwner===herd)checkingHerdOwner=null}
}
function activate(packet){
 validateHerd(packet.dados)
 activeHerd=packet
 filters={};selection=[];matches=[];active=null;draft={};dirty=false
 farmHistory=packet.envio?(packet.history||[]).filter(t=>t.farm===packet.dados[1][0][0]):[]
 historyStatus=!packet.envio?'':packet.historyStamp?'Histórico baixado em '+new Date(packet.historyStamp).toLocaleString('pt-BR'):'Histórico parcial. Abra a fazenda com internet para atualizar.'
 activeBase=packet.envio;baseRows=rows=baseDoZero(packet.dados[1])
 sessions=allSessions().filter(inFarm)
 rebuild()
 guardarTotal(packet.dados[1][0][0],activeBase,rows.filter(alive).length)
 refreshHerdOwner()
}
// WhatsApp · quem pode lançar, em qual fazenda e o quê. O servidor confere este cadastro a cada mensagem.
const teamKinds=[['Parto','Parto'],['Morte','Morte'],['Venda','Venda'],['Aborto','Aborto'],['Pesagem','Peso']]
let team=[],teamFree=[],teamEdit=null,teamBusy=false
function phoneKey(v){const m=String(v||'').replace(/\D/g,'').match(/^(?:55)?([1-9]\d)9?([6-9]\d{7})$/);return m?'55'+m[1]+'9'+m[2]:''}
function phoneText(v){return String(v||'').replace(/^55(\d\d)(\d{5})(\d{4})$/,'($1) $2-$3')}
function wordList(a){return a.join(', ').replace(/, ([^,]*)$/,' e $1')}
// Entradas do WhatsApp: aviso em todas as telas, confirmação e recebimento.
const waKinds={Parto:'Parto',Morte:'Morte',Venda:'Venda',Aborto:'Aborto',Pesagem:'Peso'}
let waItems=[],waTab='in',waTimer=0,waSeen='',waReady=false,waLoading=false,waWork='',waNote=''
function teamRoot(){return waTab==='people'?$('waBody'):null}
function waOpen(x){return x.situacao==='aguarda'||x.situacao==='duvida'||x.situacao==='confirmada'&&!x.vista}
function waTitle(x){return x.evento?(waKinds[x.evento]||x.evento)+' · '+x.animais.join(', '):'Não entendi a mensagem'}
function waWhen(v){const d=new Date(v),same=d.toLocaleDateString('sv-SE')===localDay();return (same?'hoje':d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'}))+', '+d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}
function startWa(){
 loadWa()
 if(!waTimer&&typeof setInterval==='function')waTimer=setInterval(()=>{if(central&&profile&&!document.hidden)loadWa()},20000)
}
if(typeof document.addEventListener==='function')document.addEventListener('visibilitychange',()=>{if(waTimer&&!document.hidden)loadWa()})
async function loadWa(){
 const owner=userId()
 if(!central||!profile||waLoading||navigator.onLine===false)return
 waLoading=true
 try{
  const list=await teamCloud('rp_whatsapp_entradas?select=envio,fazenda,nome,origem,texto,resumo,evento,animais,situacao,confirmou,vista,criado,resolvido&situacao=neq.descartada&order=criado.desc&limit=80')
  if(owner!==userId()||!central||!$('waAlert'))return
  const mark=JSON.stringify(list),old=new Set(waItems.map(x=>x.envio)),fresh=waReady&&list.some(x=>!old.has(x.envio))
  waItems=list;waReady=true
  if(mark!==waSeen){waSeen=mark;paintWa();if(deskPage==='team'&&waTab==='in')drawWa()}
  if(fresh)navigator.vibrate?.(200)
  if(loadedSessions&&list.some(x=>x.situacao==='confirmada'&&!received.some(t=>t.envio===x.envio)))await newSessions(owner)
 }catch{if(deskPage==='team'&&waTab==='in'&&!waReady&&$('waBody'))$('waBody').innerHTML='<div class="notice">Não foi possível buscar as entradas. Esta tela precisa de internet.</div>'+btn('Tentar de novo','loadWa()')}
 finally{waLoading=false}
}
// Lançamento confirmado entra na Central sem precisar tocar em Atualizar dados.
async function newSessions(owner=userId()){
 const id=deskVersion,result=[];let batch
 do{batch=await cloud('?tipo=eq.sessao&select=dados&order=criado.desc,envio.desc&limit=100&offset='+result.length);result.push(...batch.map(p=>p.dados))}while(batch.length===100)
 if(id!==deskVersion||owner!==userId()||!central||!$('report'))return
 const stamp=new Date().toISOString();try{await deskData('sessions',{result,stamp})}catch{}
 if(id!==deskVersion||owner!==userId())return
 applySessions(result);$('deskTime').textContent='Sessões atualizadas · '+new Date(stamp).toLocaleString('pt-BR')
 if($('farmFilter'))renderReport()
}
function paintWa(){
 const open=waItems.filter(waOpen),n=open.length,ask=open.filter(x=>x.situacao==='aguarda').length,odd=open.filter(x=>x.situacao==='duvida').length,b=$('waBadge'),x=open[0]
 if(b){b.hidden=!n;b.textContent=n>99?'99+':n}
 if(typeof document.title==='string')document.title=(n?'('+n+') ':'')+'REPROGEN Central'
 if(!$('waAlert'))return
 $('waAlert').innerHTML=n&&deskPage!=='team'?btn(icon('chat')+'<span><b>'+num(n)+(n>1?' entradas novas':' entrada nova')+' pelo WhatsApp</b><small>'+esc([ask?num(ask)+' para confirmar':'',odd?num(odd)+' não entendida'+(odd>1?'s':''):''].filter(Boolean).join(' · ')||'Confirmada por quem mandou')+'</small><small>'+esc(waTitle(x)+' · '+x.nome+' · '+waWhen(x.criado))+'</small></span>'+icon('go'),"waTab='in';deskNav('team')",'waBar'):''
}
function waPage(){
 const n=waItems.filter(waOpen).length
 $('desk-team').innerHTML='<div class="waTabs" role="tablist">'+[['in','Entradas'+(n?' ('+n+')':'')],['people','Pessoas']].map(([k,t])=>'<button type="button" role="tab" id="waTab-'+k+'" aria-selected="'+(waTab===k)+'" onclick="waTab=&quot;'+k+'&quot;;waNote=&quot;&quot;;waPage()">'+t+'</button>').join('')+'</div><div id="waBody"></div>'
 if(waTab==='people')return openTeam()
 drawWa();loadWa()
}
function waCard(x){
 const i=waItems.indexOf(x),kind=x.evento||'Duvida',busy=waWork===x.envio,mine=x.situacao==='confirmada'
 return '<article class="panel waCard wa'+esc(kind)+'"><div class="waHead"><span class="waKind">'+esc(x.situacao==='duvida'&&x.evento?waKinds[x.evento]+' não aceito':waKinds[x.evento]||'Não entendi')+'</span><time>'+esc(waWhen(x.criado))+'</time></div>'+
 (x.evento?'<h2>'+esc(x.animais.join(', '))+'</h2>':'')+'<p class="waLines">'+esc(x.resumo).replace(/\n/g,'<br>')+'</p>'+
 '<blockquote>'+(x.origem==='audio'?'<small>Áudio</small>':'')+'“'+esc(x.texto)+'”</blockquote><p class="waWho"><b>'+esc(x.nome)+'</b> · '+esc(x.fazenda)+'</p>'+
 '<p class="waState'+(mine?' ok':x.situacao==='duvida'?' odd':'')+'">'+(mine?'✓ '+esc(x.confirmou||x.nome)+' confirmou. Já está no rebanho.':x.situacao==='aguarda'?'Falta confirmar. Ainda não entrou no rebanho.':x.evento?'Não entrou no rebanho. Corrija o cadastro ou fale com quem mandou.':'Nada foi gravado. Fale com quem mandou.')+'</p>'+
 '<div class="teamBtns">'+(busy?'<button disabled>Salvando…</button>':mine?btn('Recebido','waReceive('+i+')','primary')+btn('Ver animal','waAnimal('+i+')'):x.situacao==='aguarda'?btn('Confirmar','waResolve('+i+',&quot;confirmar&quot;)','primary')+btn('Descartar','waResolve('+i+',&quot;descartar&quot;)'):btn('Já resolvi','waResolve('+i+',&quot;descartar&quot;)','primary')+(x.evento?btn('Ver animal','waAnimal('+i+')'):''))+'</div></article>'
}
function drawWa(){
 const root=$('waBody')
 if(!root||waTab!=='in')return
 if($('waTab-in')){const n=waItems.filter(waOpen).length;$('waTab-in').textContent='Entradas'+(n?' ('+n+')':'')}
 if(!waReady){root.innerHTML='<p>Buscando entradas…</p>';return}
 const ask=waItems.filter(x=>x.situacao==='aguarda'),odd=waItems.filter(x=>x.situacao==='duvida'),fresh=waItems.filter(x=>x.situacao==='confirmada'&&!x.vista),old=waItems.filter(x=>x.situacao==='confirmada'&&x.vista)
 const part=(t,l,extra='')=>l.length?'<div class="waPart"><h2>'+t+' <span>'+num(l.length)+'</span></h2>'+extra+'</div><div class="teamList">'+l.map(waCard).join('')+'</div>':''
 root.innerHTML=(waNote?'<div class="notice" role="status">'+esc(waNote)+'</div>':'')+part('Para confirmar',ask)+part('Precisam de edição',odd.filter(x=>x.evento))+part('Não entendidas',odd.filter(x=>!x.evento))+part('Confirmadas agora',fresh,fresh.length>1?btn('Receber todas','waReceive(-1)','sp'):'')+
 (ask.length+odd.length+fresh.length?'':'<div class="panel waEmpty">'+icon('chat')+'<p><b>Nenhuma entrada nova.</b><br>O que chegar pelo WhatsApp aparece aqui sozinho.</p></div>')+
 (old.length?'<div class="waPart"><h2>Já recebidas <span>'+num(old.length)+'</span></h2></div><div class="panel waOld">'+old.map(x=>{const i=waItems.indexOf(x);return '<details><summary><b>'+esc(waTitle(x))+'</b><small>'+esc(x.nome+' · '+waWhen(x.criado))+'</small></summary><p>'+esc(x.fazenda)+'<br>'+esc(x.resumo).replace(/\n/g,'<br>')+'</p><p>“'+esc(x.texto)+'”</p><div class="teamBtns">'+btn('Ver animal','waAnimal('+i+')')+btn('Desfazer','waResolve('+i+',&quot;desfazer&quot;)')+'</div></details>'}).join('')+'</div>':'')
}
async function waAct(x,job,done){
 if(waWork)return
 waWork=x?.envio||'todas';waNote='';drawWa()
 try{await job();waNote=done}catch{waNote='Não foi salvo. Confira a internet e tente de novo.'}
 finally{waWork=''}
 waSeen='';drawWa();await loadWa();drawWa()
}
function waResolve(i,what){
 const x=waItems[i];if(!x)return
 if(what==='desfazer'&&!confirm('Desfazer '+waTitle(x)+'? O lançamento sai do rebanho.')||what==='descartar'&&x.situacao==='aguarda'&&!confirm('Descartar '+waTitle(x)+'? Não entra no rebanho.'))return
 return waAct(x,async()=>{
  const got=await teamCloud('rpc/rp_whatsapp_resolver','POST',{p_envio:x.envio,p_acao:what})
  if(got!=={confirmar:'confirmada',descartar:'descartada',desfazer:'desfeita'}[what])throw Error()
  if(what==='desfazer')await newSessions()
 },waTitle(x)+({confirmar:' confirmado. Já está no rebanho.',descartar:x.situacao==='duvida'?'. Marcado como resolvido.':' descartado.',desfazer:' desfeito.'})[what])
}
function waReceive(i){
 const list=i<0?waItems.filter(x=>x.situacao==='confirmada'&&!x.vista):[waItems[i]].filter(Boolean)
 if(list.length)return waAct(list.length===1?list[0]:null,async()=>{if(!(await teamCloud('rp_whatsapp_entradas?envio=in.('+list.map(x=>x.envio).join(',')+')','PATCH',{vista:true})).length)throw Error()},list.length>1?num(list.length)+' entradas recebidas.':waTitle(list[0])+' recebido.')
}
async function waAnimal(i){
 const x=waItems[i],t=received.find(t=>t.envio===x?.envio),tag=t?.records?.[0]?.id||x?.animais?.[0],farm=herdOptions.findIndex(h=>h.fazenda===x?.fazenda)
 if(!tag||farm<0)return
 if(inspected?.h.fazenda!==x.fazenda)await inspectFarm(farm)
 if(!inspected||!$('animalSearch'))return
 deskNav('find');$('animalSearch').value=tag;searchHerd();if(inspected.matches?.length)animalReport(0)
}
async function teamCloud(path,method='GET',body){
 const a=await currentSession()
 const r=await fetch('https://wvllsdbpujfzpnwincot.supabase.co/rest/v1/'+path,{method,headers:{apikey:'sb_publishable_uvVY-OzCaA-egEqYtObBqA_X8AarmrX',Authorization:'Bearer '+a.access_token,'Content-Type':'application/json',Prefer:'return=representation'},body:body?JSON.stringify(body):undefined,cache:'no-store',signal:AbortSignal.timeout(20000)})
 if(!r.ok||userId()!==a.user.id)throw Error()
 return r.json()
}
async function openTeam(note=''){
 const owner=userId(),root=teamRoot()
 if(!root)return
 if(!team.length&&!teamEdit)root.innerHTML='<p>Buscando cadastros…</p>'
 try{
  if(navigator.onLine===false)throw Error()
  const [people,free]=await Promise.all([teamCloud('rp_whatsapp_operadores?select=numero,nome,fazendas,pode,ativo&dono=is.false&order=nome.asc'),teamCloud('rp_whatsapp_fazendas?select=fazenda&order=fazenda.asc')])
  if(owner!==userId()||!teamRoot())return
  team=people;teamFree=free.map(x=>x.fazenda);drawTeam(note)
 }catch{if(owner===userId()&&teamRoot()&&!teamEdit)teamRoot().innerHTML='<div class="notice">Não foi possível buscar os cadastros. Esta tela precisa de internet.</div>'+btn('Tentar de novo','openTeam()')}
}
function drawTeam(note=''){
 if(teamEdit)return drawTeamForm()
 const list=team.filter(p=>p.ativo)
 if(!teamRoot())return
 teamRoot().innerHTML=(note?'<div class="notice" role="status">'+esc(note)+'</div>':'')+
 '<p>Quem está aqui lança por mensagem, direto na fazenda dele. Número sem cadastro não recebe resposta.</p>'+
 '<p class="teamFree"><b>'+(teamFree.length?'Já grava: '+esc(wordList(teamFree)):'Nenhuma fazenda grava ainda')+'.</b> As outras aceitam o cadastro, mas a gravação ainda não foi liberada.</p>'+
 btn('Cadastrar pessoa','editTeam(-1)','primary')+
 (list.length?'<div class="teamList">'+list.map(p=>{
  const wait=p.fazendas.filter(f=>!teamFree.includes(f)),i=team.indexOf(p)
  return '<div class="panel teamCard"><h2>'+esc(p.nome)+'</h2><p class="gold">'+esc(phoneText(p.numero))+'</p>'+fact(p.fazendas.length>1?'Fazendas':'Fazenda',wordList(p.fazendas))+fact('Pode lançar',p.pode.length===teamKinds.length?'Tudo':wordList(teamKinds.filter(([k])=>p.pode.includes(k)).map(([,t])=>t.toLowerCase())))+
  (wait.length?'<p class="teamWait">Ainda não grava'+(wait.length<p.fazendas.length?' na '+esc(wordList(wait)):'')+'</p>':'')+'<div class="teamBtns">'+btn('Editar','editTeam('+i+')')+btn('Remover','removeTeam('+i+')')+'</div></div>'
 }).join('')+'</div>':'<div class="panel"><p>Ninguém cadastrado ainda. O seu número já lança e não precisa entrar aqui.</p></div>')
}
function editTeam(i){
 const p=team[i]
 teamEdit=p?{old:p.numero,nome:p.nome,numero:phoneText(p.numero),fazendas:[...p.fazendas],pode:[...p.pode]}:{old:'',nome:'',numero:'',fazendas:[],pode:teamKinds.map(([k])=>k)}
 drawTeamForm()
}
function teamFarms(){return [...new Set([...herdOptions.map(h=>h.fazenda),...(teamEdit?.fazendas||[])])]}
function drawTeamForm(){
 const e=teamEdit,box=(id,label,on)=>'<label class="chk"><input type="checkbox" id="'+id+'"'+(on?' checked':'')+'><span>'+label+'</span></label>',farms=teamFarms()
 if(!teamRoot())return
 teamRoot().innerHTML='<section class="panel teamForm"><h2>'+(e.old?'Editar cadastro':'Cadastrar pessoa')+'</h2><label>Nome<input id="tmName" maxlength="60" autocomplete="off" value="'+esc(e.nome)+'"></label><label>WhatsApp com DDD<input id="tmPhone" type="tel" inputmode="tel" autocomplete="off" placeholder="91 98888-7777" value="'+esc(e.numero)+'"'+(e.old?' readonly':'')+'></label>'+
 (e.old?'<p>Para trocar o número, remova este cadastro e faça outro.</p>':'')+
 '<fieldset><legend>Fazenda</legend>'+(farms.map((f,i)=>box('tmF'+i,esc(f)+(teamFree.includes(f)?'':'<small> · ainda não grava</small>'),e.fazendas.includes(f))).join('')||'<p>Nenhuma fazenda na nuvem. Adicione em Importar.</p>')+'</fieldset>'+
 '<fieldset><legend>Pode lançar</legend><div class="chkRow">'+teamKinds.map(([k,t])=>box('tmK'+k,t,e.pode.includes(k))).join('')+'</div></fieldset>'+
 '<div class="notice" id="tmMsg" role="alert"></div><div class="teamBtns">'+btn('Salvar','saveTeam()','primary')+btn('Cancelar','teamEdit=null;drawTeam()')+'</div></section>'
}
async function saveTeam(){
 if(teamBusy||!teamEdit)return
 const e=teamEdit,say=t=>{if($('tmMsg'))$('tmMsg').textContent=t},nome=$('tmName').value.replace(/\s+/g,' ').trim(),numero=e.old||phoneKey($('tmPhone').value)
 const fazendas=teamFarms().filter((f,i)=>$('tmF'+i).checked),pode=teamKinds.map(([k])=>k).filter(k=>$('tmK'+k).checked)
 Object.assign(e,{nome,fazendas,pode});if(!e.old)e.numero=$('tmPhone').value
 if(!nome)return say('Informe o nome.')
 if(!numero)return say('Confira o WhatsApp. Use o DDD e o número, por exemplo 91 98888-7777.')
 if(!fazendas.length)return say('Escolha a fazenda.')
 if(!pode.length)return say('Marque o que a pessoa pode lançar.')
 const known=team.find(p=>p.numero===numero)
 if(!e.old&&known?.ativo)return say('Este número já está cadastrado como '+known.nome+'. Volte à lista e toque em Editar.')
 teamBusy=true;say('Salvando…')
 try{
  const data={nome,fazendas,pode,ativo:true},saved=known?await teamCloud('rp_whatsapp_operadores?numero=eq.'+numero+'&dono=is.false','PATCH',data):await teamCloud('rp_whatsapp_operadores','POST',{numero,...data})
  if(saved.length!==1)throw Error()
  if(teamEdit===e)teamEdit=null
  await openTeam(nome+(e.old?' atualizado.':' cadastrado. Peça para mandar a primeira mensagem.'))
 }catch{say('Não foi salvo. Confira a internet e tente de novo.')}
 finally{teamBusy=false}
}
async function removeTeam(i){
 const p=team[i]
 if(teamBusy||!p||!confirm('Remover '+p.nome+'? O número para de lançar na hora. O que já foi lançado continua guardado.'))return
 teamBusy=true
 try{
  if((await teamCloud('rp_whatsapp_operadores?numero=eq.'+p.numero+'&dono=is.false','PATCH',{ativo:false})).length!==1)throw Error()
  await openTeam(p.nome+' removido.')
 }catch{drawTeam('Não foi removido. Confira a internet e tente de novo.')}
 finally{teamBusy=false}
}
let herdReview=null,waiting=[],reviewBusy=false
async function pendingReviews(id=''){
 const a=await currentSession()
 const r=await fetch('https://wvllsdbpujfzpnwincot.supabase.co/rest/v1/rp_curral_revisoes?select=envio,fazenda'+(id?',pacote&envio=eq.'+encodeURIComponent(id):''),{headers:{apikey:'sb_publishable_uvVY-OzCaA-egEqYtObBqA_X8AarmrX',Authorization:'Bearer '+a.access_token},cache:'no-store',signal:AbortSignal.timeout(20000)})
 if(!r.ok||userId()!==a.user.id)throw Error()
 return r.json()
}
async function showQueue(){
 const target=$('waiting')
 if(!target||!profile||!central||!navigator.onLine||typeof fetch==='undefined')return
 try{
  const list=await pendingReviews()
  if(target!==$('waiting'))return
  waiting=list
  target.innerHTML=list.map((f,i)=>btn('<span>Revisar '+esc(f.fazenda)+'</span>'+icon('go'),'pullReview('+i+')','item')).join('')
  if($('nav-import'))$('nav-import').innerHTML=icon('up')+'Importar'+(list.length?' ('+list.length+')':'')
 }catch{target.textContent='Fila indisponível. Atualize a Central com internet.'}
}
async function pullReview(i){
 const item=waiting[i],owner=userId()
 if(reviewBusy||!item)return
 message('Carregando revisão…')
 try{
 const [packet]=await pendingReviews(item.envio)
 if(owner!==userId()||!central||!packet)throw Error()
 startReview(packet.pacote,item.envio)
 }catch{message('Não foi possível abrir. Atualize a fila.')}
}
async function uploadHerd(){
 const owner=userId()
 if(reviewBusy)return
 try{
 const data=JSON.parse(await $('herdFile').files[0].text())
 if(!Array.isArray(data)||data.length!==2)throw Error()
 if(owner!==userId()||!central)return
 const pending=waiting.findIndex(f=>key(f.fazenda)===key(data[1]?.[0]?.[0]))
 if(pending>=0)return pullReview(pending)
 startReview(data)
 }catch{message('Escolha um JSON da Central com as 72 colunas e ao menos um animal.')}
}
function startReview(data,envio=crypto.randomUUID()){
 const [header,animals,questions=[]]=data
 if(JSON.stringify(header)!==JSON.stringify(cols)||!Array.isArray(animals)||!animals.length||!Array.isArray(questions)||animals.some(r=>!Array.isArray(r)||r.length!==72||r.some(v=>v!=null&&!['string','number'].includes(typeof v))))throw Error()
 const farm=String(animals[0][0]||'').trim()
 if(!farm||farm.length>180)throw Error()
 const slot=storeKey+'.review.'+envio
 const saved=JSON.parse(localStorage.getItem(slot)||'null')
 herdReview={owner:userId(),envio,farm,slot,questions,animals,initial:questions.slice(),original:JSON.stringify(animals),done:[],removed:[],log:[]}
 if(saved&&saved.owner===userId())Object.assign(herdReview,saved)
 message('');drawReview()
}
function problems(d){
 const seen=new Map(),bad=new Map()
 function flag(i,msg){if(!bad.has(i))bad.set(i,[]);bad.get(i).push(msg)}
 d.animals.forEach((r,i)=>{
  if(d.removed.includes(i))return
  if(r[0]!==d.farm)flag(i,'Fazenda diferente de '+d.farm)
  if(!key(r[8])||typeof r[8]!=='string'||['SN','S/N','SEM NÚMERO','-'].includes(key(r[8])))flag(i,'Brinco ausente ou inválido')
  for(const k of [8,4]){
   if(k===4&&r[k]!=null&&r[k]!==''&&(!key(r[k])||typeof r[k]!=='string'))flag(i,'RFID inválido')
   const code=key(r[k]);if(!code)continue
   if(seen.has(code)){
    const j=seen.get(code)
    flag(i,code+' também na ficha '+(j+1));if(j!==i)flag(j,code+' também na ficha '+(i+1))
   }else seen.set(code,i)
  }
  if(historyFor(r,[]).some(p=>p.conflict))flag(i,'Pesos diferentes no mesmo dia')
  for(const k of [19,48,50,52])if(r[k+1]!=null&&r[k+1]!==''&&(!weightNumber(r[k+1])||dayStamp(r[k])==null))flag(i,'Conferir '+cols[k+1]+' e data')
 })
 return bad
}
const outstanding=d=>d.questions.map((q,i)=>i).filter(i=>!d.done.includes(i)&&!d.removed.includes(d.questions[i].row))
function saveReview(label){
 const {owner,animals,removed,done,log,slot,questions,previous}=herdReview
 log.push(label)
 try{localStorage.setItem(slot,JSON.stringify({owner,animals,removed,done,log,questions,previous}));message('Revisão salva neste dispositivo.')}catch{message('Sem espaço para salvar a revisão local. Mantenha a tela aberta.')}
 drawReview()
}
function drawReview(){
 const d=herdReview,root=$('review')
 if(!root||!d||d.owner!==userId())return
 const bad=problems(d),open=outstanding(d),n=d.animals.length-d.removed.length
 const qid=open[0],q=d.questions[qid]
 let body='<h3>'+esc(d.farm)+'</h3><p>'+n+' fichas · '+d.removed.length+' retiradas · '+open.length+' decisões pendentes · '+bad.size+' fichas com erro</p>'
 if(q){
  body+='<section class="panel"><small class="gold">REVISÃO '+(d.questions.length-open.length+1)+' DE '+d.questions.length+'</small><h3>'+esc(q.title)+'</h3><p>'+esc(q.info)+'</p>'+
  q.options.map((o,i)=>btn(esc(o.label),'decide('+qid+','+i+')','item')).join('')+'</section>'
 }else if(bad.size){
  body+='<p>Corrija os dados ou retire da importação apenas a ficha que não deve entrar.</p>'+[...bad].slice(0,12).map(([i,msg])=>editCard(i,msg.join(' · '))).join('')
 }else if(n){
  body+='<p>Conferência concluída. Conta de destino — '+esc(profile.user.email)+'</p>'+btn('Confirmar importação de '+n+' animais','commitReview()','primary')
 }else body+='<p>Nenhuma ficha restante.</p>'
 root.innerHTML=body+(d.log.length?'<details><summary>Decisões registradas ('+d.log.length+')</summary>'+d.log.map(t=>'<p>'+esc(t)+'</p>').join('')+'</details>'+btn('Recomeçar revisão','resetReview()'):'')
}
function editCard(i,msg){
 const r=herdReview.animals[i],fields=[8,4,0,19,20,48,49,50,51,52,53,61,65,67,59]
 return '<section class="panel"><h3>Ficha '+(i+1)+' · '+esc(r[8]||'Sem brinco')+'</h3><p>'+esc(msg)+'</p><p>'+esc(r[45]||r[59]||'')+'</p><div class="columns">'+fields.map(k=>'<label>'+esc(cols[k])+'<input id="fix'+i+'x'+k+'" value="'+esc(r[k]??'')+'"></label>').join('')+'</div><div class="sync">'+btn('Salvar correção','repair('+i+')','primary')+btn('Retirar ficha','omitRow('+i+')')+'</div></section>'
}
function repair(i){
 const d=herdReview,r=d.animals[i]
 for(const k of [8,4,0,19,20,48,49,50,51,52,53,61,65,67,59])r[k]=$('fix'+i+'x'+k).value.trim()||null
 saveReview('Ficha '+(i+1)+' revisada · '+(r[8]||'Sem brinco'))
}
function omitRow(i){
 if(!confirm('Retirar a ficha '+(i+1)+' desta importação? O arquivo de origem será mantido.'))return
 herdReview.removed.push(i);saveReview('Retirada a ficha '+(i+1)+' · '+(herdReview.animals[i][8]||'Sem brinco'))
}
function resetReview(){
 if(!confirm('Desfazer as decisões desta revisão?'))return
 const d=herdReview;localStorage.removeItem(d.slot);startReview([cols,JSON.parse(d.original),d.initial],d.envio)
}
function decide(qid,i){
 const d=herdReview,q=d.questions[qid],o=q.options[i],r=d.animals[q.row]
 if(d.done.includes(qid)||reviewBusy||outstanding(d)[0]!==qid)return
 if(o.action==='edit'){
  $('review').innerHTML=editCard(q.row,q.info).replace('repair('+q.row+')','repairDecision('+qid+')')+btn('Voltar','drawReview()');return
 }
 if(o.action==='remove'){
  if(!confirm('Retirar apenas este registro da importação?'))return
  d.removed.push(q.row)
 }
 if(o.action==='date'){
  for(const x of d.animals){
   if(x[61]===q.from)x[61]=o.date
   if(String(x[59]).startsWith(q.from.slice(0,5)))x[59]=o.date.slice(0,5)+x[59].slice(5)
   if(x[45])x[45]=x[45].replaceAll(q.from,o.date)
   if(x[6])x[6]=x[6].replace('Data de trabalho pela aba e cronograma. Coluna V indica 13/11.','Data conferida · '+o.date)
  }
 }
 if(o.action==='join'){
  const target=d.animals.find((x,j)=>j!==q.row&&!d.removed.includes(j)&&key(x[8])===key(o.tag))
  if(!target)return message('Ficha de destino não encontrada.')
  target[45]=[r[45],target[45]].filter(Boolean).join(' | ')
  if(!target[64]||dayStamp(target[64])>dayStamp(r[64])){target[62]=r[62];target[64]=r[64]}
  d.removed.push(q.row)
 }
 for(const [k,v] of Object.entries(o.set||{}))if(/^[0-9]+$/.test(k)&&Number(k)<72)r[k]=v
 d.done.push(qid);saveReview(q.title+' · '+o.label)
}
function repairDecision(qid){
 const q=herdReview.questions[qid],id=key($('fix'+q.row+'x8').value)
 if(!id||['SN','S/N','-'].includes(id))return message('Informe um brinco válido.')
 herdReview.done.push(qid);repair(q.row)
}
async function commitReview(){
 const d=herdReview
 if(!d||reviewBusy||!central||d.owner!==userId()||outstanding(d).length||problems(d).size)return
 const dados=[cols,d.animals.filter((_,i)=>!d.removed.includes(i))]
 if(!dados[1].length)return
 reviewBusy=true
 try{
 for(const row of dados[1])if(row[42])row[42]=reproductiveLot(row)
 const fazenda=validateHerd(dados)
 const queued=(await pendingReviews()).find(f=>key(f.fazenda)===key(fazenda))
 if(queued&&queued.envio!==d.envio)return message('Esta fazenda já tem uma revisão pendente. Abra a fila antes de continuar.')
 const existing=(await cloud('?select=envio,fazenda,animais,criado&order=fazenda.asc',undefined,'/rest/v1/rp_curral_fazendas')).find(h=>key(h.fazenda)===key(fazenda))
 if(d!==herdReview||d.owner!==userId()||!central)return
 if(existing&&existing.fazenda!==fazenda)return message('Já existe uma fazenda com grafia diferente. Use o nome exato: '+existing.fazenda)
 if(existing&&existing.envio!==d.previous){
  const [old]=await cloud('?tipo=eq.rebanho&select=envio,dados&envio=eq.'+existing.envio)
  if(d!==herdReview||d.owner!==userId()||!central)return
  if(!old||validateHerd(old.dados)!==fazenda)throw Error()
  const prior=new Map()
  for(const row of old.dados[1])for(const j of [4,8])if(key(row[j]))prior.set(key(row[j]),row)
  for(const [i,row] of d.animals.entries()){
   if(d.removed.includes(i))continue
   const tag=prior.get(key(row[8])),chip=prior.get(key(row[4]))
   const conflicts=[...new Set([tag,chip].filter(Boolean))].filter(r=>key(r[8])!==key(row[8])||r[4]&&key(r[4])!==key(row[4]))
   if(!conflicts.length)continue
   d.questions.push({row:i,title:'Cadastro anterior · '+row[8],info:'Anterior: '+conflicts.map(r=>r[8]+' / '+(r[4]||'sem RFID')).join(', ')+'. Novo: '+row[8]+' / '+(row[4]||'sem RFID'),options:[{label:'Confirmar identificação nova'},{label:'Corrigir ficha',action:'edit'},{label:'Retirar esta ficha',action:'remove'}]})
  }
  d.previous=existing.envio
  if(outstanding(d).length){saveReview('Conferência com a base ativa');return}
 }
 if(!confirm((existing?'A base ativa de '+existing.animais+' animais será substituída. ':'')+'Enviar '+dados[1].length+' animais de '+fazenda+' para '+profile.user.email+'?'))return
 message('Enviando…')
 if(existing){
  const geridas=await teamCloud('rpc/rp_inicio_geridas','POST',{}).catch(()=>[])
  if(d!==herdReview||d.owner!==userId()||!central)return
  if(Array.isArray(geridas)&&geridas.includes(fazenda))dados.push({anterior:existing.envio})
 }
 await cloud('',{tipo:'rebanho',fazenda,dados,envio:d.envio})
 localStorage.removeItem(d.slot)
 if(d===herdReview){herdReview=null;$('review').innerHTML='';$('herdFile').value='';message('Rebanho salvo. No Curral, abra Minhas fazendas.');showQueue();listHerds()}
 }catch{message('Envio não confirmado. Confira a conexão e tente novamente.')}
 finally{reviewBusy=false}
}
function allSessions(){return JSON.parse(localStorage.getItem(storeKey)||'[]')}
function inFarm(s){return activeBase?!!s.base&&s.farm===rows[0][0]:!s.base}
put=function(data){
 try{
 const others=allSessions().filter(s=>!inFarm(s))
 if(others.some(s=>!s.end))throw Error()
 localStorage.setItem(storeKey,JSON.stringify([...data,...others]))
 sessions=data;return true
 }catch{alert('Falha ao gravar. Confira o espaço disponível e se há manejo aberto em outra aba.');return false}
}
let herdOptions=[],loadNumber=0
function chooseFarm(){
 if(!leave())return
 if(!central&&activeBase)guardarTotal(rows[0][0],activeBase,rows.filter(alive).length)
 show('farms',pageHeading('Minhas fazendas','Escolha o rebanho para consultar ou iniciar o manejo.')+updatePanel()+
 '<section class="panel">'+inicioBotoes()+'<div id="inicioFazenda"></div><div id="herds">Buscando fazendas…</div><div id="cloudMessage" class="notice" role="status"></div></section>'+
 '<div class="sync">'+btn('Atualizar','chooseFarm()')+alternate+'</div>'+btn('Usar demonstração · 8 animais','selectHerd(-1)')+btn('Minha conta','account()'))
 listHerds()
}
function farmShelf(){return JSON.parse(localStorage.getItem(storeKey+'.farms')||'[]')}
async function listHerds(){
 const id=++loadNumber,owner=userId(),local=central?deskShelf():farmShelf()
 let online=false,result=[]
 try{
 if(navigator.onLine===false)throw Error()
 result=await cloud('?select=envio,fazenda,animais,criado&order=fazenda.asc',undefined,'/rest/v1/rp_curral_fazendas')
 online=true
 }catch{}
 if(id!==loadNumber||owner!==userId()||!$('herds'))return
 herdOptions=online?result:local
 if(central&&!nativeCentral){
  farmBoard={owner,online,only:false,cached:new Set(local.map(h=>h.envio))}
  renderFarmBoard()
 }else $('herds').innerHTML=(online?'':'<p>Sem conexão com a Central. Mostrando cópias locais.</p>')+
 (herdOptions.map((h,i)=>{
 const cached=local.find(x=>x.envio===h.envio)
 const label='<span><b>'+esc(h.fazenda)+'</b><p>'+animaisTexto(h)+' · '+(central?(cached?'Disponível offline':'Abrir e baixar'):cached?'No aparelho':'Baixar e abrir')+'</p></span>'+icon('go')
 return btn(label,(central?'inspectFarm(':'selectHerd(')+i+')','item')
 }).join('')||'<p>Nenhuma fazenda disponível. Importe um rebanho na Central ou atualize com internet.</p>')
 if(central){
 const preferred=herdOptions.findIndex(h=>h.fazenda===localStorage.getItem(storeKey+'.deskChoice'))
 if(herdOptions.length)await inspectFarm(preferred<0?0:preferred,!nativeCentral)
 else if($('study'))$('study').innerHTML='<p>Selecione Importar para adicionar a primeira fazenda ou atualize com internet.</p>'
 }
}
async function selectHerd(i){
 const owner=userId(),h=herdOptions[i],activeSession=allSessions().find(x=>!x.end)
 if(i!==-1&&!h)return
 if(activeSession&&(activeSession.base||'')!==(h?.envio||''))return alert('Encerre o manejo em '+activeSession.farm+' antes de trocar o rebanho.')
 const id=++loadNumber,root=$('herds')
 try{
 root.textContent='Abrindo rebanho…'
 let p={envio:'',dados:db}
 if(h){
 try{p=await herdCache(null,h.fazenda)}catch{p=null}
 if(p?.envio!==h.envio){
 root.textContent='Baixando '+h.fazenda+'…'
 try{p=await readHerdFields(h.envio,'envio,titular,dados')}catch{}
 // Preserve a descarga original se a leitura do titular estiver indisponível.
 if(p?.envio!==h.envio)[p]=await cloud('?tipo=eq.rebanho&select=envio,dados&envio=eq.'+h.envio)
 }
 if(!p||p.envio!==h.envio||validateHerd(p.dados)!==h.fazenda||p.dados[1].length!==h.animais)throw Error()
 if(userId()!==owner||id!==loadNumber||root!==$('herds'))return
 root.textContent='Atualizando histórico de IATF e diagnósticos…'
 try{await prepareCycles(p,h.fazenda,owner)}catch{p.historyStamp=null}
 if(userId()!==owner||id!==loadNumber||root!==$('herds'))return
 await herdCache(p,h.fazenda)
 localStorage.setItem(storeKey+'.farms',JSON.stringify([...farmShelf().filter(x=>x.fazenda!==h.fazenda),h]))
 }
 if(userId()!==owner||id!==loadNumber||root!==$('herds'))return
 localStorage.setItem(storeKey+'.selected',h?.fazenda||'')
 activate(p)
 if(central)location.hash='#curral'
 else home()
 }catch{root.innerHTML='<p>Falha ao abrir a base. Confira a rede e o espaço no aparelho.</p>'+btn('Tentar novamente','listHerds()')}
}
let inspected=null,reviewVersion=0,loadedSessions=false
function mergeFichas(previous,incoming){
 const id=e=>key(e.id)+'|'+e.date
 const stamp=e=>Date.parse(e.updated)||0
 const newest=new Map(),replacement=new Map()
 for(const e of previous)newest.set(id(e),Math.max(stamp(e),newest.get(id(e))||0))
 for(const e of incoming){
 const k=id(e)
 if(stamp(e)<(newest.get(k)||0))continue
 if(!replacement.has(k)||stamp(e)>newest.get(k))replacement.set(k,[])
 newest.set(k,stamp(e));replacement.get(k).push(e)
 }
 return previous.filter(e=>!replacement.has(id(e))).concat(...replacement.values())
}
async function sheetAPI(farm,owner,offset=0,upload=null){
 const a=await currentSession()
 if(a.user.id!==owner||owner!==userId())throw Error()
 const url='https://wvllsdbpujfzpnwincot.supabase.co/rest/v1/rp_central_fichas'+(upload?'':'?select=fazenda,fichas&fazenda=eq.'+encodeURIComponent(farm)+'&order=criado.asc,lote.asc&limit=10&offset='+offset)
 const r=await fetch(url,{method:upload?'POST':'GET',headers:{apikey:'sb_publishable_uvVY-OzCaA-egEqYtObBqA_X8AarmrX',Authorization:'Bearer '+a.access_token,'Content-Type':'application/json'},cache:'no-store',signal:AbortSignal.timeout(30000),body:upload?JSON.stringify({...upload,fazenda:farm}):undefined})
 if(!r.ok||userId()!==owner)throw Error()
 return upload?null:r.json()
}
async function loadFichas(farm,owner,local){
 let sheets=local?.sheets||[],offset=0,online=false,saved=true
 try{
 if(navigator.onLine===false)throw Error()
 let merged=sheets
 while(true){
 const batch=await sheetAPI(farm,owner,offset)
 if(!Array.isArray(batch)||owner!==userId())throw Error()
 for(const item of batch){
 if(item.fazenda!==farm||!Array.isArray(item.fichas))throw Error()
 merged=mergeFichas(merged,item.fichas)
 }
 offset+=batch.length
 if(batch.length<10)break
 }
 sheets=merged;online=true
 }catch{}
 const extra={...local,sheets}
 if(online&&offset&&userId()===owner){
 try{await deskData('iatf/'+farm,extra)}catch{saved=false}
 }
 return {...extra,online,iaStatus:(online?(offset?'Fichas da nuvem carregadas':'Sem fichas na nuvem'):'Nuvem indisponível · usando dados locais')+(saved?'':' · sem cópia offline')}
}
function herdSummary(r){
 const missing=r.a.filter(e=>!e.r)
 const m=inspected,coverage=m.animals.filter(x=>x[61]).length,dg=m.animals.filter(x=>x[65]).length
 return '<div class="farm113"><strong>'+esc(m.h.fazenda)+'</strong> · '+num(m.animals.length-(m.gone?.size||0))+' animais no rebanho · '+exitWords([...(m.gone?.values()||[])])+num(coverage)+' com data de cobertura · '+num(dg)+' com último DG<br><span>'+esc(m.iaStatus||'Fichas locais')+' · '+num(r.a.length)+' inseminações no recorte</span>'+(missing.length?btn(num(missing.length)+' lançamentos sem brinco correspondente · Conferir',choice('Sem vínculo no cadastro',missing),'legend gold'):'')+foraPanel(m,r.season)+'</div>'
}
function roundView(r){
 const origin=new Set(r.a.filter(e=>e.round===1).map(e=>e.id))
 const groups=groupByKey(r.a.filter(e=>origin.has(e.id)),e=>e.round).sort(([x],[y])=>x-y)
 const seen=new Map()
 return '<h2>Evolução do lote original</h2><p>'+num(origin.size)+' fêmeas na primeira IATF do recorte. A barra mostra a prenhez acumulada sobre essa base fixa.</p>'+(groups.map(([n,a])=>{
 const m=metrics(a)
 for(const e of m.ok)seen.set(e.id,e)
 const total=[...seen.values()],label=n+'ª IATF'
 return '<button class="legend" onclick="'+choice(label,a)+'">'+label+' · '+num(a.length)+' serviços<b>'+esc(m.display)+'</b></button><button class="rr" style="--height:'+100*total.length/origin.size+'%;--bar:#74e0bf" onclick="'+choice('Prenhez até '+label,total)+'"><span>'+total.length+' prenhes'+(a.length>m.done.length?' · parcial':'')+'</span><i><u></u></i><strong>'+(seen.size||m.done.length?pct(total.length,origin.size):'—')+'</strong></button>'
 }).join('')||'<p>Selecione um recorte com a primeira IATF.</p>')
}
function monthlyView(r){
 const months=groupByKey(r.a,e=>e.date.slice(0,7))
 const max=Math.max(1,...months.map(([,a])=>a.length))
 return '<h2>Inseminações por mês</h2>'+months.map(([ym,a])=>{
 const name=ym.split('-').reverse().join('/')
 return '<button class="rr" style="--height:'+100*a.length/max+'%;--bar:#5ab8ff" onclick="'+choice('IATF em '+name,a)+'"><span>'+name+'<small>'+num(new Set(a.map(e=>e.id)).size)+' fêmeas</small></span><i><u></u></i><strong>'+num(a.length)+'</strong></button>'
 }).join('')
}
async function inspectFarm(i,background=false){
 const h=herdOptions[i],version=++reviewVersion,owner=userId(),root=$('study')
 if(!root||!h)return
 inspected=null
 if($('repro'))$('repro').innerHTML=''
 root.hidden=false;draftIA=null;if(deskPage==='import')renderImport()
 root.innerHTML='<p>Carregando cadastro…</p>'
 try{
 const slot='farm/'+h.fazenda
 let packet=await deskData(slot).catch(()=>null)
 if(packet?.envio!==h.envio)packet=await herdCache(null,h.fazenda).catch(()=>null)
 if(packet?.envio!==h.envio)[packet]=await cloud('?tipo=eq.rebanho&select=envio,dados&envio=eq.'+h.envio)
 if(!packet||packet.envio!==h.envio||validateHerd(packet.dados)!==h.fazenda)throw Error()
 if(!central||userId()!==owner||version!==reviewVersion||root!==$('study'))return
 let stored=false
 try{
 await deskData(slot,packet)
 if(userId()!==owner||version!==reviewVersion)return
 localStorage.setItem(storeKey+'.deskShelf',JSON.stringify([...deskShelf().filter(x=>x.fazenda!==h.fazenda),h]))
 localStorage.setItem(storeKey+'.deskChoice',h.fazenda)
 stored=true
 }catch{}
 if(!central||userId()!==owner||version!==reviewVersion||root!==$('study'))return
 const cachedIA=await deskData("iatf/"+h.fazenda).catch(()=>null)
 if(owner!==userId()||version!==reviewVersion||!central)return
 root.textContent='Carregando fichas de '+h.fazenda+'…'
 const extra=await loadFichas(h.fazenda,owner,cachedIA)
 if(owner!==userId()||version!==reviewVersion||!central)return
 for(const k of Object.keys(rpState))rpState[k]=null
 inspected={h,base:baseDoZero(packet.dados[1]),animals:baseDoZero(packet.dados[1]),focus:null,...extra};syncIdentity();draftIA=null;if(deskPage==="import")renderImport()
 herdDashboard()
 if($('deskFarm'))$('deskFarm').textContent='REPROGEN CENTRAL · '+displayedVersion()
 if($('deskSaved'))$('deskSaved').textContent=stored?'Rebanho salvo neste dispositivo':'Rebanho sem cópia offline'
 if(farmBoard&&stored){farmBoard.cached.add(h.envio);renderFarmBoard()}
 if(!background&&deskPage==='farms')deskNav('overview')
 
 }catch{
  if(version!==reviewVersion)return
  root.innerHTML='<p>Não foi possível abrir o cadastro. Verifique a conexão e selecione a fazenda novamente.</p>'
  if(!background&&deskPage==='farms'&&farmBoard&&owner===userId())alert('Não foi possível abrir esta fazenda. Confira a conexão.')
 }
}
// Aplica no rebanho aberto as trocas feitas no Curral. A base importada continua intacta.
function syncIdentity(){
 const m=inspected
 if(!m?.base)return
 const mine=t=>!!t.base&&t.farm===m.h.fazenda
 m.plan=identityPlan(m.base,received.filter(mine).flatMap(t=>t.ident||[]))
 m.animals=m.plan.rows;m.hist=null
 packages=applyCorrections(received.map(t=>mine(t)?followAnimals(t,m.plan):t))
 m.gone=exitsOf(m.plan,packages.filter(mine))
 if(loadedSessions){guardarTotal(m.h.fazenda,m.h.envio,m.animals.length-m.gone.size);if(deskPage==='farms')renderFarmBoard()}
 drawIdentity()
}
const identKept=()=>JSON.parse(localStorage.getItem(storeKey+'.identKept')||'[]')
function keepIdentity(i){
 const e=inspected.plan.events[i]
 localStorage.setItem(storeKey+'.identKept',JSON.stringify([...identKept(),e.uid]));drawIdentity()
}
function drawIdentity(){
 const root=$('identPanel'),m=inspected
 if(!root||!m?.plan)return
 const {events,status}=m.plan,by=k=>events.filter(e=>status.get(e.uid)===k),fresh=by('novo'),kept=identKept(),bad=by('conflito').filter(e=>!kept.includes(e.uid))
 const total=[['Animais com chip',m.animals.filter(r=>r[4]).length],['Sem chip',m.animals.filter(r=>!r[4]).length],['A incluir na base',fresh.length],['Para conferir',bad.length]]
 const card=e=>'<div class="fact row"><span>'+esc(e.date.split('-').reverse().join('/')+' · '+e.team+' · '+e.motivo)+'</span><b>'+esc(identText(e))+'</b></div>'+(bad.includes(e)?btn('Manter como está hoje','keepIdentity('+events.indexOf(e)+')','sp'):'')
 const list=(title,a,note)=>a.length?'<section class="panel"><h3>'+title+' · '+num(a.length)+'</h3>'+(note?'<p>'+note+'</p>':'')+a.slice().reverse().map(card).join('')+'</section>':''
 root.innerHTML='<details class="panel"'+(root.querySelector?.('details')?.open?' open':'')+'><summary>Atualizações de cadastro · '+num(fresh.length)+' a incluir'+(bad.length?' · '+num(bad.length)+' para conferir':'')+'</summary><div class="kpis">'+total.map(([a,b])=>'<div class="panel"><small>'+a+'</small><b>'+num(b)+'</b></div>').join('')+'</div>'+
 list('Para conferir',bad,'Outro aparelho já tinha trocado este animal, ou o número ou chip já tem dono. Estas trocas não valeram. Se o certo for a troca nova, refaça em Editar cadastro. Se não, mantenha como está.')+
 (fresh.length?btn('Revisar e incluir na base oficial','publishIdentity()','primary'):'')+
 list('A incluir na base oficial',fresh,'Já valem no Curral e nesta Central.')+list('Já está na base oficial',by('base'))+
 (events.length?'':'<p>Nenhuma atualização. Abra a ficha de um animal, aqui ou no Curral, e toque em Editar cadastro.</p>')+'</details>'
}
function publishIdentity(){
 const m=inspected
 if(!m?.plan)return
 deskNav('import');importMode(true)
 startReview([cols,m.animals.map(r=>r.slice())])
 $('review').scrollIntoView?.()
}
function herdDashboard(){
 const {h,animals}=inspected
 if(!inspected.hist)indexWeights(inspected)
 inspected.latest=new Map(rpModel(inspected).events.map(e=>[e.id,e]))
 const menus=[[21,'Localidade'],[1,'Sexo'],[43,'Lote alimentar']].map(([k,label])=>{
 const values=[...new Set(animals.map(r=>value(r,k)).filter(Boolean))].sort((a,b)=>String(a).localeCompare(String(b),'pt-BR',{numeric:true}))
 return '<label>'+label+'<select id="db'+k+'" onchange="filterHerd()">'+option('','Todos')+values.map(v=>option(v,v)).join('')+'</select></label>'
 }).join('')
 $('study').hidden=deskPage==='overview'
 $('study').innerHTML='<section class="panel" id="perfBody"><small class="gold">CADASTRO IMPORTADO · '+new Date(h.criado).toLocaleDateString('pt-BR')+'</small><h2>'+esc(h.fazenda)+'</h2><div class="dbfilters">'+menus+'</div><label class="sp">Pesagens válidas · cadastro e Curral<select id="measurements" onchange="filterHerd()"><option value="">Todas</option><option value="2">Com evolução · 2 ou mais datas</option><option value="1">Uma data · precisa de outra pesagem</option><option value="0">Sem peso válido com data</option></select></label><div class="sync"><b>Indicadores do cadastro</b>'+btn('Limpar filtros','herdDashboard()')+'</div><div id="herdStats"></div><div id="lotWeight"></div><div id="weightGroups"></div></section><section class="panel" id="findBody"><h2 id="searchTitle">Consulta individual</h2><label>Brinco, nome ou RFID<input type="search" id="animalSearch" placeholder="Digite a identificação" oninput="searchHerd()"></label><div class="dbfilters"><label>Sexo<select id="findSex" onchange="searchHerd()">'+option('','Todos')+option('FÊMEA','Fêmeas')+option('MACHO','Machos')+'</select></label><label>Situação reprodutiva<select id="findRepro" onchange="searchHerd()">'+option('','Todas')+reproOptions().map(x=>option(x,x)).join('')+'</select></label><label>Finalidade<select id="findPurpose" onchange="searchHerd()">'+option('','Todas')+['Reprodução','Recria','Engorda'].map(x=>option(x,x)).join('')+'</select></label><label>Chip<select id="findChip" onchange="searchHerd()">'+option('','Todos')+option('sim','Com chip')+option('nao','Sem chip')+'</select></label></div><div id="herdList"></div><div id="animalFile"></div><div id="identPanel"></div></section>'
 if($('farmFilter')&&$('totals'))syncReportFarm(h.fazenda)
 filterHerd()
 reproPanel()
 drawIdentity()
}
function countField(arr,k){
 const out=new Map()
 for(const r of arr){const x=value(r,k);out.set(x,(out.get(x)||0)+1)}
 return [...out].sort((a,b)=>b[1]-a[1])
}
function bars(arr,k,title){
 const values=countField(arr,k).slice(0,5)
 return '<section class="groupBars"><h3>'+title+'</h3>'+values.map(([name,n],idx)=>'<button onclick="pickBar('+k+','+idx+')"><span>'+esc(name)+'</span><strong>'+num(n)+'</strong><i style="width:'+100*n/values[0][1]+'%"></i></button>').join('')+'</section>'
}
function pickBar(k,idx){$('db'+k).value=countField(inspected.filtered,k)[idx][0];filterHerd()}
function filterHerd(){
 const model=inspected,selected=[1,21,43].map(k=>[k,$('db'+k).value])
 model.focus=null;$('animalFile').innerHTML=''
 const howMany=$('measurements').value
 const arr=model.filtered=model.animals.filter((r,i)=>alive(r)&&(!howMany||String(model.weightClass[i])===howMany)&&selected.every(([k,v])=>!v||String(value(r,k))===v))
 renderLot();searchHerd()
}
function searchHerd(){
 const model=inspected,q=key($('animalSearch').value),arr=model.animals
 model.focus=null;$('animalFile').innerHTML=''
 const old=q&&model.plan?.former.get(isChip(q)?chipKey(q):q),was=old&&arr[old.j]
 const sex=$('findSex')?.value,rp=$('findRepro')?.value,purpose=$('findPurpose')?.value,chip=$('findChip')?.value,idx=rp?reproIndex(arr,fieldCycles(model.h.fazenda,packages,model.sheets||[]),localDay()):null
 const matches=arr.filter(r=>(!sex||key(r[1])===sex)&&(!rp||reproFilter(idx.get(r),rp))&&(!purpose||animalPurpose(r)===purpose)&&(!chip||(chip==='sim')===!!r[4])&&(!q||r===was||[seekId(r),r[4],r[38]].some(x=>key(x).includes(q))||isChip(q)&&chipKey(r[4])===chipKey(q)))
 const exact=q&&(matches.find(r=>key(r[8])===q||r[4]&&chipKey(r[4])===chipKey(q))||(matches.includes(was)?was:null))
 if(exact)matches.unshift(...matches.splice(matches.indexOf(exact),1))
 model.matches=matches
 model.limit=12
 drawAnimals()
 if(exact)animalReport(0,false)
}
function drawAnimals(){
 const {matches,limit}=inspected,typed=$('animalSearch').value.trim()
 if(!matches.length&&typed&&inspected.plan){$('herdList').innerHTML=inspected.animals.some(r=>key(r[8])===key(typed))?'<p>Animal encontrado fora dos filtros. Limpe os filtros para consultar.</p>':unknownBox(typed);return}
 $('herdList').innerHTML='<p>'+num(matches.length)+' encontrados</p><div class="animalRows">'+matches.slice(0,limit).map((r,i)=>btn(animalIdentity(r[8],r[4])+'<span>'+esc([r[38],r[1],r[14],rowInfo(r)].filter(Boolean).join(' · '))+'</span>'+icon('go'),'animalReport('+i+')','item')).join('')+'</div>'+(matches.length>limit?btn('Mostrar mais','inspected.limit+=24;drawAnimals()'):'')
}
function weightNumber(n){
 const w=Number(String(n).replace(',','.'))
 return Number.isFinite(w)&&w>0?w:null
}
function dayStamp(v){
 const str=String(v||'').trim(),iso=str.includes('/')?str.split('/').reverse().join('-'):str
 if(!/^\d{4}-\d\d-\d\d$/.test(iso))return null
 const d=Date.parse(iso+'T00:00:00Z')
 return Number.isFinite(d)&&new Date(d).toISOString().slice(0,10)===iso?d:null
}
function brDay(d){return new Date(d).toISOString().slice(0,10).split('-').reverse().join('/')}
function historyFor(r,events){
 const daily=new Map()
 function add(date,w,label){
 const d=dayStamp(date),kg=weightNumber(w)
 if(d==null||!kg)return
 const prev=daily.get(d)
 daily.set(d,{d,kg,label,conflict:!!prev&&(prev.conflict||prev.kg!==kg)})
 }
 for(const k of [48,19,52,50])add(r[k],r[k+1],cols[k+1])
 for(const {s,z} of events)add(s.date,z.values['Peso (kg)'],'Curral')
 return [...daily.values()].sort((a,b)=>a.d-b.d)
}
function indexWeights(m){
 const byId=new Map()
 for(const s of packages){
  if(!s.base||s.farm!==m.h.fazenda)continue
  for(const z of s.records){
   if(!weightNumber(z.values?.['Peso (kg)']))continue
   const k=key(z.id)
   if(!byId.has(k))byId.set(k,[])
   byId.get(k).push({s,z})
  }
 }
 m.hist=new Map()
 m.weightClass=m.animals.map(r=>{
  const pts=historyFor(r,(byId.get(key(r[8]))||[]).filter(({z})=>!z.rfid||!r[4]||chipKey(z.rfid)===chipKey(r[4])))
  m.hist.set(r,pts)
  return Math.min(2,pts.filter(p=>!p.conflict).length)
 })
}
function lotSeries(m){
 const dates=new Map()
 let conflicts=0
 for(const r of m.filtered)for(const p of m.hist.get(r)){
  if(p.conflict){conflicts++;continue}
  if(!dates.has(p.d))dates.set(p.d,new Map())
  dates.get(p.d).set(r[8],p.kg)
 }
 const points=[...dates].sort(([a],[b])=>a-b).map(([d,weights])=>({d,weights,kg:[...weights.values()].reduce((a,b)=>a+b,0)/weights.size}))
 m.conflicts=conflicts
 return points
}
function comparison(a,b){
 const days=(b.d-a.d)/86400000
 let gain=0,n=0
 if(a.weights){
  for(const [id,w] of b.weights)if(a.weights.has(id)){n++;gain+=w-a.weights.get(id)}
 }else{gain=b.kg-a.kg;n=1}
 return n&&days>0?{n,days,delta:gain/n,gmd:gain/n/days}:null
}
function kgFmt(n,k=1){return n.toLocaleString('pt-BR',{minimumFractionDigits:k,maximumFractionDigits:k})}
function chartHtml(pts,lot,pos=pts.length-1,start=Math.max(0,pos-1),full=false){
 if(!pts.length)return '<p>Sem pesagens válidas com data para esta seleção.</p>'
 const p=pts[pos],first=pts[0],last=pts.at(-1),span=last.d-first.d
 const low=pts.reduce((a,x)=>Math.min(a,x.kg),Infinity),high=pts.reduce((a,x)=>Math.max(a,x.kg),0)
 const raw=Math.max((high-low)/4,1),base=10**Math.floor(Math.log10(raw))
 const step=base*[1,2,2.5,5,10].find(v=>v*base>=raw)
 const lo=Math.max(0,Math.floor((low-step*.25)/step)*step),hi=Math.ceil((high+step*.25)/step)*step
 const xy=pts.map(t=>[span?100*(t.d-first.d)/span:50,100*(hi-t.kg)/(hi-lo)])
 const line=xy.map(pair=>pair.join(',')).join(' '),[x,y]=xy[pos]
 const opt=(t,i,sel)=>'<option value="'+i+'" '+(i===sel?'selected':'')+'>'+brDay(t.d)+'</option>'
 const compare=pos?comparison(pts[start],p):null
 const metric=(name,val,unit,note)=>'<div><span>'+name+'</span><b aria-label="'+val+' '+unit+'">'+val+' <small>'+unit+'</small></b><span>'+note+'</span></div>'
 const title=lot?'Peso médio do lote':'Peso individual'
 const context=full?(lot?inspected.lotTitle:'Animal '+inspected.matches[inspected.focus][8]):title
 const pick=(to,from='undefined')=>'plotPick('+lot+','+to+','+from+','+full+')'
 const ticks=Array.from({length:Math.round((hi-lo)/step)+1},(_,i)=>'<div class="pesoGrid" style="top:'+100*i*step/(hi-lo)+'%"><span>'+kgFmt(hi-i*step,step%1?1:0)+'</span></div>').join('')
 const grad='fill'+(lot?'L':'A')+(full?'F':'')
 const mark=(k,sel)=>'<i data-point="'+k+'" class="pesoDot '+(sel?'active':pts.length>42?'dense':'')+'" style="left:'+xy[k][0]+'%;top:'+xy[k][1]+'%"></i>'
 const years=span>31536000000
 const axis=(span?[0,.5,1]:[.5]).map(n=>'<span class="pesoX '+(span&&n===.5?'mid':'')+'" style="left:'+100*n+'%;transform:translateX('+(-100*n)+'%)">'+brDay(first.d+Math.round(span*n/86400000)*86400000).slice(0,years?10:5)+'</span>').join('')
 return '<div class="pesoBox"><div class="pesoTop"><strong>'+esc(context)+' · '+brDay(p.d)+'</strong>'+
 (full?btn('Fechar ×','closePlot()'):btn('⛶  Tela cheia','expandPlot('+lot+','+pos+','+start+')'))+'</div>'+
 '<div class="pesoMetrics" aria-live="polite">'+metric(title,kgFmt(p.kg),'kg',lot?num(p.weights.size)+(p.weights.size===1?' animal pesado':' animais pesados'):esc(p.label||'Pesagem'))+
 metric('Ganho médio diário',compare?kgFmt(compare.gmd,3):'—',compare?'kg/dia':'',compare?compare.days+' dias':'Sem comparação')+
 metric(lot?'Variação média':'Variação',compare?(compare.delta>0?'+':'')+kgFmt(compare.delta):'—',compare?'kg':'',compare?(lot?num(compare.n)+' nas duas datas':'Desde '+brDay(pts[start].d)):'')+'</div>'+
 '<div class="pesoCanvas"><div class="pesoArea" role="img" aria-label="Pesagens em quilos. Use os controles abaixo para percorrer as datas." onclick="hitWeight(event,'+lot+','+full+')">'+ticks+axis+
 '<svg class="pesoLine" viewBox="0 0 100 100" preserveAspectRatio="none"><defs><linearGradient id="'+grad+'" x1="0" y1="0" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".24"/><stop offset="1" stop-color="currentColor" stop-opacity=".015"/></linearGradient></defs>'+
 (span?'<polygon points="0,100 '+line+' 100,100" fill="url(#'+grad+')"/><polyline points="'+line+'" vector-effect="non-scaling-stroke" stroke-width="3.5" stroke="currentColor" stroke-linejoin="round" fill="none"/>':'')+'</svg>'+
 '<i class="pesoMark" style="left:'+x+'%"></i>'+xy.map((_,i)=>i!==pos&&pts.length<500?mark(i,false):'').join('')+mark(pos,true)+
 '<span class="pesoHint '+(y<20?'below':'')+'" style="left:clamp(48px,'+x+'%,100% - 49px);top:'+y+'%">'+kgFmt(p.kg)+' kg</span></div></div>'+
 (span?'<div class="pesoControls"><button aria-label="Pesagem anterior" '+(!pos?'disabled':'')+' onclick="'+pick(pos-1)+'">‹</button>'+
 (pos?'<label>De<select onchange="'+pick(pos,'Number(this.value)')+'">'+pts.slice(0,pos).map((t,i)=>opt(t,i,start)).join('')+'</select></label>':'')+
 '<label>Até<select onchange="'+pick('Number(this.value)')+'">'+pts.map((t,i)=>opt(t,i,pos)).join('')+'</select></label>'+
 '<button aria-label="Próxima pesagem" '+(pos===pts.length-1?'disabled':'')+' onclick="'+pick(pos+1)+'">›</button></div>':'')+
 '<p class="pesoFoot">'+(!span?'É necessária outra data para calcular o ganho.':!pos?'Primeira pesagem. Avance para comparar.':!compare?'Sem animais em comum. Selecione outro intervalo.':'Toque no gráfico ou use as setas para percorrer as pesagens.')+'</p>'+
 (lot?'<details><summary>Animais pesados em '+brDay(p.d)+'</summary><div style="max-height:240px;overflow:auto">'+[...p.weights].map(([tag,w],i)=>btn(esc(tag)+' · '+kgFmt(w)+' kg',(full?'closePlot();':'')+'openWeighed('+pos+','+i+')','item')).join('')+'</div></details>':'')+'</div>'
}
function hitWeight(e,lot,full){
 const box=e.currentTarget.getBoundingClientRect(),pts=lot?inspected.lot:inspected.individual
 if(pts.length<2)return
 const x=e.clientX-box.left,y=e.clientY-box.top,span=pts.at(-1).d-pts[0].d
 const dots=e.currentTarget.querySelectorAll('.pesoDot')
 let best=Infinity,idx=0
 pts.forEach((p,i)=>{
  const dx=box.width*(p.d-pts[0].d)/span-x
  if(Math.abs(dx)<best){best=Math.abs(dx);idx=i}
 })
 let nearest=28
 for(const dot of dots){
  const dist=Math.hypot(dot.offsetLeft-x,dot.offsetTop-y)
  if(dist<nearest){nearest=dist;idx=Number(dot.dataset.point)}
 }
 plotPick(lot,idx,undefined,full)
}
function expandPlot(lot,pos,start){
 const panel=document.createElement('dialog')
 panel.className='pesoFull';panel.id='pesoFull';panel.setAttribute('aria-label','Desempenho em tela cheia')
 panel.onclose=()=>panel.remove()
 document.body.append(panel)
 plotPick(lot,pos,start,true)
 panel.showModal()
}
function closePlot(){const panel=$('pesoFull');if(panel?.open)panel.close()}
function openWeighed(pos,i){
 const tag=[...inspected.lot[pos].weights.keys()][i]
 deskNav('find');$('animalSearch').value=tag;searchHerd();animalReport(0)
}
function plotPick(lot,i,from,full=false){
 const points=lot?inspected.lot:inspected.individual
 if(!points[i])return
 const target=$(lot?'lotPlot':'animalPlot')
 if(full)$('pesoFull').innerHTML=chartHtml(points,lot,i,from,true)
 if(lot)weightSummary(i,from)
 target.innerHTML=chartHtml(points,lot,i,from)
}
function renderLot(){
 if(!inspected?.hist||!$('lotWeight'))return
 const m=inspected; m.lot=lotSeries(m);m.lotTitle=[21,1,43].map(k=>$('db'+k).value).filter(Boolean).join(' · ')||'Grupo filtrado'
 weightSummary(m.lot.length-1,m.lot.length-2)
 $('lotWeight').innerHTML='<section class="panel"><small class="gold">DESEMPENHO DO LOTE</small><h3>'+esc([21,1,43].map(k=>$('db'+k).value).filter(Boolean).join(' · ')||'Grupo filtrado')+' · '+num(m.filtered.length)+' animais</h3><div id="lotPlot">'+chartHtml(m.lot,true)+'</div><p>Média dos pesados em cada data. O ganho usa somente os mesmos animais nas duas datas. Agrupamento pelo lote do cadastro atual.'+(m.conflicts?' Pesagens divergentes excluídas (animal e data) — '+m.conflicts+'.':'')+(!loadedSessions?' Sessões do Curral ainda indisponíveis.':'')+'</p></section>'
}
function weightPerformance(points){
 const valid=points.filter(p=>!p.conflict)
 if(inspected)inspected.individual=valid
 return '<h3>Evolução do peso</h3><div id="animalPlot">'+chartHtml(valid,false)+'</div>'+points.map(p=>fact(brDay(p.d)+' · '+p.label,p.conflict?'Pesos divergentes · conferir':p.kg.toLocaleString('pt-BR')+' kg')).join('')
}
function animalReport(i,scroll=true){
 const r=inspected.matches[i],file=$('animalFile')
 inspected.focus=i
 const events=packages.filter(s=>s.base&&s.farm===r[0]).flatMap(s=>s.records.filter(z=>key(z.id)===key(r[8])&&(!z.rfid||!r[4]||chipKey(z.rfid)===chipKey(r[4]))).map(z=>({s,z}))).sort((a,b)=>a.s.date.localeCompare(b.s.date))
 const facts=keys=>keys.filter(k=>r[k]!=null&&r[k]!=='').map(k=>fact(cols[k],r[k])).join('')
 file.innerHTML='<article class="animalPaper"><div class="sync">'+btn('Voltar à busca','document.getElementById(&quot;animalSearch&quot;).focus()')+(inspected.plan?editButton(inspected.animals.indexOf(r)):'')+btn('Imprimir / Salvar PDF','window.print()','primary')+'</div><small class="gold">REPROGEN · '+esc(r[0])+'</small><h2 class="idVisual">'+esc(untagged(r[8])?nameAt(r):'Animal '+r[8])+'</h2>'+chipLine(r[4])+(untagged(r[8])?fact('Identificação automática',r[8]):'')+'<p>'+esc([r[38],r[1],r[14],r[13],lotLabel(r)].filter(Boolean).join(' · '))+'</p>'+(inspected.plan?flash()+goneBox(inspected.animals.indexOf(r))+pastBox(inspected.animals.indexOf(r)):'')+timeline(r)+'<div>'+weightPerformance(historyFor(r,events))+'</div><div class="columns"><div>'+facts([4,10,27,28,42,59])+'</div><div>'+facts([61,65,67,69,71])+'</div></div>'+'<h3>Manejos recebidos do Curral</h3>'+(events.slice().reverse().map(({s,z})=>'<section><b>'+esc(s.date.split('-').reverse().join('/'))+' · '+esc(s.ops.join(' + '))+'</b>'+Object.entries(z.values).filter(([,v])=>v).map(([k,v])=>fact(k,v)).join('')+'</section>').join('')||(loadedSessions?'<p>Sem sessões vinculadas a este animal.</p>':'<p>Sessões ainda não disponíveis. Confira a conexão antes de imprimir.</p>'))+
 [['Cadastro e genealogia',0,48],['Pesagens',48,55],['Sanidade',55,59],['Reprodução',59,72]].map(([t,a,b])=>'<details><summary>'+t+'</summary>'+facts(Array.from({length:b-a},(_,j)=>a+j))+'</details>').join('')+'<p>Cadastro importado em '+new Date(inspected.h.criado).toLocaleDateString('pt-BR')+' e lançamentos recebidos. O gráfico liga apenas as medições disponíveis.</p></article>'
 if(scroll)file.scrollIntoView({block:'start'})
}
/* Painel reprodutivo · Direção A (Noite e Ouro) · cadastro importado + manejos do Curral */
const rpState={lot42:'',lot59:'',season:null}
const rpColor={pendente:'#bbc5d1',prenhe:'#74e0bf',vazia:'#ff6b6b',descarte:'#b48cff',aguarda:'#ffb632',parida:'#5ab8ff',sem:'#5b6572'}
const rpName={pendente:'Pendentes',prenhe:'Prenhes',vazia:'Vazias',descarte:'Vazias para descarte',aguarda:'Aguardando DG',parida:'Paridas sem nova cobertura',sem:'Sem cobertura nem DG'}
const rpLines=['#ffb632','#5ab8ff','#b48cff','#74e0bf'],rpTxt='#f5f6f7',rpMut='#b0b9c4',rpGrid='#2a3139',rpBg='#12171c'
let rpTimer=null,rpLastWidth=0,rpFarm=''
function rpPct(a,b){return b>0?100*a/b:0}
function rpFmt(v,d=1){return v.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d})}
function rpPlain(v){return semAcento(v)}
// A leitura do DG e da inseminação fica em concepcao.js, a mesma para o Curral e a Central.
function dgClass(v){return dgLeitura(v)}
function rpSeason(d){
 if(d==null||!Number.isFinite(d)||d<0)return ''
 const t=new Date(d),y=t.getUTCFullYear(),s=t.getUTCMonth()>=6?y:y-1
 return s+'/'+String(s+1).slice(2)
}
function rpLot(r){return r[59]||reproductiveLot(r)||'Sem lote'}
function rpWindow(season){const y=+season.slice(0,4);return [Date.UTC(y,6,1),Date.UTC(y+1,6,1)-1]}
function rpCurral(m){
 const byId=new Map()
 for(const s of packages){
  if(!s.base||s.farm!==m.h.fazenda||dayStamp(s.date)==null)continue
  for(const z of s.records||[]){const k=key(z.id);if(!byId.has(k))byId.set(k,[]);byId.get(k).push({s,z})}
 }
 return byId
}
const DAY=86400000
const pct=(n,d)=>d?rpFmt(100*n/d)+'%':'—'
const groupByKey=(items,fn)=>{
 const groups=new Map()
 for(const item of items){const k=fn(item);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(item)}
 return [...groups]
}
function validBull(v){return !unknownBull(v)}
function rpEvents(m){
 const map=new Map(),diag=[],roster=new Map(m.animals.map(r=>[key(r[8]),r]))
 const add=e=>{
 const id=key(e.id),d=dayStamp(e.date),r=roster.get(id)
 if(!id||d==null||r?.[1]==='MACHO'&&e.source==='curral')return
 const k=id+'|'+d,old=map.get(k)||[]
 const time=Date.parse(e.updated)||0
 if(old.length&&old[0].source!==e.source&&old[0].time>time)return
 const a={...e,id,r,d,time,season:rpSeason(d),source:e.source||'excel',bull:key(e.bull),result:dgClass(e.dg),raw:e.raw||r?.[59]||'Sem lote'}
 if(old.length&&a.source==='excel'&&old[0].source==='excel'&&a.time===old[0].time)old.push(a)
 else map.set(k,[a])
 }
 for(const row of m.sheets||[])if(!row.annotation&&inseminadaNaFicha(row))add({...row,id:currentIdentity(m.plan,row.id,null,row.date||'').id,envio:'ficha:'+row.date,source:'excel'})
 for(const [id,items] of rpCurral(m)){
 for(const {s,z} of items){
 const v=z.values||{},updated=Date.parse(z.time)?z.time:Date.parse(s.end)?s.end:s.date
 if(s.ops.includes('IATF')&&!z.issues?.includes(reproReviewIssue)){
 const start=z.d0Ref&&items.find(a=>a.s.envio===z.d0Ref&&hasD0(a.s,a.z)&&a.s.date<=s.date&&cycleMatch(s,z,a.s,a.z))
 const d=start?.z?.values
 add({id,source:'curral',envio:s.envio,date:s.date,d0:start?.s?.date,bull:v.Touro,tech:v.Inseminador,ecc:d?.ECC||v.ECC,raw:d?.['Lote IATF']||z.loteIA,category:d?.Categoria,local:z.local,updated,dg:v.Resultado})
 }
 if(s.ops.some(x=>/^DG/.test(x)))diag.push({id,ref:z.iaRef,final:finalExam(s,z),d:dayStamp(s.date),updated,dg:v.Resultado})
 }}
 const events=[...map.values()].flat().filter(e=>! /^(MN|MC|REPASSE|MONTA NATURAL)$/.test(rpPlain(e.bull))).sort((a,b)=>a.d-b.d);for(const e of events)if(!validBull(e.bull))e.bull='TOURO NÃO INFORMADO'
 for(const q of diag.sort((a,b)=>a.d-b.d)){
 if(q.ref===''||q.ref==='natural'||q.ref==='unknown')continue
 if(q.dg==='Descarte'||q.dg==='SDG'&&q.ref)continue
 const matches=events.filter(x=>x.id===q.id&&x.d<=q.d&&(q.ref===undefined||x.envio===q.ref||q.ref==='ficha:'+x.date))
 if(q.ref&&matches.length!==1)continue
 const e=matches.at(-1)
 if(e&&q.ref){
 ;(e.exams??=[]).push({date:q.d,value:q.dg,final:q.final})
 e[q.final?'finalDG':'initialDG']={date:q.d,value:q.dg}
 if(e.finalDG&&!q.final)continue
 }
 if(e&&(q.ref||!e.result||Date.parse(q.updated)>=e.time)){e.dg=q.dg;e.result=dgClass(q.dg)||'pendente';e.dgDate=q.d;e.done=true}
 }
 const rounds=new Map()
 for(const [,batch] of groupByKey(events,e=>e.date)){
 for(const e of batch){
 const k=e.season+':'+e.id,prev=rounds.get(k)
 e.round=prev?.d===e.d?prev.round:(prev?.round||0)+1;rounds.set(k,e)
 e.due=e.d+30*DAY
 }}
 return fechaLevas(events)
}
// done são as inseminadas das levas com DG feito: SDG, faltou e reavaliar continuam na conta e aparecem em Pendências.
function metrics(a){
 const done=a.filter(e=>e.feita),ok=done.filter(e=>e.status==='prenhe')
 return {a,done,ok,rate:done.length?ok.length/done.length:null,display:done.length?pct(ok.length,done.length):a.some(e=>e.done)?'DG em andamento':a.length?'Aguardando DG em '+brDay(a[0].due).slice(0,5):'—'}
}
function rpModel(m,f=rpState){
 const events=classify(rpEvents(m),m),seasons=[...new Set(events.map(e=>e.season).concat(pregnancyList(m,'').map(e=>e.season).filter(Boolean)))].sort().reverse()
 const season=f.season??seasons[0]??'',base=events.filter(e=>!season||e.season===season)
 const a=base.filter(e=>['ret','cat','lot','bull','date','tech'].every(k=>!f[k]||e[k]===f[k]))
 const unique=groupByKey(a,e=>e.id).map(([,es])=>es.at(-1))
 const today=dayStamp(f.today||localDay()),wait=unique.filter(e=>!e.done&&!e.feita),pending=unique.filter(e=>!e.done&&(e.feita||e.due<=today))
 const pregnant=groupByKey(a.filter(e=>e.status==='prenhe'),e=>e.id).map(([,v])=>v.at(-1))
 return {events,seasons,season,base,a,unique,wait,pending,pregnant,first:metrics(a.filter(e=>e.round===1)),all:metrics(a),fertility:pct(pregnant.length,unique.length),partial:unique.some(e=>!e.done)}
}
let cuts=[],activeCut=null,viewKey='date'
const topics={date:'Por IATF',lot:'Por lote',bull:'Por touro',cat:'Por categoria',ret:'Por retiro',status:'Situação',month:'Por mês',round:'Por rodada',tech:'Por inseminador'}
const statusText=e=>({prenhe:'Prenhe',vazia:'Vazia',descarte:'Vazia · 0D',pendente:e.dg||'SDG',aguarda:'Aguardando DG'})[e.status]
function choice(label,a){
 cuts.push({label,a})
 return 'openDetail('+(cuts.length-1)+')'
}
function cards(rows){
 return '<div class="ind">'+rows.map(([label,v,note,fn])=>`<${fn?'button onclick="'+fn+'"':'section'}><small>${esc(label)}</small><b>${esc(v)}</b><span>${esc(note)}</span></${fn?'button':'section'}>`).join('')+'</div>'
}
function nextDG(a){const d=Math.min(...a.map(e=>e.due));return (d<=dayStamp(localDay())?'DG previsto desde ':'Próximo DG em ')+brDay(d)}
// Linhas das fichas que não são inseminação: ficam à vista para conferir, fora da conta.
function semInseminacao(m,season){
 return (m.sheets||[]).filter(e=>!e.annotation&&!inseminadaNaFicha(e)&&dayStamp(e.date)!=null&&(!season||rpSeason(dayStamp(e.date))===season)).map(e=>({id:key(e.id),d:dayStamp(e.date),motivo:touroVazio.test(bullCode(e.bull))?'Sem touro na ficha':key(e.bull),dg:key(e.dg)}))
}
function foraPanel(m,season){
 const a=semInseminacao(m,season).sort((x,y)=>x.d-y.d);if(!a.length)return ''
 return '<details><summary>Sem inseminação, fora da conta · '+num(a.length)+'</summary><p>Linhas das fichas sem touro ou com recado no lugar do touro. Se alguma foi inseminada, informe o touro em Importar.</p>'+groupByKey(a,e=>e.motivo).sort((x,y)=>y[1].length-x[1].length).map(([k,x])=>'<details><summary>'+esc(k)+' · '+num(x.length)+'</summary>'+x.map(e=>fact(e.id+' · '+brDay(e.d),e.dg||'—')).join('')+'</details>').join('')+'</details>'
}
function reproPanel(){
 if(!inspected||!$('repro'))return
 cuts=[];activeCut=null
 const r=rpModel(inspected),f=r.first
 inspected.latest=new Map(r.events.map(e=>[e.id,e]))
 $('farmPick').innerHTML=`<label>Fazenda<select onchange="inspectFarm(+this.value)">${herdOptions.map((h,i)=>option(String(i),h.fazenda,h.envio===inspected.h.envio?String(i):'-')).join('')}</select></label><label>Estação<select onchange="setSlice('season',this.value)">${r.seasons.map(s=>option(s,s,r.season)).join('')}${option('','Todas',r.season)}</select></label>`
 const stats=cards([
 ['Concepção 1ª IATF',f.done.length?f.display:'—',f.done.length?num(f.ok.length)+' prenhas de '+num(f.done.length)+' inseminadas':f.display,choice('1ª IATF',f.a)],
 ['Concepção geral',r.all.done.length?r.all.display:'—',r.all.done.length?num(r.all.ok.length)+' prenhas de '+num(r.all.done.length)+' inseminadas':r.all.display,choice('Todas as IATFs',r.a)],
 ['Taxa de prenhez por IA'+(r.partial?' · parcial':''),r.fertility,num(r.pregnant.length)+' de '+num(r.unique.length)+' fêmeas inseminadas',choice('Prenhez',r.pregnant)],
 ['Aguardando DG',num(r.wait.length),r.wait.length?nextDG(r.wait):'Sem DG previsto',choice('Aguardando DG',r.wait)],
 ['Pendências',num(r.pending.length),'SDG, reavaliar, faltou ou DG atrasado',choice('Pendências',r.pending)]])
 const mean=r.all.rate
 function chart(k){
 if(k==='month'||k==='round')return '<article class="plot112" id="chart-'+k+'">'+(k==='month'?monthlyView(r):roundView(r))+'</article>'
 if(!r.a.length)return '<article class="plot112" id="chart-'+k+'"><h2>'+topics[k]+'</h2><p>Sem IATF com touro no recorte.</p></article>'
 const groups=groupByKey(k==='status'?r.unique:r.a,e=>e[k])
 const title=k==='status'?'Situação das fêmeas':'Concepção '+topics[k].toLowerCase().replace('iatf','IATF')
 function row([label,a],ret=''){
 const m=metrics(a),date=k==='date',name=date?brDay(a[0].d).slice(0,5):label
 const ress=k==='lot'?new Set(a.filter(e=>e.ress&&r.base.some(x=>x.id===e.id&&x.d<e.d&&x.lot===e.lot)).map(e=>e.id)).size:0
 return `<button class="rr ${m.rate==null?'future':''}" style="--height:${100*(m.rate??.4)}%;--bar:${m.rate<mean?'#ff6b6b':'#5ab8ff'}" onclick="${choice([title,ret,name].filter(Boolean).join(' › '),a)}"><span>${esc(name)}${ress?'<em> +'+ress+' ressinc</em>':''}<small>${m.done.length?m.ok.length+'/'+m.done.length:num(a.length)+' IATF'}</small></span><i><u></u></i><strong>${m.rate==null?'DG em '+brDay(a[0].due).slice(0,5):m.display}</strong></button>`
 }
 let body=''
 if(k==='status'){
 let start=0,ring='',list=''
 for(const [name,a] of groups){
 const c=rpColor[name],fn=choice(rpName[name],a),w=a.length/r.unique.length*100
 ring+=`<circle cx="60" cy="60" r="45" fill="none" pathLength="100" stroke="${c}" stroke-width="16" stroke-dasharray="${w} 100" stroke-dashoffset="-${start}" onclick="${fn}"/>`
 start+=w
 list+=`<button class="legend" onclick="${fn}"><span style="color:${c}">●</span> ${rpName[name]} <b>${num(a.length)} · ${pct(a.length,r.unique.length)}</b></button>`
 }
 body=`<div class="donut"><div><svg viewBox="0 0 120 120">${ring}</svg><button onclick="${choice('Fêmeas',r.unique)}">${num(r.unique.length)}<small>fêmeas</small></button></div><section>${list}</section></div>`
 }else if(k==='lot'){
 body=groupByKey(r.a,e=>e.ret).map(([ret,a])=>`<details open><summary>${esc(ret)} · ${num(a.length)} IATF</summary>${groupByKey(a,e=>e.lot).map(x=>row(x,ret)).join('')}</details>`).join('')
 }else{
 if(k!=='date')groups.sort((a,b)=>(metrics(b[1]).rate??-1)-(metrics(a[1]).rate??-1))
 body='<div class="'+(k==='date'&&groups.length<=10?'vertical':'')+'">'+groups.map(x=>row(x)).join('')+'</div>'
 }
 return `<article class="plot112" id="chart-${k}" style="--mean:${mean==null?-10:100*mean}%"><h2>${title}</h2>${k==='status'?'':`<p>IATF com DG feito · média ${mean==null?'—':r.all.display} &nbsp; <span style="color:#5ab8ff">● Na média ou acima</span> &nbsp; <span style="color:#ff6b6b">● Abaixo</span></p>`}${body}</article>`
 }
 $('repro').classList?.remove('drill');$('repro').innerHTML='<div id="chip112"></div>'+herdSummary(r)+selectors(r)+(r.a.length?stats:'<p class="warn">Sem IATF com touro neste recorte. O cadastro continua disponível em Consultar animal e Desempenho.</p>')+pregnancyPanel(inspected,r.season)+destinoPanel(inspected)+`<div class="board"><div><div class="topics">${Object.entries(topics).map(([k,name])=>btn(name,'switchChart(&quot;'+k+'&quot;)')).join('')}</div>${['date','status','lot','bull','cat','ret','tech','month','round'].map(chart).join('')}</div><div id="detail112"><p>Toque em um indicador ou gráfico para ver os animais.</p></div></div>`
 switchChart(viewKey)
}
function switchChart(k){
 viewKey=k
 for(const [i,id] of Object.keys(topics).entries()){
 $('chart-'+id)?.classList?.toggle('active',id===k)
 document.querySelector('.topics')?.children?.[i]?.setAttribute('aria-pressed',id===k)
 }
}
function openDetail(i){
 const c=activeCut=cuts[i],a=c.a,m=metrics(a),avg=metrics(rpModel(inspected).base),change=m.rate==null||avg.rate==null?'—':((m.rate>=avg.rate?'+':'')+rpFmt(100*(m.rate-avg.rate))+' p.p.')
 const raw=[...new Set(a.map(e=>e.raw))]
 $('detail112').innerHTML=`<button class="chip" onclick="closeDetail()">Fechar ×</button><small>Visão geral › ${esc(c.label)}</small><h2>${esc(c.label.split(' › ').at(-1))}</h2><details><summary>Nomes nas fichas · ${raw.length}</summary>${raw.map(x=>'<p>'+esc(x)+'</p>').join('')}</details>
 ${cards([['Concepção',m.done.length?m.display:'—',m.done.length?m.ok.length+' de '+m.done.length:m.display],['Fazenda',avg.done.length?avg.display:'—',change+' em relação à média'],['Ressinc',new Set(a.filter(e=>e.ress).map(e=>e.id)).size,'Fêmeas'],['Sem DG concluído',a.filter(e=>!e.done||e.status==='pendente').length,'Aguardando ou pendentes']])}
 <label>Dividir por<select id="split" onchange="detailGroups()">${['bull','date','lot'].map(k=>option(k,dimensions[k],c.label.includes('por touro')?'date':'bull')).join('')}</select></label><div id="breakdown"></div>
 <h3>Animais</h3><div class="columns"><select aria-label="Situação" id="result112" onchange="detailRows()"><option>Todas</option><option>Prenhes</option><option>Vazias</option><option>Ressinc</option><option>Pendentes</option></select><input type="search" id="query112" placeholder="Buscar brinco" oninput="detailRows()"></div>
 <p class="exports"><button onclick="printCut()">Imprimir / PDF</button> <button class="primary" onclick="excelCut()">Exportar Excel</button></p><div id="rows112"></div>`
 $('repro').classList.add('drill')
 $('chip112').innerHTML=btn(esc(c.label)+' ×','closeDetail()','chip')
 detailGroups();detailRows()
 $('detail112').scrollTop=0;if(window.innerWidth<1200)window.scrollTo(0,0)
}
function closeDetail(){
 $('repro').classList.remove('drill');$('chip112').innerHTML='';$('detail112').innerHTML='<p>Escolha um recorte no gráfico.</p>';activeCut=null
}
function detailGroups(){
 const k=$('split').value
 $('breakdown').innerHTML=groupByKey(activeCut.a,e=>e[k]).map(([name,a])=>`<button class="legend" onclick="${choice(activeCut.label+' › '+name,a)}">${esc(name)} · ${a.length}<b>${metrics(a).display}</b></button>`).join('')
}
function detailRows(limit=30){
 const q=key($('query112').value),i=$('result112').selectedIndex
 const rows=activeCut.rows=activeCut.a.filter(e=>e.id.includes(q)&&[true,e.status==='prenhe',['vazia','descarte'].includes(e.status),e.ress,['aguarda','pendente','descarte'].includes(e.status)||e.status==='vazia'&&!inspected.latest.get(e.id)?.ress][i])
 $('rows112').innerHTML='<p>'+num(rows.length)+' registros · '+num(new Set(rows.map(e=>e.id)).size)+' fêmeas</p>'+rows.slice(0,limit).map((e,j)=>`<button class="animal112" onclick="cutAnimal(${j})"><div>${animalIdentity(e.id,e.r?.[4])}</div><span style="color:${rpColor[e.status]}">${esc(statusText(e))}</span><span>${esc(e.bull)}</span><span>ECC ${esc(e.ecc||'—')}</span><span>${esc(e.tech)} ›</span></button>`).join('')+(rows.length>limit?btn('Mostrar mais','detailRows('+(limit+50)+')'):'')
}
function cutAnimal(i){
 const e=activeCut.rows[i]
 if(!e.r){$('rows112').innerHTML=btn('Voltar','detailRows()')+'<h2 class="idVisual">'+esc(e.id)+'</h2>'+chipLine(undefined)+'<p>Sem cadastro MultBovinos vinculado</p>'+timeline([,,,,,,,,e.id]);return}
 deskNav('find');$('animalSearch').value=e.id;searchHerd();animalReport(inspected.matches.indexOf(e.r))
}
function exportData(){
 return [['Brinco','Situação','Touro','ECC','Inseminador','IATF','Retiro','Lote','Fazenda'],...activeCut.rows.map(e=>[e.id,statusText(e),e.bull,e.ecc,e.tech,brDay(e.d),e.ret,e.lot,inspected.h.fazenda])]
}
function printCut(){
 const page=document.createElement('article');page.id='print112'
 page.innerHTML='<h2>'+esc(inspected.h.fazenda)+' · '+esc(activeCut.label)+'</h2><table>'+exportData().map(row=>'<tr>'+row.slice(0,8).map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</table>'
 document.body.append(page)
 try{window.print()}finally{page.remove()}
}
// Arquivo XLSX sem dependências ou fórmulas. Todas as células são texto, inclusive brincos.
function excelBook(rows,sheetName="Animais"){
 const ns='http://schemas.openxmlformats.org/',doc=ns+'officeDocument/2006/relationships',main=ns+'spreadsheetml/2006/main'
 const rel=(kind,path)=>`<Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="rId1" Type="${doc}/${kind}" Target="${path}"/></Relationships>`
 const files={
 '[Content_Types].xml':`<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
 '_rels/.rels':rel('officeDocument','xl/workbook.xml'),
 'xl/workbook.xml':`<workbook xmlns="${main}" xmlns:r="${doc}"><sheets><sheet name="${esc(sheetName)}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
 'xl/_rels/workbook.xml.rels':rel('worksheet','worksheets/sheet1.xml'),
 'xl/worksheets/sheet1.xml':`<worksheet xmlns="${main}"><cols><col min="1" max="35" width="25" customWidth="1"/></cols><sheetData>${rows.map(r=>'<row>'+r.map(x=>'<c t="inlineStr"><is><t>'+esc(x).replace(/[\x00-\x08\x0b-\x1f]/g,'')+'</t></is></c>').join('')+'</row>').join('')}</sheetData></worksheet>`
 }
 const parts=[],directory=[],enc=new TextEncoder(),le=n=>[n&255,(n>>>8)&255],word=n=>[...le(n),...le(n>>>16)]
 let offset=0
 for(const [name,xml] of Object.entries(files)){
 const b=enc.encode(xml),path=enc.encode(name)
 let crc=-1
 for(const x of b){crc^=x;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
 const common=[20,0,0,0,0,0,0,0,33,0,...word(~crc),...word(b.length),...word(b.length),...le(path.length),0,0]
 const h=new Uint8Array([80,75,3,4,...common,...path])
 parts.push(h,b);directory.push(80,75,1,2,20,0,...common,...Array(10).fill(0),...word(offset),...path);offset+=h.length+b.length
 }
 const n=Object.keys(files).length
 return new Blob([...parts,new Uint8Array(directory),new Uint8Array([80,75,5,6,0,0,0,0,...le(n),...le(n),...word(directory.length),...word(offset),0,0])],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
}
function excelCut(){
 const a=document.createElement('a');a.download='Reprogen-Animais.xlsx';a.href=URL.createObjectURL(excelBook(exportData()));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function weightSummary(pos,start){
 const m=inspected,a=m.filtered,b=m.lot[pos],p=m.lot[start],g=p&&b&&comparison(p,b)
 function avg(rows){
 const w=rows.map(r=>m.hist.get(r).filter(x=>!x.conflict).at(-1)?.kg).filter(Boolean)
 return w.length?kgFmt(w.reduce((s,x)=>s+x,0)/w.length)+' kg':'—'
 }
 const n=g?.n||0
 $('herdStats').innerHTML=cards([['Peso médio',avg(a),'Último peso válido'],['GMD do lote',g?kgFmt(g.gmd,3):'—',p&&b&&p!==b?'kg/dia · '+brDay(p.d)+' a '+brDay(b.d)+' · '+(b.d-p.d)/DAY+' dias':'Duas datas necessárias'],['Animais',num(a.length),'Grupo filtrado'],['Pesados nas duas datas',num(n),'Mesmos brincos']])+(a.length&&n<a.length*.5?`<p class="warn">Pesagem incompleta. Só ${num(n)} de ${num(a.length)} animais com peso nas duas datas. O GMD pode não representar o lote.</p>`:'')
 m.groups=groupByKey(a,r=>JSON.stringify([value(r,21),value(r,43)]))
 $('weightGroups').innerHTML='<h2>Por localidade e lote</h2>'+m.groups.map(([key,rows],i)=>{
 const series=lotSeries({filtered:rows,hist:m.hist}),x=series.find(t=>t.d===p?.d),y=series.find(t=>t.d===b?.d),diff=x&&y&&comparison(x,y)
 return `<button class="legend" onclick="weightGroup(${i})">${esc(JSON.parse(key).join(' · '))}<b>${rows.length} animais · ${avg(rows)} · GMD ${diff?kgFmt(diff.gmd,3)+' kg/dia':'—'}</b></button>`
 }).join('')
}
function weightGroup(i){const [l,g]=JSON.parse(inspected.groups[i][0]);$('db21').value=l;$('db43').value=g;filterHerd();window.scrollTo(0,0)}
function exitWords(a){
 const d=a.filter(g=>g.tipo==='Morte').length,v=a.length-d
 return (d?num(d)+(d>1?' mortes':' morte')+' · ':'')+(v?num(v)+(v>1?' vendas':' venda')+' · ':'')
}
function rowInfo(r){
 const out=goneOf(r);if(out)return goneText(out)+(out.info?' · '+out.info:'')
 const e=inspected.latest?.get(key(r[8]))
 return e?[statusText(e),e.lot,e.bull].join(' · '):[r[65],lotLabel(r)].filter(Boolean).join(' · ')
}
// Controle de gestação separado da taxa de concepção de IATF.
function pregnancyList(m,season='',today=localDay()){
 const pool=fieldCycles(m.h.fazenda,packages,m.sheets||[]),byId=new Map(),children=new Map()
 for(const t of pool){
  const groups=new Map()
  for(const z of t.records||[]){const k=key(z.id);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(z)}
  for(const id of t.duplicadas||[]){const k=key(id);if(!groups.has(k))groups.set(k,[])}
  for(const [id,records] of groups){if(!byId.has(id))byId.set(id,[]);byId.get(id).push({...t,records})}
 }
 for(const c of m.animals)if(c[28]){const k=key(c[28]);if(!children.has(k))children.set(k,[]);children.get(k).push(c[10])}
 return m.animals.filter(r=>r[0]===m.h.fazenda&&/^F/.test(key(r[1]))&&!goneOf(r)).map(r=>{
  const g=resumoMatriz(r,byId.get(key(r[8]))||[],today,false,children.get(key(r[8]))||[])
  return {r,g,season:rpSeason(g.concepcao),origin:g.origem||'Origem desconhecida'}
 }).filter(({r,g,season:s})=>reproState(r,byId.get(key(r[8]))||[],today,children.get(key(r[8]))||[],g).status==='Prenha'&&(!season||!s||s===season))
}
function pregnancyPanel(m,season){
 const list=pregnancyList(m,season),types=['IA / IATF','Monta natural','Origem desconhecida']
 return '<section class="panel"><h2>Gestações em acompanhamento</h2>'+cards(types.map(x=>[x,num(list.filter(t=>t.origin===x).length),'Prenhas']))+
 '<details><summary>Previsão de partos · '+num(list.length)+' matrizes</summary>'+
 list.sort((a,b)=>(a.g.previsao??Infinity)-(b.g.previsao??Infinity)).map(({r,g,origin})=>animalIdentity(r[8],r[4])+fact(origin,[g.reprodutor||g.ia?.touro||'Touro não informado',g.previsao?'Parto previsto '+frDia(g.previsao):'Sem previsão',g.dias!=null?g.dias+' dias':'',g.previsao&&g.previsao-frStamp(localDay())<=30*DAY?'Conferir parto':''].filter(Boolean).join(' · '))).join('')+
 '</details><p>Estimativas não entram no índice de concepção de IATF.</p></section>'
}
// Destino das matrizes: decisão de manejo em vigor, sem mudar a situação reprodutiva nem os índices.
// O descarte reúne a vazia marcada para descarte e a descartada sem DG.
function destinoPanel(m){
 const list=destinoLista(m.animals.filter(r=>r[0]===m.h.fazenda),fieldCycles(m.h.fazenda,packages,m.sheets||[]),localDay())
 return list.length?'<section class="panel"><h2>Destino das matrizes</h2>'+cards(destinos.map(x=>{const a=list.filter(t=>t.destino===x),sem=a.filter(t=>t.semDG).length;return [x,num(a.length),sem?num(sem)+' sem DG':'Vazias no último diagnóstico']}))+
 destinos.map(x=>{const a=list.filter(t=>t.destino===x);return a.length?'<details><summary>'+x+' · '+num(a.length)+'</summary>'+a.map(t=>animalIdentity(t.r[8],t.r[4])+fact('Definido em '+frDia(t.d)+(t.semDG?' · sem DG':''),lotLabel(t.r))).join('')+'</details>':''}).join('')+'</section>':''
}
let gestation=290
function timeline(r){
 const pool=fieldCycles(r[0],packages,inspected.sheets||[])
 return reproSnapshot(r,pool,localDay(),!loadedSessions,inspected.animals.filter(c=>c[0]===r[0]&&c[28]&&key(c[28])===key(r[8])).map(c=>c[10]),true)
}
const aliasSeed='44 SET APART 0535 = 44 SET APART = SET APART\nEMINENTE FIV DA EAO = EMINENTE\n81085 FIV JMP = 81085'
const dimensions={ret:'Retiro',cat:'Categoria',lot:'Lote',bull:'Touro',date:'IATF',tech:'Inseminador'}
function aliases(s=aliasSeed){
 const map=new Map()
 for(const line of s.split('\n')){const a=line.split('=').map(key).filter(Boolean);for(const k of a)map.set(rpPlain(k),a.at(-1))}
 return map
}
function retreat(t){
 const short=rpPlain(t).split(' - ')[0].trim()
 const mapped={'D I':'Duro I','D II':'Duro II','DI':'Duro I','DII':'Duro II','CP':'Chão Preto','MD':'Modelo','VT':'Vitória'}[short]
 if(typeof mapped==='string')return mapped
 const n=rpPlain(t).match(/\b(CHAO PRETO|DURO II|DURO I|MODELO|VITORIA)\b/)
 return n?({'CHAO PRETO':'Chão Preto','VITORIA':'Vitória','MODELO':'Modelo','DURO I':'Duro I','DURO II':'Duro II'})[n[1]]:''
}
function normalizarLote(nome,aba='',ano='26',categoria='',local='',mesIA=12){
 const s=rpPlain(nome).replace(/\s+/g,' ').trim()
 const ress=/\b(?:RESS\w*|R22)\b/.test(s)||/ R(22)?$/.test(key(aba))
 const t=s+' '+rpPlain(categoria)
 const cat=/SOLTEIR/.test(t)?(/PRIMIP/.test(t)?'Solteiras primíparas':'Solteiras'):/NOVILH/.test(t)?'Novilhas':/PRIMIP/.test(t)?'Primíparas':/PARIDA/.test(t)?'Paridas':'Outras'
 const m=s.match(/MES\s+(\d{1,2}(?: E \d{1,2})?)(?:\/(\d{2}))?/)
 // Mês de parto sem ano: se vem depois do mês da IATF, é do ano anterior.
 const month=m?m[1].padStart(2,'0')+'/'+(m[2]||(parseInt(m[1],10)>mesIA?String(+ano-1).padStart(2,'0'):ano)):''
 const ret=retreat(s)||retreat(local)||'Retiro não informado'
 const rotation=s.replace(/\b(?:RESS\w*|R22)\b/g,'').replace(/\b(?:RET(?:IRO)?\s+)?(?:CHAO PRETO|DURO II|DURO I|VITORIA|MODELO)\b/g,'').replace(/MES\s+\d{1,2}(?: E \d{1,2})?(?:\/\d{2})?/,'').replace(/\b(?:VACAS?|PARIDAS?|PRIMIPARAS?|SOLTEIRAS?|NOVILHAS?|ROT|E)\b/g,'').replace(/\bLOTE\b(?!\s+(?:[IVX]+|\d+)\b)/g,'').replace(/\s+/g,' ').replace(/^[\s.\-]+|[\s.\-]+$/g,'')
 const rot=rotation.toLowerCase().replace(/\b\w/g,x=>x.toUpperCase()).replace(/\b[IVX]+\b/gi,x=>x.toUpperCase()).replace(/Colonhao/g,'Colonhão')
 const lot=(cat==='Outras'?'':cat+(month?' '+month:'')+(rot?' · ':''))+rot||'Sem lote'
 return {ret,cat,lot,month,rotation,ress,chave:rpPlain(lot)}
}
function classify(events,m){
 const dict=aliases(m.aliases),first=new Map(),locais=new Map()
 // Sem retiro no nome da ficha, vale o retiro da maioria do lote. A localidade de cada vaca muda depois do DG
 // (lote das prenhas, lote das vazias) e separaria o resultado em 100% e 0%.
 for(const e of events){const k=e.date+'|'+e.raw,ret=retreat(e.local||e.r?.[21]);if(!locais.has(k))locais.set(k,new Map());const n=locais.get(k);n.set(ret,(n.get(ret)||0)+1)}
 for(const e of events){
 const maioria=[...locais.get(e.date+'|'+e.raw)].sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1))[0][0]
 const info=normalizarLote(e.raw,e.sheet,e.date.slice(2,4),e.category,maioria,+e.date.slice(5,7))
 Object.assign(e,info,{leva:retreat(e.raw)+'|'+info.chave});e.bull=dict.get(rpPlain(e.bull))||e.bull;e.tech=key(e.tech)||'Não informado'
 const id=e.season+'|'+e.id,origin=first.get(id)
 if(!origin)first.set(id,e)
 if(info.ress)e.round=Math.max(2,e.round)
 if(origin&&e.d>origin.d){e.ress=true;for(const k of ['lot','cat','ret','chave'])e[k]=origin[k]}
 }
 return fechaLevas(juntaTouros(events))
}
function setSlice(k,v){
 rpState[k]=v
 for(const k2 of Object.keys(dimensions).slice(Object.keys(dimensions).indexOf(k)+1))rpState[k2]=''
 reproPanel()
}
function selectors(r){
 let choices=r.base
 return '<div class="pickers">'+Object.entries(dimensions).map(([k,label])=>{
 const opts=[...new Set(choices.map(e=>e[k]))].sort()
 if(rpState[k])choices=choices.filter(e=>e[k]===rpState[k])
 return '<label>'+label+'<select onchange="setSlice(&quot;'+k+'&quot;,this.value)">'+option('','Todos')+opts.map(v=>option(v,k==='date'?brDay(dayStamp(v)):v,rpState[k])).join('')+'</select></label>'
 }).join('')+'</div>'+(r.a.some(e=>e.ret==='Retiro não informado')?'<p class="gold">Há lotes sem retiro ou localidade informada.</p>':'')
}

const geneticsSites=[['Alta Genetics','touros.altagenetics.com.br'],['ABS Pecplan','touros.abspecplan.com.br'],['Semex','semex.com.br']]
const conceptHeaders=["ANO", "ESTADO ", "MUNICIPIO", "RESPONSAVEL", "REGIONAL", "PROPRIEDADE", "LOTE IATF", "Nº DA MATRIZ (INDIVIDUAL)", "RAÇA", "CATEGORIA", "INDUÇÃO", "PROTOCOLO INDUÇÃO", "DATA OU MÊS DO PARTO", "1ª, 2ª OU 3ª IATF", "ECC", "CICLICIDADE D0", "DATA D0 (início)", "PROTOCOLO UTILIZADO", "FABRICANTE PROTOCOLO", "NÚMERO USO DISPOSITIVO", "DATA IA", "CIO", "GnRH IATF", "NOME TOURO", "COD TOURO", "RAÇA TOURO", "CENTRAL TOURO", "PARTIDA", "INSEMINADOR", "CICLICIDADE DG", "DATA DG 30 A 60D", "DG 30 a 60d", "DATA DG FINAL", "DG FINAL", "ORIGEM DA PRENHEZ FINAL"]
function conceptRows(s,history=sessions){
 const lines=Array.from({length:6},()=>[])
 lines.push(conceptHeaders)
 const candidates=history.filter(t=>t.farm===s.farm&&!!t.base===!!s.base)
 const byId=new Map()
 for(const t of candidates)for(const z of t.records){
  const k=key(z.id)
  if(!byId.has(k))byId.set(k,[])
  byId.get(k).push({t,z})
 }
 for(const r of s.records){
 const matches=(byId.get(key(r.id))||[]).filter(({t,z})=>cycleMatch(s,r,t,z))
 const fromD0=s.ops.includes('D0')
 if(fromD0&&!hasD0(s,r))continue
 const d0=fromD0?{t:s,z:r}:(r.d0Ref||undefined)&&matches.find(({t,z})=>t.envio===r.d0Ref&&hasD0(t,z)&&t.date<=s.date)
 const ia=fromD0?(s.envio||undefined)&&matches.find(({t,z})=>z.d0Ref===s.envio&&t.ops.includes('IATF')&&t.date>=s.date):{t:s,z:r}
 const d=d0?.z.values||{},svc=d0?.t.service||{},v=ia?.z.values||{},row=Array(35).fill('')
 row[0]=svc['Estação']|| (d0?.t.date||s.date).slice(0,4)
 row[1]=svc.Estado;row[2]=svc['Município'];row[3]=d0?.t.team||s.team;row[4]=svc.Regional
 row[5]=s.farm;row[6]=d['Lote IATF']||d0?.z.loteIA||r.loteIA||r.loteReprodutivo;row[7]=r.id
 row[8]=d['Raça']||r.matrizRaca;row[9]=d.Categoria
 row[10]=d['Indução'];row[11]=d['Protocolo de indução'];row[12]=d['Último parto']
 row[13]=[d['Ordem IATF'],d['Ressincronização']].filter(Boolean).join(' ')
 row[14]=d.ECC||v.ECC
 row[15]=({'Cíclica':'SIM','Anestro':'NAO'})[d.Ciclicidade]
 if(d0)row[16]=brDay(dayStamp(d0.t.date))
 row[17]=d.Protocolo;row[18]=d.Fabricante;row[19]=d['Uso do dispositivo']
 if(ia)row[20]=brDay(dayStamp(ia.t.date))
 row[21]=v.Cio;row[22]=v.GnRH;row[23]=v.Touro
 row[24]=v.bullReg;row[25]=v.bullBreed;row[26]=v.bullCenter
 row[27]=v.Partida;row[28]=v.Inseminador
 if(ia?.t.envio){
 const diagnoses=matches.filter(({t,z})=>z.iaRef===ia.t.envio&&t.date>=ia.t.date).sort((a,b)=>a.t.date.localeCompare(b.t.date))
 for(const {t,z} of diagnoses){
 const final=finalExam(t,z)
 if(!isDiagnosis(t.ops))continue
 const result=String(z.values.Resultado||'').match(/^[01]/)?.[0]
 if(!result)continue
 if(!final&&row[30])continue
 row[final?32:30]=brDay(dayStamp(t.date));row[final?33:31]=result
 row[29]=result==='0'?z.values['Ciclicidade DG']:''
 if(final)row[34]=result==='1'?z.values['Origem da prenhez']:''
 }}
 const line=row.map(v=>rpPlain(v??''));Object.defineProperty(line,'ressinc30Proof',{value:d['DG imediato ressinc']==='SIM'&&ressincInterval(d0?.t||s,d['Data IA anterior ressinc'])===30});lines.push(line)
 }
 return lines
}
// Uma linha por IATF efetivamente vinculada ao diagnóstico desta sessão.
function examBook(s,history){
 const lines=Array.from({length:6},()=>[])
 lines.push(conceptHeaders)
 for(const z of s.records){
  if(!z.iaRef||z.iaRef==='natural')continue
  const t=history.find(t=>t.envio===z.iaRef&&t.farm===s.farm&&t.ops.includes('IATF')&&t.date<=s.date)
  const r=t?.records.find(r=>cycleMatch(s,z,t,r))
  if(!r&&z.iaSnapshot&&z.iaRef==='ficha:'+z.iaSnapshot.date&&z.iaSnapshot.date<=s.date){
   const ia={envio:z.iaRef,farm:s.farm,base:s.base,date:z.iaSnapshot.date,ops:['IATF'],records:[{id:z.id,rfid:z.rfid,matrizRaca:z.matrizRaca,loteIA:z.iaSnapshot.lot,values:z.iaSnapshot.values}]}
   lines.push(conceptRows(ia,history)[7]);continue
  }
  if(!r)continue
  const row=conceptRows({...t,records:[r]},history)[7]
  if(row)lines.push(row)
 }
 return lines
}
function concept2027Rows(lines){
 const out=Array.from({length:8},()=>[]),pending=[]
 out.push(conceptHeaders.filter((_,i)=>i!==30&&i!==32))
 for(const row of lines.slice(7)){
  const val=String(row[13]||'').trim(),m=val.match(/^(IATF[123])(?:[ -]+(R[0-9]+))?$/i)
  const c=row.filter((_,i)=>i!==30&&i!==32)
  // R30 lacks proof of immediate DG in legacy rows. Keep for review.
  if(!m||m[2]&&!(['R14','R22','R23'].includes(m[2].toUpperCase())||m[2].toUpperCase()==='R30'&&row.ressinc30Proof)||m[1].toUpperCase()==='IATF1'&&m[2]){
   pending.push([row[7],val]);continue
  }
  c[13]=[m[1],m[2]].filter(Boolean).join('-').toUpperCase();out.push(c)
 }
 return {rows:out,pending}
}
function exportConcept2027(i,desk=false,exam=false){
 const history=desk?packages:cycles(),s=history[i]
 if(!s?.records.length)return alert('Não há matrizes para exportar.')
 const result=concept2027Rows(exam?examBook(s,history):conceptRows(s,history))
 if(result.pending.length)return alert('Há '+result.pending.length+' matrizes com ordem/intervalo a conferir (inclui R30 sem comprovação no formato legado). Nenhuma foi omitida: use o Excel anterior e revise antes do envio oficial.')
 if(result.rows.length===9)return alert('Não há IATF disponível para exportar.')
 const a=document.createElement('a');a.download='CONCEPT_PLUS_2027_'+s.date+'.xlsx';a.href=URL.createObjectURL(excelBook(result.rows,'CONCEPT PLUS'));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function exportConcept(i,desk=false,exam=false){
 const history=desk?packages:cycles(),s=history[i]
 if(!s?.records.length)return alert('Não há matrizes para exportar.')
 const lines=exam?examBook(s,history):conceptRows(s,history),records=lines.slice(7)
 if(exam&&!records.length)return alert('Não há IATF vinculada disponível para este DG. Confira o histórico da fazenda.')
 if(exam&&records.length<s.records.length&&!confirm((s.records.length-records.length)+' registros sem IATF disponível ficarão de fora. Exportar somente os vinculados?'))return
 if(!records.length)return alert('Não há implantes nesta sessão. Exporte o DG pela IATF vinculada.')
 const missing=records.filter(r=>!r[16]||!r[20]||!r[23]||!r[24]).length
 const pending=records.filter(r=>!r[33]).length
 if(!confirm('Exportar '+records.length+' matrizes de '+s.farm+'? '+missing+' sem D0, IA ou identificação completa do touro. '+pending+' sem DG final conclusivo. Somente etapas vinculadas são reunidas. Confira os campos em branco.'))return
 const a=document.createElement('a')
 a.download='CONCEPT_PLUS_'+(exam?'DG_':'')+s.date+'.xlsx'
 a.href=URL.createObjectURL(excelBook(lines,'CONCEPT PLUS'));a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
const bullIssue='Conferir registro e código do touro'
const bullShelfKey=()=>storeKey+'.touros'
function bullShelf(){return JSON.parse(localStorage.getItem(bullShelfKey())||'[]')}
function keepBull(i){
 const b=bullChoices[i]
 if(!b)return
 try{
 const saved=bullShelf()
 if(!saved.some(x=>x[4]===b[4]))saved.push(b)
 localStorage.setItem(bullShelfKey(),JSON.stringify(saved))
 if($('savedBullCount'))$('savedBullCount').textContent=String(saved.length)
 if($('keep'+i))$('keep'+i).textContent='✓ Disponível offline'
 }catch{alert('Não foi possível guardar o touro no aparelho.')}
}
function needsBull(r){return r.issues.includes(bullIssue)||r.issues.includes('Touro')}
function bullTasks(i){
 const all=sessions[i].records
 return all.map((r,j)=>{
  if(!needsBull(r))return ''
  const same=sameBull(all,r);if(same[0]!==r)return ''
  return btn('Completar touro · '+esc(r.values.Touro||'Sem nome')+' · '+(same.length>1?num(same.length)+' matrizes':esc(r.id)+chipLine(r.rfid)),'fixBull('+i+','+j+')','item')
 }).join('')
}
// Mesmo nome na mesma sessão é o mesmo touro. Sem nome, cada matriz é completada à parte.
function sameBull(list,r){const k=key(r.values.Touro);return k?list.filter(z=>needsBull(z)&&key(z.values.Touro)===k):[r]}
function fixBull(i,j){
 const r=sessions[i].records[j],n=sameBull(sessions[i].records,r).length
 show('bull',pageHeading('Completar touro',(n>1?'Vale para '+num(n)+' matrizes':'Matriz '+r.id)+' · '+sessions[i].date)+(n===1?animalIdentity(r.id,r.rfid):'')+'<section class="panel">'+bullPicker('fix',r.values)+btn('Salvar identificação','completeBull('+i+','+j+')','primary')+btn('Voltar','dirty=false;summary('+i+')')+'</section>')
 lookupBull('fix')
}
function completeBull(i,j){
 const meta=bullIdentity('fix'),name=$('fix').value.trim()
 if(!name||!meta.bullReg||!meta.bullCode)return alert('Escolha uma ficha ou informe o nome, o registro e o código.')
 const next=JSON.parse(JSON.stringify(sessions)),s=next[i],z=s.records[j]
 if(sending||localStorage.getItem(storeKey+s.envio))return alert('A sessão já foi enviada ou está em envio. Confira na Central.')
 if(JSON.stringify(sessions)!==JSON.stringify(allSessions().filter(inFarm)))return alert('Os dados mudaram. Reabra o aplicativo.')
 for(const x of sameBull(s.records,z)){
  Object.assign(x.values,meta,{Touro:name})
  x.issues=x.issues.filter(t=>t!==bullIssue&&t!=='Touro')
  x.time=new Date().toISOString()
 }
 if(put(next)){dirty=false;summary(i);if(s.end)sendPending()}
}
function bullPicker(input,prior){
 const confirmed=Object.hasOwn(prior,'bullCode')&&prior.Touro
 const attrs='data-breed="'+esc(confirmed?prior.bullBreed:'')+'" data-link="'+esc(confirmed?geneticsUrl(prior.bullUrl):'')+'" data-center="'+esc(confirmed?prior.bullCenter:'')+'"'
 return '<div class="wide" style="grid-column:1/-1"><label>Touro<input autocomplete="off" id="'+input+'" value="'+esc(prior.Touro)+'" placeholder="Nome, registro ou código" oninput="lookupBull(this.id)"></label>'+
 '<div class="sync">'+btn('Pré-cadastrados (<span id="savedBullCount">'+bullShelf().length+'</span>)','savedBullsOnly(&quot;'+input+'&quot;)')+btn('Buscar online','lookupBull(&quot;'+input+'&quot;,true)')+'</div><div id="'+input+'Hits" aria-live="polite"></div>'+
 '<div id="'+input+'Source" '+attrs+'>'+(confirmed&&prior.bullReg?fact('Registro',prior.bullReg)+fact('Código',prior.bullCode)+sourceLink([prior.bullCenter,null,null,null,prior.bullUrl]):'')+'</div>'+
 '<details><summary>Informar registro e código</summary><div class="grid"><label>Registro<input id="'+input+'Reg" value="'+esc(confirmed?prior.bullReg:'')+'" oninput="unlinkBull(\''+input+'\')"></label><label>Código<input id="'+input+'Code" value="'+esc(confirmed?prior.bullCode:'')+'" oninput="unlinkBull(\''+input+'\')"></label></div></details>'+
 '<small>Salve só com o nome para completar depois, em Sessões e pendências.</small></div>'
}
function sourceLink(b){
 const href=geneticsUrl(b[4])
 return href?'<a style="display:block;padding:12px 0" href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">Conferir na '+esc(b[0])+' ↗</a>':''
}
function unlinkBull(input){
 const source=$(input+'Source')
 source.dataset.breed='';source.dataset.link='';source.dataset.center='';source.innerHTML=''
}
let bullChoices=[],bullSeq=0,bullTimer
function displayBulls(input,options,notice){
 const hits=$(input+'Hits')
 bullChoices=options
 hits.innerHTML='<p>'+esc(notice)+'</p><div style="max-height:45vh;overflow:auto">'+options.slice(0,25).map((b,i)=>{
 const kept=bullShelf().some(x=>x[4]===b[4])
 return '<section class="panel" style="margin-bottom:8px;overflow-wrap:anywhere"><small class="gold">'+esc(b[0])+'</small><h3>'+esc(b[1])+'</h3>'+fact('Registro',b[2])+fact('Código',b[3])+(navigator.onLine?sourceLink(b):'')+
 btn('É este touro','chooseBull(&quot;'+input+'&quot;,'+i+')','primary')+
 (kept?'<p>✓ Disponível offline</p>':'<button type="button" id="keep'+i+'" onclick="keepBull('+i+')">Guardar offline</button>')+'</section>'
 }).join('')+'</div>'+(options.length>25?'<p>Digite mais letras para refinar.</p>':'')
}
function savedBullsOnly(input){
 bullSeq++;const saved=bullShelf()
 displayBulls(input,saved,saved.length?'Guardados neste aparelho':'Busque online e toque em Guardar offline.')
}
function bullMatches(list,q){
 return list.map(b=>{const p=b.slice(1,4).map(bullCode);return {b,k:p.includes(q)?0:p.some(v=>v.startsWith(q))?1:p.some(v=>v.includes(q))?2:3}}).filter(x=>x.k<3).sort((a,b)=>a.k-b.k).map(x=>x.b)
}
function lookupBull(input,manual=false){
 const q=bullCode($(input).value),hits=$(input+'Hits'),seq=++bullSeq
 clearTimeout(bullTimer)
 if(!manual){unlinkBull(input);$(input+'Reg').value='';$(input+'Code').value=''}
 if(q.length<2){hits.innerHTML='<small>Digite ao menos duas letras ou números.</small>';return}
 const saved=bullMatches(bullShelf(),q)
 const offline=()=>displayBulls(input,saved,saved.length?'Disponíveis offline':'Sem consulta online. Salve o nome para completar depois.')
 if(!navigator.onLine)return offline()
 displayBulls(input,saved,'Consultando catálogo…')
 bullTimer=setTimeout(async()=>{
 if(seq!==bullSeq||hits!==$(input+'Hits'))return
 try{
 const res=await fetch('./catalogo.json',{cache:'no-store',signal:AbortSignal.timeout(10000)})
 if(!res.ok)throw Error()
 const rows=await res.json()
 if(seq!==bullSeq||hits!==$(input+'Hits'))return
 const choices=bullMatches(rows,q)
 displayBulls(input,choices,choices.length?'Confira a identificação antes de selecionar.':'Não encontrado. Salve o nome e complete depois.')
 }catch{if(seq===bullSeq&&hits===$(input+'Hits'))offline()}
 },manual?0:350)
}
function chooseBull(input,i){
 const b=bullChoices[i]
 if(!b)return
 bullSeq++
 $(input).value=b[1];$(input+'Reg').value=b[2];$(input+'Code').value=b[3]
 $(input+'Hits').innerHTML=''
 const source=$(input+'Source')
 source.dataset.breed=b[5];source.dataset.center=b[0];source.dataset.link=b[4];source.innerHTML=fact('Registro',b[2])+fact('Código',b[3])+sourceLink(b)
 dirty=true;paintOk()
}
function bullIdentity(input){
 const source=$(input+'Source')
 return {bullReg:$(input+'Reg').value.trim(),bullCode:$(input+'Code').value.trim(),bullBreed:source.dataset.breed,bullCenter:source.dataset.center,bullUrl:geneticsUrl(source.dataset.link)}
}
function geneticsUrl(url){
 if(!url)return ''
 try{
 const u=new URL(url)
 if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&geneticsSites.some(([,d])=>u.hostname===d||u.hostname==='www.'+d)&&u.pathname!=='/')return u.href
 }catch{}
 return ''
}
function searchGenetics(input,site){
 const query=$(input).value.trim().slice(0,100)
 if(unknownBull(query))return alert('Digite o nome ou código do touro.')
 if(!navigator.onLine)return alert('Sem internet. Você pode registrar o touro e pesquisar depois.')
 const term=site<0?query+' touro genética registro':'site:'+geneticsSites[site][1]+' '+query
 const url='https://www.google.com/search?q='+encodeURIComponent(term)
 if(nativeCentral&&!navigator.clipboard)return prompt('Copie a busca para o navegador',url)
 if(nativeCentral)return navigator.clipboard.writeText(url).then(()=>alert('Link de busca copiado. Cole no navegador para pesquisar.')).catch(()=>prompt('Copie a busca para o navegador',url))
 window.open(url,'_blank','noopener,noreferrer')
}
function geneticsPanel(input,record={}){
 const url=geneticsUrl(record.bullUrl)
 return '<details class="wide"><summary>Pesquisar touro na rede</summary><p>O Google receberá o nome ou código digitado ao escolher uma busca. Confira o registro antes de vincular.</p>'+
 [...geneticsSites,['Outras centrais']].map(([name],i)=>btn(name,'searchGenetics(&quot;'+input+'&quot;,'+(i===geneticsSites.length?-1:i)+')')).join('')+
 '<label>Registro ou código<input maxlength="60" id="reg'+input+'" value="'+esc(record.bullReg)+'"></label>'+
 '<label>Link da ficha · Alta, ABS ou Semex<input type="url" placeholder="https://" id="url'+input+'" value="'+esc(url)+'"></label>'+
 (url?'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">Abrir ficha vinculada</a>':'')+'</details>'
}
function readGenetics(input){
 const raw=$('url'+input)?.value?.trim()||'',bullUrl=geneticsUrl(raw)
 if(raw&&!bullUrl){alert('Confira o endereço HTTPS da ficha oficial da Alta, ABS ou Semex.');return null}
 return {bullReg:$('reg'+input)?.value?.trim()||'',bullUrl}
}

function bullCode(v){return rpPlain(v).replace(/[^A-Z0-9]/g,'')}
function unknownBull(v){return semNomeTouro(v)}
function closeBull(a,b){
 if(a===b||!a||!b)return false
 const x=bullCode(a),y=bullCode(b)
 if(!x||!y)return false
 if(x===y)return true
 if(Math.min(x.length,y.length)<5||!/[A-Z]/.test(x)||!/[A-Z]/.test(y))return false
 const digits=s=>(s.match(/\d+/g)||[]).join('/')
 if(digits(x)!==digits(y))return false
 if(Math.abs(x.length-y.length)>1)return Math.min(x.length,y.length)>=6&&(a.startsWith(b+' ')||b.startsWith(a+' '))
 let i=0
 while(i<x.length&&x[i]===y[i])i++
 if(x.length!==y.length)return x.length>y.length?x.slice(i+1)===y.slice(i):x.slice(i)===y.slice(i+1)
 return x.slice(i+1)===y.slice(i+1)||x[i]===y[i+1]&&x[i+1]===y[i]&&x.slice(i+2)===y.slice(i+2)
}
function bullAudit(m,entries){
 const dict=aliases(m.aliases),known=new Set(),incoming=new Set()
 const canonical=v=>dict.get(rpPlain(v))||key(v)
 const register=v=>{if(!unknownBull(v))known.add(canonical(v))}
 for(const e of m.sheets||[])register(e.bull)
 for(const items of rpCurral(m).values())for(const {s,z} of items)if(s.ops.includes('IATF'))register(z.values?.Touro)
 for(const e of entries)if(!unknownBull(e.bull))incoming.add(canonical(e.bull))
 const names=[...new Set([...known,...incoming])],memo=new Map(),issues=[]
 const buckets=new Map(groupByKey(names,n=>bullCode(n).slice(0,1)))
 const endings=new Map(groupByKey(names,n=>bullCode(n).slice(-1)))
 entries.forEach((e,i)=>{
  if(e.bullReview==='confirmed'||e.bullReview==='skipped')return
  const v=canonical(e.bull),missing=unknownBull(e.bull)
  if(!missing&&!memo.has(v)){
   const code=bullCode(v)
   const candidates=new Set([...(buckets.get(code[0])||[]),...(endings.get(code.slice(-1))||[])])
   const options=[]
   for(const n of candidates)if(closeBull(v,n)){options.push(n);if(options.length===5)break}
   memo.set(v,options)
  }
  const matches=missing?[]:memo.get(v)
  const reason=missing?(key(e.bull)?'Nome duvidoso':'Sem identificação'):matches.length?'Nome parecido':/[?]|^(TESTE|XXX+|TOURO|MISTURA|DUVIDA)$/.test(v)||bullCode(v).length<2?'Conferir nome':''
  if(reason||e.bullReview==='pending')issues.push({i,reason:reason||'Revisar',matches})
 })
 return {issues,names}
}
function checkBulls(){
 const d=draftIA
 if(!d)return
 d.audit=bullAudit(inspected,d.entries)
 d.page=0
}
function bullPanel(){
 const d=draftIA
 if(!d.audit)checkBulls()
 const {issues,names}=d.audit,remaining=issues.filter(t=>!d.entries[t.i].bullReview).length
 const start=d.page*15
 return '<section class="panel"><h3>Conferência de touros</h3>'+fact('Linhas pendentes',remaining)+
 '<p>Confira cada brinco. Nomes semelhantes são sugestões. Uma linha sem touro fica fora dos cálculos. Um nome em revisão continua com a grafia recebida.</p>'+
 '<datalist id="bullOptions">'+names.map(n=>option(n,n)).join('')+'</datalist>'+
 issues.slice(start,start+15).map(({i,reason,matches})=>{
 const e=d.entries[i]
 return '<details><summary>'+esc((e.bullReview?'✓ Revisado':reason)+' · '+e.id+' · '+(e.bull||'—'))+'</summary>'+
 fact('Origem',e.sheet+(e.sourceRow?' · linha '+e.sourceRow:''))+fact('Lote',e.raw)+fact('Nome recebido',e.originalBull??e.bull)+
 (matches.length?'<p>Possível correspondência</p>'+matches.map((n,k)=>btn('Usar '+esc(n),'decideBull('+i+','+k+')')).join(''):'')+
 '<label>Nome ou código<input id="bullName'+i+'" list="bullOptions" maxlength="100" value="'+esc(e.bull)+'"></label>'+
 geneticsPanel('bullName'+i,e)+btn('Confirmar nome','decideBull('+i+',-1)','primary')+btn('Não inseminada','decideBull('+i+',-2)')+btn('Deixar pendente','decideBull('+i+',-3)')+'</details>'
 }).join('')+(start?btn('Anterior','draftIA.page--;refreshBulls()'):'')+(start+15<issues.length?btn('Próxima página','draftIA.page++;refreshBulls()'):'')+'</section>'
}
function refreshBulls(){$('bullPanel').innerHTML=bullPanel()}
function decideBull(i,k){
 const d=draftIA,e=d.entries[i],t=d.audit.issues.find(t=>t.i===i)
 if(!t)return
 const value=k===-1?key($('bullName'+i).value):k===-2?'':k===-3?e.originalBull??e.bull:t.matches[k]
 if(k>=-1&&(unknownBull(value)||String(value).includes('?')))return alert('Informe o touro ou deixe a linha pendente.')
 if(d.saving)return
 const metadata=k>=-1?readGenetics('bullName'+i):{bullReg:'',bullUrl:''}
 if(!metadata)return
 Object.assign(e,metadata)
 e.originalBull??=e.bull
 e.bull=value
 e.bullReview=k===-3?'':k===-2?'skipped':'confirmed'
 const aliasesText=$('dict').value
 renderImport()
 $('dict').value=aliasesText
}
function bullPayload(d){
 const pending=new Set(d.audit.issues.map(t=>t.i))
 return d.entries.map((e,i)=>{
  if(!pending.has(i)||e.bullReview)return {...e}
  return {...e,originalBull:e.originalBull??e.bull,bull:unknownBull(e.bull)?'':e.bull,bullReview:'pending'}
 })
}

function linkedBulls(m){
 const links=new Map()
 function add(name,e){
  const url=geneticsUrl(e.bullUrl)
  if(!name||!url)return
  const k=key(name)+'|'+url
  links.set(k,{name:key(name),url,reg:e.bullReg||''})
 }
 for(const e of m.sheets||[])add(e.bull,e)
 for(const items of rpCurral(m).values())for(const {z} of items)if(z.values?.Touro)add(z.values.Touro,z.values)
 return [...links.values()]
}
function bullDirectory(m){
 const saved=linkedBulls(m)
 return '<details><summary>Fichas de touros · '+saved.length+'</summary><p>Vínculos conferidos nesta fazenda</p>'+
 saved.map(t=>'<p><a href="'+esc(t.url)+'" target="_blank" rel="noopener noreferrer">'+esc(t.name)+' · '+esc(t.reg||'Abrir ficha')+'</a></p>').join('')+
 '<label>Nome ou código<input id="catalogSearch" maxlength="100"></label>'+
 [...geneticsSites,['Outras centrais']].map(([name],i)=>btn(name,'searchGenetics(&quot;catalogSearch&quot;,'+(i===geneticsSites.length?-1:i)+')')).join('')+'</details>'
}
function savedBulls(m){
 const rows=m.sheets||[],audit=bullAudit(m,rows)
 if(!audit.issues.length)return ''
 return '<section class="panel"><h3>Touros para conferir</h3>'+fact('Linhas',audit.issues.length)+btn('Revisar fichas desta fazenda','reviewSavedBulls()')+'</section>'
}
function reviewSavedBulls(){
 const rows=inspected.sheets||[],audit=bullAudit(inspected,rows)
 const entries=rows.map(e=>({...e,bullReview:e.bullReview==='pending'?'':e.bullReview,bull:e.bullReview==='pending'?e.originalBull??e.bull:e.bull}))
 draftIA={entries,audit,page:0,original:rows,tabs:groupByKey(entries,e=>e.sheet).map(([sheet,a])=>({sheet,n:a.length}))}
 renderImport()
}
function changedBulls(d){
 const all=bullPayload(d)
 if(!d.original)return all
 const group=e=>key(e.id)+'|'+e.date
 const changes=new Set()
 all.forEach((e,i)=>{
 const old=d.original[i]
 if(['confirmed','skipped'].includes(e.bullReview)&&(e.bullReview!==old.bullReview||e.bull!==old.bull))changes.add(group(e))
 })
 const updated=new Date().toISOString()
 return all.filter(e=>changes.has(group(e))).map(e=>({...e,updated}))
}
let draftIA=null
async function workbook(file){
 if(file.size>25000000)throw Error('Arquivo maior que 25 MB')
 const b=new Uint8Array(await file.arrayBuffer()),v=new DataView(b.buffer),u=i=>v.getUint16(i,true),w=i=>v.getUint32(i,true),dec=new TextDecoder()
 let end=b.length-22
 while(end>0&&w(end)!==0x06054b50)end--
 if(!end)throw Error('Escolha uma planilha .xlsx sem senha.')
 let p=w(end+16),budget=96000000
 const parts=new Map()
 for(let n=u(end+10);n--;){
 if(w(p)!==0x02014b50)throw Error('Arquivo inválido')
 const path=dec.decode(b.slice(p+46,p+46+u(p+28)))
 const h=w(p+42),start=h+30+u(h+26)+u(h+28)
 parts.set(path,[start,w(p+20),u(p+10)])
 p+=46+u(p+28)+u(p+30)+u(p+32)
 }
 const xml=async path=>{
 const [start,len,method]=parts.get(path)||[]
 if(!start)throw Error('Falta '+path)
 let stream=new Blob([b.slice(start,start+len)]).stream()
 if(method)stream=stream.pipeThrough(new DecompressionStream('deflate-raw'))
 const reader=stream.getReader(),chunks=[]
 while(true){const {done,value}=await reader.read();if(done)break
 if((budget-=value.length)<0){reader.cancel();throw Error('Planilha muito extensa')}
 chunks.push(value)}
 const str=await new Blob(chunks).text()
 if(/<!DOCTYPE/i.test(str))throw Error('XML não aceito')
 const doc=new DOMParser().parseFromString(str,'application/xml')
 if(doc.querySelector('parsererror'))throw Error('XML inválido')
 return doc
 }
 const tags=(node,name)=>[...node.getElementsByTagNameNS('*',name)]
 const strings=parts.has('xl/sharedStrings.xml')?tags(await xml('xl/sharedStrings.xml'),'si').map(s=>s.textContent):[]
 const rel=new Map(tags(await xml('xl/_rels/workbook.xml.rels'),'Relationship').map(r=>[r.getAttribute('Id'),r.getAttribute('Target')]))
 const data={}
 for(const sh of tags(await xml('xl/workbook.xml'),'sheet')){
 const name=sh.getAttribute('name')
 if(!/^IATF\s+\d/i.test(name))continue
 const target=rel.get(sh.getAttribute('r:id')),sheet=await xml(target.startsWith('/')?target.slice(1):'xl/'+target)
 const rows=data[name]=[]
 for(const row of tags(sheet,'row')){
 const r=+row.getAttribute('r')
 if(!(r>0&&r<100000))continue
 const a=rows[r-1]=[]
 for(const c of tags(row,'c')){
 const col=c.getAttribute('r').replace(/\d/g,'').split('').reduce((s,x)=>26*s+x.charCodeAt(0)-64,0)-1
 if(col<0||col>40)continue
 const val=tags(c,'v')[0]?.textContent,type=c.getAttribute('t')
 a[col]=type==='s'?strings[val]:type==='inlineStr'?c.textContent:val
 }}
 }
 return data
}
function parseIATF(book,updated){
 const entries=[],tabs=[]
 for(const [sheet,rows] of Object.entries(book)){
 const m=sheet.trim().match(/^IATF\s+(\d\d)[.\/-](\d\d)[.\/-](\d{2,4})\b/i)
 if(!m)continue
 const date='20'+m[3].slice(-2)+'-'+m[2]+'-'+m[1]
 if(dayStamp(date)==null)throw Error('Data inválida em '+sheet)
 let lot='',header,extra=[],start=entries.length
 for(const [rowIndex,row] of rows.entries()){
 if(!row)continue
 const a=row.map(x=>String(x??'').trim()),h=a.map(rpPlain)
 if(h.some(x=>/^(N[º°O.]? (DA )?FEMEA|FEMEA|BRINCO DA FEMEA)$/.test(x))||h.includes('TOURO')&&h.some(x=>x?.includes('FEMEA'))){
 const col=h.findIndex(x=>/^(TOURO|NOME (DO )?TOURO|REPRODUTOR|TOURO IA|TOURO IATF)$/.test(x))
 if(col>=0)h[col]='TOURO'
 header=h;if(h.includes('LOTE IATF'))extra=h;continue}
 if(h.includes('LOTE IATF')){extra=h;continue}
 if(!/^\d+$/.test(a[0]||'')){if(a[0]&&!a[1])lot=a[0];continue}
 if(!header)continue
 const idCol=header.findIndex(x=>/^(N[º°O.]? (DA )?FEMEA|FEMEA|BRINCO DA FEMEA)$/.test(x))
 const dgCol=header.findIndex(x=>/^(DG|DIAG[.]? PRENHEZ|DIAGNOSTICO|RESULTADO)$/.test(x))
 const orderCol=header.findIndex(x=>/^(ORDEM|N[º°O.]? DE ORDEM)$/.test(x))
 const id=a[idCol>=0?idCol:1],dg=a[dgCol>=0?dgCol:2]||''
 if(!id)continue
 // Linhas zero são anotações sem nova IA. Nunca criar inseminação a partir delas.
 const annotation=orderCol>=0&&a[orderCol]==='0'
 const f=k=>a[header.indexOf(k)]||'',g=k=>a[extra.indexOf(k)]||''
 entries.push({sheet,sourceRow:rowIndex+1,date,id,dg,annotation,bull:annotation?'':f('TOURO'),tech:f('INSEMINADOR'),ecc:f('ECC')||a[header.findIndex(x=>x?.startsWith('ECC '))]||g('ECC'),category:g('CATEGORIA'),raw:g('LOTE IATF')||lot,breed:f('RACA'),note:f('OBSERVACOES'),manejo1:a[3],manejo2:a[4],d0:g('DATA D0 (INICIO)'),updated})
 }
 if(entries.length===start)throw Error('Confira o cabeçalho e os dados de '+sheet)
 tabs.push({sheet,n:entries.length-start})
 }
 if(!tabs.length)throw Error('Nenhuma aba IATF dd.mm.aa encontrada')
 return {entries,tabs}
}
function importMode(herd){
 $('iatfBox').hidden=herd;$('herdImport').open=herd
}
function renderImport(){
 if(!$('iatfBox'))return
 const d=draftIA,m=inspected
 $('iatfBox').innerHTML='<small class="gold">FICHAS DE IATF</small><h2>Excel · uma aba por IATF</h2><p>'+esc(m?.h.fazenda||'Selecione uma fazenda antes de importar')+' · Fichas vinculadas à sua conta</p><input type="file" accept=".xlsx" onchange="reviewIATF(this.files[0])" '+(!m?'disabled':'')+'><div id="readIA"></div>'
 if(!m)return
 const v=d?.entries||[],a=v.filter(e=>inseminadaNaFicha(e)),sets=groupByKey(a,e=>normalizarLote(e.raw,e.sheet,e.date.slice(2,4)).lot),duplicates=groupByKey(a,e=>key(e.id)+'|'+e.date).filter(([,x])=>x.length>1)
 const aliasUI='<label>Apelidos de touro · nome final à direita<textarea id="dict" rows="4">'+esc(m.aliases??aliasSeed)+'</textarea></label>'
 $('readIA').innerHTML=d?'<h3>1 · Leitura</h3><details><summary>'+d.tabs.length+' abas · '+num(v.length)+' linhas</summary>'+d.tabs.map(t=>fact(t.sheet,t.n)).join('')+'</details><h3>2 · Lotes unificados</h3><details><summary>'+sets.length+' lotes · conferir nomes originais</summary>'+sets.map(([k,x])=>fact(k,[...new Set(x.map(e=>e.raw))].join(' / '))).join('')+'</details><h3>3 · Conferência</h3>'+fichasFora(m,a)+fact('Sem touro · fora do cálculo',v.length-a.length)+fact('SDG e outros DG pendentes',rpModel({...m,sheets:v},{season:''}).a.filter(e=>e.status==='pendente').length)+fact('Brincos repetidos na mesma data',duplicates.length)+'<p>'+esc(duplicates.map(([k,x])=>x[0].id+' · '+x[0].date).join(', '))+'</p>'+aliasUI+'<div id="bullPanel">'+bullPanel()+'</div><h3>4 · Confirmar importação</h3><p>As linhas repetidas na mesma ficha contam como serviços. A prenhez considera cada brinco uma vez. A última versão por brinco e data prevalece entre fontes.</p>'+btn('Confirmar','saveIATF(true)','primary')+btn('Cancelar','draftIA=null;renderImport()'):bullDirectory(m)+savedBulls(m)+'<details><summary>Editar apelidos de touros</summary>'+aliasUI+btn('Salvar apelidos','saveIATF(false)')+'</details>'
}
// Confere a planilha com o cadastro: macho inseminado não entra e fêmea com menos de 8 meses fica à vista.
function fichasFisiologia(m,list){
 const roster=new Map(m.animals.map(r=>[key(r[8]),r])),out={macho:[],nova:[]}
 for(const e of list){
  if(!inseminadaNaFicha(e))continue
  const r=roster.get(key(currentIdentity(m.plan,e.id,null,e.date||'').id));if(!r)continue
  const nasc=frStamp(r[10]),d=dayStamp(e.date)
  if(dgMale(r))out.macho.push({e,r});else if(nasc!=null&&d!=null&&d-nasc<fisio.bezerra*864e5)out.nova.push({e,r,meses:Math.max(0,Math.floor((d-nasc)/864e5/30.44))})
 }
 return out
}
function fichasFora(m,list){
 const {macho,nova}=fichasFisiologia(m,list),bloco=(t,x,f)=>x.length?'<details open><summary class="gold">'+esc(t)+' · '+num(x.length)+'</summary>'+x.map(y=>fact(y.e.id+' · '+y.e.sheet,f(y))).join('')+'</details>':''
 return bloco('Macho no cadastro: não entra',macho,y=>'Linha '+(y.e.sourceRow||'?')+' · confira o número')+bloco('Menos de 8 meses na IATF: confira',nova,y=>y.meses+' meses · nascida em '+y.r[10])
}
async function reviewIATF(file){
 const m=inspected
 if(!file||!m)return
 draftIA=null;$('readIA').textContent='Lendo fichas…'
 try{const d=parseIATF(await workbook(file),new Date(file.lastModified||Date.now()).toISOString())
 if(m===inspected){draftIA=d;renderImport()}}catch(e){if($('readIA'))$('readIA').textContent=e.message}
}
async function saveIATF(apply){
 const m=inspected
 if(!m||!$('dict'))return
 let rows=m.sheets||[]
 if(apply){
 if(!draftIA||draftIA.saving)return
 let payload=changedBulls(draftIA)
 // Macho não é inseminado: a linha não entra, e a planilha precisa do número certo. Ficha que já estava na conta só muda por correção.
 if(!draftIA.original){const fora=new Set(fichasFisiologia(m,payload).macho.map(x=>x.e));payload=payload.filter(e=>!fora.has(e))}

 if(!payload.length)return alert('Confirme pelo menos uma alteração antes de salvar.')
 const pending=payload.filter(e=>e.bullReview==='pending').length
 if(!confirm('Salvar '+payload.length+' linhas de '+m.h.fazenda+' na sua conta e neste dispositivo? '+pending+' pendências de touro neste envio.'))return
 const current=draftIA,owner=userId(),aliasText=$('dict').value
 current.savedAliases=aliasText;current.saving=true;current.lote??=crypto.randomUUID()
 try{
 if(current.original){
  const latest=await loadFichas(m.h.fazenda,owner,{sheets:current.original,aliases:m.aliases})
  const affected=new Set(payload.map(e=>key(e.id)+'|'+e.date))
  const selection=rows=>JSON.stringify(rows.filter(e=>affected.has(key(e.id)+'|'+e.date)),(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v)
  if(!latest.online||selection(latest.sheets)!==selection(current.original)){current.saving=false;alert('Não foi possível validar a versão das fichas. Atualize a fazenda e confira novamente.');return}
 }
 if(m!==inspected||draftIA!==current||owner!==userId())return
 await sheetAPI(m.h.fazenda,owner,0,{lote:current.lote,fichas:payload})
 }catch{current.saving=false;alert('Envio à nuvem não confirmado. Confira a conexão e atualize a fazenda antes de tentar novamente.');return}
 if(m!==inspected||owner!==userId()||draftIA!==current)return
 m.iaStatus='Fichas salvas na nuvem'
 rows=mergeFichas(rows,payload)
 }
 const extra={sheets:rows,aliases:apply?draftIA.savedAliases:$('dict').value}
 try{await deskData('iatf/'+m.h.fazenda,extra)
 if(m!==inspected)return
 Object.assign(m,extra);draftIA=null;for(const k of Object.keys(rpState))rpState[k]=null;renderImport();deskNav('overview')
 }catch{alert('Falha na cópia local. Atualize a fazenda para recuperar as fichas da nuvem.')}
}

// Quantos animais a fazenda tem hoje: base, mais os cadastrados, menos mortes e vendas.
// A nuvem só conta a base. O total aparece depois que a fazenda é aberta neste aparelho, e sem ele a lista diz que é a base.
function lerTotais(){try{return JSON.parse(localStorage.getItem(storeKey+'.totais')||'{}')||{}}catch{return {}}}
function guardarTotal(fazenda,envio,n){
 if(!profile||!envio)return
 try{localStorage.setItem(storeKey+'.totais',JSON.stringify({...lerTotais(),[fazenda]:{envio,n}}))}catch{}
}
function animaisTexto(h){
 const t=lerTotais()[h.fazenda],sabe=t?.envio===h.envio&&Number.isInteger(t.n),n=sabe?t.n:h.animais
 return num(n)+(n===1?' animal':' animais')+(sabe?'':' na base')
}
// Fazenda iniciada no sistema começa com uma linha só, e o lote dela também vale no manejo.
function baseDoZero(linhas){return linhas.length===1?linhas.map(loteNoManejo):linhas}

// Fazenda sem rebanho. Nunca substituir a seleção atual ao iniciar uma base.
let vazioSeq=0
function inicioBotoes(){return '<div class="sync">'+btn('Nova fazenda','novaFazenda()','primary')+btn('Fazendas sem animais','abrirInicio()')+'</div>'}
// Municípios do IBGE, por estado. Só são buscados ao criar fazenda, que já precisa de internet.
let municipios=null
async function buscarMunicipios(){
 if(!municipios)municipios=await fetch('./municipios.json').then(r=>r.ok?r.json():null).catch(()=>null)
 return municipios
}
function acharMunicipios(uf,texto){
 const t=semAcento(texto).replace(/[^A-Z0-9]+/g,' ').trim(),lista=municipios?.[uf]||[]
 if(t.length<2)return []
 const nota=n=>{const x=semAcento(n).replace(/[^A-Z0-9]+/g,' ');return x===t?0:x.startsWith(t)?1:(' '+x).includes(' '+t)?2:9}
 return lista.map(n=>[nota(n),n]).filter(([k])=>k<9).sort((a,b)=>a[0]-b[0]).slice(0,5).map(x=>x[1])
}
async function novaFazenda(){
 const box=$('inicioFazenda'),owner=userId(),seq=++vazioSeq
 if(!box||!owner)return
 const vigente=()=>box===$('inicioFazenda')&&owner===userId()&&seq===vazioSeq
 if(navigator.onLine===false){box.textContent='Conecte-se para criar uma fazenda. Seus manejos locais continuam disponíveis.';return}
 box.textContent='Conferindo a conta…'
 let lista
 try{lista=await teamCloud('rpc/rp_inicio_listar','POST',{})}
 catch{if(vigente())box.textContent='Não foi possível conferir a conta. Tente novamente com internet.';return}
 if(!vigente())return
 if(!Array.isArray(lista)){box.textContent='Esta conta não cria fazendas. Entre com a conta principal da REPROGEN.';return}
 const ufs='AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ')
 box.innerHTML='<form class="panel"><h3>Nova fazenda</h3><p role="status"></p><label>Nome da fazenda<input id="nfNome" name="nome" maxlength="80" autocomplete="off"></label><label>Estado<select name="estado">'+ufs.map(u=>option(u,u,'PA')).join('')+'</select></label><label>Município<input name="municipio" maxlength="80" autocomplete="off" placeholder="Digite o começo do nome"></label><div id="nfCidades"></div><label>Proprietário (opcional)<input name="proprietario" maxlength="120" autocomplete="off"></label><button type="submit" class="primary">Criar fazenda</button></form>'
 const form=box.querySelector('form'),aviso=box.querySelector('[role=status]')
 let busy=false
 form.elements.namedItem('nome').focus()
 const cidade=form.elements.namedItem('municipio'),uf=form.elements.namedItem('estado'),sugestoes=box.querySelector('#nfCidades')
 const sugerir=()=>{
  const a=acharMunicipios(uf.value,cidade.value)
  sugestoes.innerHTML=a.length===1&&a[0]===cidade.value?'':a.map(n=>'<button type="button" class="item sp">'+esc(n)+'</button>').join('')
  sugestoes.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{cidade.value=a[i];sugestoes.innerHTML='';form.elements.namedItem('proprietario').focus()})
 }
 // Com sinal fraco a lista chega depois do que já foi digitado.
 buscarMunicipios().then(()=>{if(vigente()&&cidade.value)sugerir()})
 cidade.oninput=sugerir;uf.onchange=()=>{cidade.value='';sugestoes.innerHTML=''}
 form.onsubmit=async ev=>{
  ev.preventDefault()
  if(!vigente()||busy)return
  const informar=t=>{aviso.textContent=t;aviso.scrollIntoView({block:'nearest'})}
  const ler=n=>form.elements.namedItem(n).value.trim().replace(/\s+/g,' ')
  const p={p_nome:key(ler('nome')),p_municipio:ler('municipio'),p_estado:ler('estado'),p_proprietario:key(ler('proprietario'))}
  if(!p.p_nome||!p.p_municipio)return informar('Informe o nome e o município.')
  // Com a lista carregada, só vale município que existe. Sem ela, vale o digitado.
  if(await buscarMunicipios()){
   const certo=acharMunicipios(p.p_estado,p.p_municipio)[0]
   if(!certo||semAcento(certo).replace(/[^A-Z0-9]+/g,' ')!==semAcento(p.p_municipio).replace(/[^A-Z0-9]+/g,' '))return informar('Escolha o município na lista de '+p.p_estado+'.')
   p.p_municipio=certo
  }
  if(!vigente()||busy)return
  if(!navigator.onLine)return informar('Conecte-se para criar a fazenda. O que foi digitado continua aqui.')
  busy=true;informar('Criando…')
  try{
   const r=await teamCloud('rpc/rp_inicio_criar','POST',p)
   if(!vigente())return
   if(r?.erro)return informar(r.erro)
   if(!r?.id)throw Error()
   await abrirInicio(r.id,r.nome+' foi criada. Cadastre o primeiro animal.')
  }catch{if(vigente())informar('Criação não confirmada. Toque em Fazendas sem animais e confira antes de tentar de novo.')}
  finally{busy=false}
 }
}
async function abrirInicio(foco='',recado=''){
 const box=$('inicioFazenda'),owner=userId(),seq=++vazioSeq
 if(!box||!owner)return
 const vigente=()=>box===$('inicioFazenda')&&owner===userId()&&seq===vazioSeq
 if(navigator.onLine===false){box.textContent='Conecte-se para iniciar uma fazenda. Seus manejos locais continuam disponíveis.';return}
 box.textContent='Consultando propriedades…'
 let lista
 try{lista=await teamCloud('rpc/rp_inicio_listar','POST',{})}
 catch{if(vigente())box.textContent='Não foi possível consultar fazendas vazias. Confira sua conexão e permissão.';return}
 if(!vigente())return
 if(!Array.isArray(lista)||!lista.length){box.textContent='Nenhuma fazenda sem animais disponível nesta conta.';return}
 const campo=(nome,titulo,max)=>'<label>'+titulo+'<input maxlength="'+max+'" name="'+nome+'" autocomplete="off"></label>'
 const primeiro=(f,k)=>'<details class="panel"'+(lista.length===1||f.id===foco?' open':'')+'><summary>'+esc(f.nome)+'</summary><form><p>'+esc(f.municipio)+' · '+esc(f.estado)+' · 0 animais</p>'+campo('brinco','Primeiro brinco',20)+'<label>Sexo<select name="sexo"><option value="">Selecione</option><option>FÊMEA</option><option>MACHO</option></select></label>'+campo('chip','Chip opcional',15)+campo('raca','Raça opcional',80)+idadeCampos('ini'+k)+campo('lote','Lote opcional',80)+'<button type="submit">Cadastrar primeiro animal</button></form></details>'
 if(foco)lista.sort((a,b)=>(b.id===foco)-(a.id===foco))
 box.innerHTML='<p role="status">'+esc(recado||'Escolha a fazenda e cadastre o primeiro animal.')+'</p>'+lista.map(primeiro).join('')
 const aviso=box.querySelector('[role=status]')
 let busy=false
 box.querySelectorAll('form').forEach((form,i)=>form.onsubmit=async ev=>{
  ev.preventDefault()
  if(!vigente()||busy)return
  const informar=t=>{aviso.textContent=t;aviso.scrollIntoView({block:'nearest'})}
  if(!navigator.onLine)return informar('Conecte-se e confira a base antes de salvar.')
  if(allSessions().some(s=>!s.end))return informar('Encerre o manejo aberto antes de iniciar outra fazenda.')
  const ler=n=>form.elements.namedItem(n).value.trim().replace(/\s+/g,' ')
  const f=lista[i]
  let args
  if(!f)return
  {
   const tag=ler('brinco').toUpperCase(),sexo=ler('sexo'),chip=ler('chip')
   if(!/^[A-Z0-9][A-Z0-9 ._-]{0,19}$/.test(tag)||!['MACHO','FÊMEA'].includes(sexo))return informar('Confira brinco e sexo.')
   if(chip&&(!/^\d{15}$/.test(chip)||chip===tag))return informar('Confira o chip de 15 dígitos.')
   const idade=lerIdade('ini'+i)
   if(idade.erro)return informar(idade.erro)
   args={p_id:f.id,p_brinco:tag,p_sexo:sexo,p_chip:chip,p_raca:key(ler('raca')),p_lote:key(ler('lote')),p_colunas:cols,p_nascimento:idade.birth.split('-').reverse().join('/'),p_estimado:idade.estimado}
  }
  if(!confirm('Iniciar '+f.nome+' com o animal '+args.p_brinco+'?'))return
  busy=true
  try{
   const resposta=await teamCloud('rpc/rp_inicio_primeiro','POST',args)
   if(!vigente())return
   if(!resposta)throw Error()
   box.textContent='Primeiro animal salvo. Abra a fazenda na lista atualizada para continuar.'
   ++vazioSeq
   await listHerds().catch(()=>{})
  }catch{if(vigente())informar('Gravação não confirmada. Atualize a lista e confira se já existe antes de tentar novamente.')}
  finally{busy=false}
 })
}
boot()
