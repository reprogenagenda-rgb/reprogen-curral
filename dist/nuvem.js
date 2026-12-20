'use strict'
const nativeCentral=!!window.__TAURI__?.core?.invoke
let central=nativeCentral||location.hash==='#central'||location.hash!=='#curral'&&/\/central(?:\.html)?\/?$/.test(location.pathname), authKey='rp.auth.1', endpoint='/rest/v1/rp_curral_pacotes'
let profile=JSON.parse(localStorage.getItem(authKey)||'null'),activeBase='',sending=false,packages=[],installEvent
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
const appVersion='1.8', windowsBuild=0
let available=false, checking=false, updateStatus='', buildRun=''
function updatePanel(){
 return '<div class="sync" id="appUpdate" style="flex-wrap:wrap;margin:12px 0"><span role="status">Versão '+appVersion+(nativeCentral?' · Windows '+windowsBuild:'')+(updateStatus?' · '+esc(updateStatus):'')+'</span>'+btn(available?'Atualizar agora':'Verificar atualização','appUpdateAction()',available?'primary':'')+'</div>'
}
function updateText(text){
 updateStatus=text
 const panel=$('appUpdate')
 if(panel)panel.outerHTML=updatePanel()
}
function describeWorker(worker){
 if(!worker)return
 const channel=new MessageChannel()
 channel.port1.onmessage=e=>{
  channel.port1.close()
  available=e.data!==appVersion
  updateText(available?'Nova versão disponível':'Atualizado')
 }
 worker.postMessage('version',[channel.port2])
}
async function checkApp(){
 if(checking)return
 if(!navigator.onLine)return updateText('Sem internet')
 checking=true
 updateText('Verificando…')
 try{
  if(nativeCentral){
   const response=await fetch('https://api.github.com/repos/reprogenagenda-rgb/reprogen-curral/actions/workflows/central-windows.yml/runs?branch=main&status=success&event=push&per_page=1',{cache:'no-store',signal:AbortSignal.timeout(12000)})
   if(!response.ok)throw Error()
   const run=(await response.json()).workflow_runs[0]
   if(!Number.isSafeInteger(run.id)||!Number.isSafeInteger(run.run_number))throw Error()
   buildRun=String(run.id)
   available=run.run_number>windowsBuild
   updateText(available?'Atualização disponível · Baixe o instalador em Artifacts':'Atualizado')
  }else{
   const reg=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'})
   await reg.update()
   if(reg.installing){
    const worker=reg.installing
    updateText('Baixando atualização…')
    worker.addEventListener('statechange',()=>{
     if(worker.state==='activated')describeWorker(worker)
     if(worker.state==='redundant')updateText('Falha no download. Tente novamente.')
    })
   }else describeWorker(reg.active)
  }
 }catch{updateText('Não foi possível verificar. Tente novamente.')}
 finally{checking=false}
}
async function appUpdateAction(){
 if(!available)return checkApp()
 if(sending||dirty||profile&&(allSessions().some(s=>!s.end)||queue().length)){
  updateText('Conclua e sincronize os manejos no Curral antes de atualizar.')
  return
 }
 if(nativeCentral){
  try{await window.__TAURI__.core.invoke('open_update',{run:buildRun})}
  catch{updateText('Não foi possível abrir o GitHub.')}
 }else if(confirm('Reabrir o aplicativo com a nova versão? Os dados salvos serão mantidos.'))location.reload()
}
if(!nativeCentral&&navigator.serviceWorker){
 navigator.serviceWorker.addEventListener('controllerchange',()=>describeWorker(navigator.serviceWorker.controller))
}
if(nativeCentral||navigator.serviceWorker){
 addEventListener('online',checkApp)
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
 herdReview=null;waiting=[]
 deskVersion++;reviewVersion++;inspected=null;packages=[]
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
 if(body&&r.status===409&&(await cloud('?select=envio&envio=eq.'+body.envio)).length)return
 if(!r.ok)throw Error()
 if(!body)return r.json()
}
function queue(){return allSessions().filter(s=>s.end&&!localStorage.getItem(storeKey+s.envio))}
function toolsBar(){return updatePanel()+btn('<span>'+icon('farm')+'Minhas fazendas</span>'+icon('go'),'chooseFarm()','item')+'<div class="sync"><span id="status">'+(navigator.onLine?'Online':'Sem rede')+' · '+queue().length+' a enviar</span>'+btn('Sincronizar','sendPending()')+alternate+'</div>'}
async function sendPending(){
 if(!profile||central||sending)return
 sending=true
 let failed=false
 for(const s of queue()){
 try{await cloud('',{envio:s.envio,tipo:'sessao',fazenda:s.farm,dados:s});localStorage.setItem(storeKey+s.envio,'1')}catch{failed=true;break}
 }
 sending=false
 if($('status'))$('status').textContent=(failed?'Falha no envio':navigator.onLine?'Online':'Sem rede')+' · '+queue().length+' a enviar'
}
addEventListener('online',()=>sendPending())
function account(){
 show('account',pageHeading('Minha conta',profile.user.email)+'<section class="panel">'+(central?'<div class="sync">'+alternate+'</div>':toolsBar()+'<div class="notice" id="cloudMessage"></div>'+btn('Instalar Curral','install()'))+'<p>Os dados locais ficam neste dispositivo. Só limpe o armazenamento após conferir os envios na Central.</p>'+btn('Sair da conta','logout()')+'</section>')
}
let deskVersion=0,deskPage='overview'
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
const areas=[['overview','Visão geral','home'],['farms','Fazendas','farm'],['find','Consultar animal','find'],['sessions','Manejos do Curral','clip'],['import','Importar','up']]
function deskNav(name){
 deskPage=name
 for(const [k] of areas){
 const item=$('nav-'+k)
 if(item)item.setAttribute('aria-current',name===k?'page':'false')
 }
 for(const section of ['overview','farms','sessions','import']){
 const panel=$('desk-'+section)
 if(panel)panel.hidden=section!==(name==='find'?'overview':name)
 }
 $('deskTitle').textContent=areas.find(a=>a[0]===name)[1]
 window.scrollTo(0,0)
 if(name==='import')showQueue()
 if(name==='find'&&$('animalSearch')){$('animalSearch').focus();$('animalSearch').scrollIntoView({block:'center'})}
}
async function dashboard(){
 const id=++deskVersion,owner=userId()
 packages=[];loadedSessions=false;inspected=null;reviewVersion++
 const nav=areas.map(([k,label,g])=>'<button id="nav-'+k+'" onclick="deskNav(&quot;'+k+'&quot;)">'+icon(g)+label+'</button>').join('')
 show('home','<div class="desk"><aside><small>ÁREA TÉCNICA</small><nav>'+nav+'</nav><div class="asideFoot">'+installButton()+alternate+'</div></aside><div class="deskMain"><div class="deskTop"><div><small id="deskFarm" class="gold">REPROGEN CENTRAL</small><h1 id="deskTitle">Visão geral</h1></div>'+btn('Atualizar','dashboard()','back')+'</div><div class="deskStatus"><span id="deskSaved">Carregando rebanho…</span><span id="deskTime" role="status">Buscando sessões…</span></div>'+updatePanel()+'<section id="desk-overview"><div id="study"><p>Consultando fazendas…</p></div></section><section id="desk-farms" hidden><p>Abra uma fazenda para salvar a base e consultar sem internet neste dispositivo.</p><div id="herds">Buscando fazendas…</div></section><section id="desk-import" hidden class="panel"><h2>Importar rebanho</h2><div id="waiting"></div><p>Escolha o JSON Reprogen de 72 colunas. Cada arquivo deve conter uma única fazenda. A importação requer internet.</p><input id="herdFile" type="file" accept=".json"><button class="primary" onclick="uploadHerd()">Revisar arquivo</button><div id="cloudMessage" class="notice"></div><div id="review"></div></section><section id="desk-sessions" hidden><p>Resultados das sessões enviadas pela equipe. Os filtros desta tela são independentes do cadastro.</p><div id="report" class="panel">Buscando sessões…</div></section></div></div>')
 deskNav('overview')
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
 packages=result;loadedSessions=true
 if(inspected){const tag=inspected.matches?.[inspected.focus]?.[8];indexWeights(inspected);filterHerd();if(tag){const i=inspected.matches.findIndex(r=>r[8]===tag);if(i>=0)animalReport(i,false)}}
 $('report').innerHTML='<div class="columns"><label>Fazenda<select id="farmFilter" onchange="renderReport()"><option value="">Todas</option>'+[...new Set(packages.map(s=>s.farm))].map(v=>option(v,v)).join('')+'</select></label><label>Brinco, RFID ou lote<input type="search" id="term" oninput="renderReport()" placeholder="Buscar nos lançamentos"></label></div><div id="totals"></div>'
 if(inspected)syncReportFarm(inspected.h.fazenda);else renderReport()
}
function syncReportFarm(name){
 const dropdown=$('farmFilter')
 if(dropdown.options&&![...dropdown.options].some(o=>o.value===name))dropdown.add(new Option(name,name))
 dropdown.value=name;renderReport()
}
function renderReport(){
 let farm=$('farmFilter').value,q=key($('term').value),n=0,p=0,v=0,issues=0
 let items=packages.map((s,i)=>{
 if(farm&&farm!==s.farm)return ''
 let data=s.records.filter(r=>!q||[r.id,r.rfid,r.local,r.loteIA].some(t=>key(t).includes(q)))
 if(q&&!data.length)return ''
 let detail=data.map(r=>{
 n++;let dg=r.values.Resultado||''
 if(dg.startsWith('1'))p++
 if(dg.startsWith('0'))v++
 if(r.issues.length)issues++
 return '<div class="panel"><b class="gold">'+esc(r.id)+'</b> · '+esc(r.loteIA||r.local)+Object.entries(r.values).map(([a,b])=>fact(a,b)).join('')+(r.issues.length?'<p class="issue">Pendência · '+esc(r.issues.join(' · '))+'</p>':'')+'</div>'
 }).join('')
 return '<details class="panel"><summary><b>'+esc(s.farm)+'</b> · '+esc(s.date)+' · '+data.length+' registros<br>'+esc(s.ops.join(' + '))+' · '+esc(s.team)+(s.base?'':' · Simulação')+'</summary><div class="dataList">'+detail+'</div>'+btn('Baixar sessão completa','saveSession('+i+')')+'</details>'
 }).join('')
 $('totals').innerHTML='<div class="kpis">'+[['Lançamentos',n],['DG prenhe',p],['DG vazia',v],['Com pendência',issues]].map(([a,b])=>'<div class="panel"><small>'+a+'</small><b>'+num(b)+'</b></div>').join('')+'</div><h2>Prenhez entre DG conclusivos · '+(p+v?Math.round(100*p/(p+v))+'%':'—')+'</h2><div class="meter"><span style="width:'+100*p/(p+v||1)+'%"></span><i style="width:'+100*v/(p+v||1)+'%"></i></div><h2>Sessões recebidas</h2>'+(items||'<p>Nenhuma sessão encontrada. Encerre um manejo no Curral e sincronize usando esta conta.</p>')
}
function saveSession(i){let a=document.createElement('a');a.download='Reprogen_'+i+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(packages[i])],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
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
function activate(packet){
 validateHerd(packet.dados)
 filters={};selection=[];matches=[];active=null;draft={};dirty=false
 activeBase=packet.envio;rows=packet.dados[1];counts={};lookup=Object.create(null)
 sessions=allSessions().filter(inFarm)
 rows.forEach((r,j)=>{
 lookup[key(r[8])]=j;if(r[4])lookup[key(r[4])]=j
 Object.keys(catalog).forEach(k=>{const name=value(r,k),c=counts[k]||(counts[k]=Object.create(null));c[name]=(c[name]||0)+1})
 })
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
 show('farms',pageHeading('Minhas fazendas','Escolha o rebanho para consultar ou iniciar o manejo.')+updatePanel()+
 '<section class="panel"><div id="herds">Buscando fazendas…</div><div id="cloudMessage" class="notice" role="status"></div></section>'+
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
 $('herds').innerHTML=(online?'':'<p>Sem conexão com a Central. Mostrando cópias locais.</p>')+
 (herdOptions.map((h,i)=>{
 const cached=local.find(x=>x.envio===h.envio)
 const label='<span><b>'+esc(h.fazenda)+'</b><p>'+num(h.animais)+' animais · '+(central?(cached?'Disponível offline':'Abrir e baixar'):cached?'No aparelho':'Baixar e abrir')+'</p></span>'+icon('go')
 return btn(label,(central?'inspectFarm(':'selectHerd(')+i+')','item')
 }).join('')||'<p>Nenhuma fazenda disponível. Importe um rebanho na Central ou atualize com internet.</p>')
 if(central){
 const preferred=herdOptions.findIndex(h=>h.fazenda===localStorage.getItem(storeKey+'.deskChoice'))
 if(herdOptions.length)await inspectFarm(preferred<0?0:preferred)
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
 ;[p]=await cloud('?tipo=eq.rebanho&select=envio,dados&envio=eq.'+h.envio)
 }
 if(!p||p.envio!==h.envio||validateHerd(p.dados)!==h.fazenda||p.dados[1].length!==h.animais)throw Error()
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
async function inspectFarm(i){
 const h=herdOptions[i],version=++reviewVersion,owner=userId(),root=$('study')
 if(!root||!h)return
 inspected=null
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
 inspected={h,animals:packet.dados[1],focus:null}
 herdDashboard()
 if($('deskFarm'))$('deskFarm').textContent=h.fazenda
 if($('deskSaved'))$('deskSaved').textContent=stored?'Rebanho salvo neste dispositivo':'Rebanho sem cópia offline'
 if(deskPage==='farms')deskNav('overview')
 
 }catch{if(version===reviewVersion)root.innerHTML='<p>Não foi possível abrir o cadastro. Verifique a conexão e selecione a fazenda novamente.</p>'}
}
function herdDashboard(){
 const {h,animals}=inspected
 if(!inspected.hist)indexWeights(inspected)
 const menus=[[21,'Localidade'],[59,'Lote de IA'],[42,'Lote reprodutivo'],[23,'Lote de avaliação'],[43,'Lote alimentar'],[1,'Sexo'],[65,'Último DG']].map(([k,label])=>{
 const values=[...new Set(animals.map(r=>value(r,k)).filter(Boolean))].sort((a,b)=>String(a).localeCompare(String(b),'pt-BR',{numeric:true}))
 return '<label>'+label+'<select id="db'+k+'" onchange="filterHerd()">'+option('','Todos')+values.map(v=>option(v,v)).join('')+'</select></label>'
 }).join('')
 $('study').innerHTML='<section class="panel"><small class="gold">CADASTRO IMPORTADO · '+new Date(h.criado).toLocaleDateString('pt-BR')+'</small><h2>'+esc(h.fazenda)+'</h2><div class="dbfilters">'+menus+'</div><label class="sp">Pesagens válidas · cadastro e Curral<select id="measurements" onchange="filterHerd()"><option value="">Todas</option><option value="2">Com evolução · 2 ou mais datas</option><option value="1">Uma data · precisa de outra pesagem</option><option value="0">Sem peso válido com data</option></select></label><div class="sync"><b>Indicadores do cadastro</b>'+btn('Limpar filtros','herdDashboard()')+'</div><div id="herdStats"></div><div id="lotWeight"></div><h2 id="searchTitle">Consulta individual</h2><label>Brinco, nome ou RFID<input type="search" id="animalSearch" placeholder="Digite a identificação" oninput="searchHerd()"></label><div id="herdList"></div><div id="animalFile"></div></section>'
 if($('farmFilter')&&$('totals'))syncReportFarm(h.fazenda)
 filterHerd()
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
 const model=inspected,selected=[1,21,59,65,42,23,43].map(k=>[k,$('db'+k).value])
 model.focus=null;$('animalFile').innerHTML=''
 const howMany=$('measurements').value
 const arr=model.filtered=model.animals.filter((r,i)=>(!howMany||String(model.weightClass[i])===howMany)&&selected.every(([k,v])=>!v||String(value(r,k))===v))
 const weights=arr.map(r=>model.hist.get(r).filter(p=>!p.conflict).at(-1)?.kg).filter(Boolean)
 const m=weights.length?(weights.reduce((a,b)=>a+b,0)/weights.length).toLocaleString('pt-BR',{maximumFractionDigits:1})+' kg':'—'
 $('herdStats').innerHTML='<div class="kpis">'+[['Animais',num(arr.length)],['Fêmeas',num(arr.filter(r=>r[1]==='FÊMEA').length)],['Machos',num(arr.filter(r=>r[1]==='MACHO').length)],['Peso médio¹',m]].map(([t,v])=>'<div class="panel"><small>'+t+'</small><b>'+v+'</b></div>').join('')+'</div><p>¹ Último peso disponível de '+num(weights.length)+' animais. As datas podem variar.</p><div class="columns">'+bars(arr,65,'Último diagnóstico registrado')+bars(arr,21,'Maiores grupos por localidade')+'</div><p>Toque em uma barra para filtrar. O último DG pode ser anterior à última cobertura.</p>'
 renderLot();searchHerd()
}
function searchHerd(){
 const model=inspected,q=key($('animalSearch').value),arr=model.filtered
 model.focus=null;$('animalFile').innerHTML=''
 const matches=arr.filter(r=>!q||[8,4,38].some(k=>key(r[k]).includes(q)))
 const exact=q&&matches.find(r=>key(r[8])===q||key(r[4])===q)
 if(exact)matches.unshift(...matches.splice(matches.indexOf(exact),1))
 model.matches=matches
 model.limit=12
 drawAnimals()
 if(exact)animalReport(0,false)
}
function drawAnimals(){
 const {matches,limit}=inspected
 $('herdList').innerHTML='<p>'+num(matches.length)+' encontrados</p><div class="animalRows">'+matches.slice(0,limit).map((r,i)=>btn('<strong>'+esc(r[8])+'</strong><span>'+esc([r[38],r[1],r[14],r[21]].filter(Boolean).join(' · '))+'</span>'+icon('go'),'animalReport('+i+')','item')).join('')+'</div>'+(matches.length>limit?btn('Mostrar mais','inspected.limit+=24;drawAnimals()'):'')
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
  const pts=historyFor(r,(byId.get(key(r[8]))||[]).filter(({z})=>!z.rfid||!r[4]||key(z.rfid)===key(r[4])))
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
function chartHtml(pts,lot,pos=pts.length-1,start=Math.max(0,pos-1)){
 if(!pts.length)return '<p>Sem pesagens válidas com data para esta seleção.</p>'
 const p=pts[pos],first=pts[0],last=pts.at(-1),id=lot?'lotPlot':'animalPlot'
 const lo=pts.reduce((a,x)=>Math.min(a,x.kg),Infinity),hi=pts.reduce((a,x)=>Math.max(a,x.kg),0)
 const xy=pts.map(t=>[65+466*(t.d-first.d)/(last.d-first.d||1),146-108*(t.kg-lo)/(hi-lo||1)])
 const line=xy.map(pair=>pair.join(',')).join(' ')
 const select=(i)=>'plotPick('+lot+','+i+')'
 const opt=(t,i,sel)=>'<option value="'+i+'" '+(i===sel?'selected':'')+'>'+brDay(t.d)+'</option>'
 const compare=pos?comparison(pts[start],p):null
 return '<div class="sync"><strong>'+brDay(p.d)+' · '+kgFmt(p.kg)+' kg</strong><span>'+(lot?p.weights.size+' pesados':esc(p.label))+'</span></div>'+
 '<svg viewBox="0 0 580 185" style="width:100%;max-height:300px;color:var(--green)" aria-label="Evolução do peso em kg">'+
 [lo,...(hi>lo?[hi]:[])].map(v=>{const y=146-108*(v-lo)/(hi-lo||1);return '<path d="M60 '+y+'H555" stroke="currentColor" opacity=".3"/><text y="'+(y+5)+'" x="2" font-size="15" fill="currentColor">'+kgFmt(v)+'</text>'}).join('')+
 '<polyline fill="none" stroke="currentColor" stroke-width="3" points="'+line+'"/>'+
 xy.map(([x,y],i)=>'<g style="cursor:pointer" onclick="'+select(i)+'"><circle cx="'+x+'" cy="'+y+'" r="'+(i===pos?9:5)+'" fill="'+(i===pos?'#f8c85d':'currentColor')+'"/><circle cx="'+x+'" cy="'+y+'" r="15" fill="transparent"><title>'+brDay(pts[i].d)+' · '+kgFmt(pts[i].kg)+' kg</title></circle></g>').join('')+
 '<g fill="currentColor" font-size="16"><text x="56" y="176">'+brDay(first.d)+'</text><text x="552" y="176" text-anchor="end">'+(pts.length>1?brDay(last.d):'')+'</text></g></svg>'+
 (pts.length>1?'<p>Toque em um ponto ou escolha as datas para comparar.</p><div class="columns">'+
 (pos?'<label>De<select onchange="plotPick('+lot+','+pos+',Number(this.value))">'+pts.slice(0,pos).map((t,i)=>opt(t,i,start)).join('')+'</select></label>':'')+
 '<label>Até<select onchange="'+select('Number(this.value)')+'">'+pts.map((t,i)=>opt(t,i,pos)).join('')+'</select></label></div>':'')+
 (compare?'<div aria-live="polite">'+fact('Ganho médio diário · '+compare.days+' dias',kgFmt(compare.gmd,3)+' kg/dia')+fact(lot?'Variação média · '+compare.n+' animais nas duas datas':'Variação de peso',kgFmt(compare.delta)+' kg')+'</div>':'<p>'+(pos?'Nenhum animal em comum nas duas datas. Escolha outro intervalo.':'Selecione uma data posterior para calcular o ganho.')+'</p>')+
 (lot?'<details><summary>Animais pesados em '+brDay(p.d)+'</summary><div style="max-height:240px;overflow:auto">'+[...p.weights].map(([tag,w],i)=>btn(esc(tag)+' · '+kgFmt(w)+' kg','openWeighed('+pos+','+i+')','item')).join('')+'</div></details>':'')
}
function openWeighed(pos,i){
 const tag=[...inspected.lot[pos].weights.keys()][i]
 $('animalSearch').value=tag;searchHerd();animalReport(0)
}
function plotPick(lot,i,from){
 const points=lot?inspected.lot:inspected.individual
 $(lot?'lotPlot':'animalPlot').innerHTML=chartHtml(points,lot,i,from)
}
function renderLot(){
 if(!inspected?.hist||!$('lotWeight'))return
 const m=inspected; m.lot=lotSeries(m)
 $('lotWeight').innerHTML='<section class="panel"><small class="gold">DESEMPENHO DO LOTE</small><h3>'+esc([59,42,23,43].map(k=>$('db'+k).value).filter(Boolean).join(' · ')||'Grupo filtrado')+' · '+num(m.filtered.length)+' animais</h3><div id="lotPlot">'+chartHtml(m.lot,true)+'</div><p>Média dos pesados em cada data. O ganho usa somente os mesmos animais nas duas datas. Agrupamento pelo lote do cadastro atual.'+(m.conflicts?' Pesagens divergentes excluídas (animal e data) — '+m.conflicts+'.':'')+(!loadedSessions?' Sessões do Curral ainda indisponíveis.':'')+'</p></section>'
}
function weightPerformance(points){
 const valid=points.filter(p=>!p.conflict)
 if(inspected)inspected.individual=valid
 return '<h3>Evolução do peso</h3><div id="animalPlot">'+chartHtml(valid,false)+'</div>'+points.map(p=>fact(brDay(p.d)+' · '+p.label,p.conflict?'Pesos divergentes · conferir':p.kg.toLocaleString('pt-BR')+' kg')).join('')
}
function animalReport(i,scroll=true){
 const r=inspected.matches[i],file=$('animalFile')
 inspected.focus=i
 const events=packages.filter(s=>s.base&&s.farm===r[0]).flatMap(s=>s.records.filter(z=>key(z.id)===key(r[8])&&(!z.rfid||!r[4]||key(z.rfid)===key(r[4]))).map(z=>({s,z}))).sort((a,b)=>a.s.date.localeCompare(b.s.date))
 const facts=keys=>keys.filter(k=>r[k]!=null&&r[k]!=='').map(k=>fact(cols[k],r[k])).join('')
 file.innerHTML='<article class="animalPaper"><div class="sync">'+btn('Voltar à busca','document.getElementById(&quot;animalSearch&quot;).focus()')+btn('Imprimir / Salvar PDF','window.print()','primary')+'</div><small class="gold">REPROGEN · '+esc(r[0])+'</small><h2>Animal '+esc(r[8])+'</h2><p>'+esc([r[38],r[1],r[14],r[13],r[21]].filter(Boolean).join(' · '))+'</p><div class="columns"><div>'+facts([4,10,27,28,59,61,65,67,69,71])+'</div><div>'+weightPerformance(historyFor(r,events))+'</div></div><h3>Manejos recebidos do Curral</h3>'+(events.slice().reverse().map(({s,z})=>'<section><b>'+esc(s.date.split('-').reverse().join('/'))+' · '+esc(s.ops.join(' + '))+'</b>'+Object.entries(z.values).filter(([,v])=>v).map(([k,v])=>fact(k,v)).join('')+'</section>').join('')||(loadedSessions?'<p>Sem sessões vinculadas a este animal.</p>':'<p>Sessões ainda não disponíveis. Confira a conexão antes de imprimir.</p>'))+
 [['Cadastro e genealogia',0,48],['Pesagens',48,55],['Sanidade',55,59],['Reprodução',59,72]].map(([t,a,b])=>'<details><summary>'+t+'</summary>'+facts(Array.from({length:b-a},(_,j)=>a+j))+'</details>').join('')+'<p>Cadastro importado em '+new Date(inspected.h.criado).toLocaleDateString('pt-BR')+' e lançamentos recebidos. O gráfico liga apenas as medições disponíveis.</p></article>'
 if(scroll)file.scrollIntoView({block:'start'})
}
boot()
