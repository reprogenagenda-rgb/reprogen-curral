'use strict'
let central=location.hash==='#central'||location.hash!=='#curral'&&/\/central(?:\.html)?\/?$/.test(location.pathname), authKey='rp.auth.1', endpoint='/rest/v1/rp_curral_pacotes'
let profile=JSON.parse(localStorage.getItem(authKey)||'null'),activeBase='',sending=false,packages=[],installEvent
const userId=()=>profile?.user.id
const fieldHome=home
let alternate=central?'<a href="#curral">Abrir Curral</a>':'<a href="#central">Abrir Central</a>'
function updateMode(){
 document.body.classList.toggle('central',central)
 document.title=central?'REPROGEN Central':'REPROGEN Curral'
 document.querySelector('.brand small').textContent=central?'CENTRAL':'CURRAL'
 home=central?dashboard:fieldHome
 alternate=central?'<a href="#curral">Abrir Curral</a>':'<a href="#central">Abrir Central</a>'
}
updateMode()
addEventListener('hashchange',()=>{
 if(!leave()){history.replaceState(null,'',central?'#central':'#curral');return}
 central=location.hash==='#central'||(!location.hash&&location.pathname.includes('central'))
 updateMode();boot()
})
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e})
function install(){if(installEvent){installEvent.prompt();installEvent=null}else alert('No Chrome do Android, abra o menu ⋮ e escolha Instalar aplicativo ou Adicionar à tela inicial. Use o endereço do Curral.')}
addEventListener('storage',e=>{if(e.key===authKey&&JSON.parse(e.newValue||'null')?.user.id!==userId()){dirty=false;location.reload()}})
function message(m){if($('cloudMessage'))$('cloudMessage').textContent=m}
function login(create=false){
 $('head').innerHTML='<div class="sync">'+alternate+'</div>'
 $('app').innerHTML='<section class="login"><div class="panel"><div class="symbol">'+icon('lock')+'</div><small class="gold">REPROGEN &nbsp; / &nbsp; '+(central?'CENTRAL':'CURRAL')+'</small><h1>'+(create?'Criar conta':central?'Acessar a Central':'Entrar no Curral')+'</h1><p>'+(central?'Acompanhe os manejos enviados do campo.':'Registre manejos e consulte animais no curral.')+'</p><form id="access"><label>E-mail<input id="email" type="email" required autocomplete="username" placeholder="seu@email.com"></label><label>Senha<input type="password" id="pass" required minlength="8" placeholder="Mínimo de 8 caracteres" autocomplete="'+(create?'new':'current')+'-password"></label><button class="primary">'+(create?'Cadastrar':'Entrar')+'</button><div class="notice" id="cloudMessage" role="status"></div></form><div class="sync">'+btn(create?'Já tenho conta':'Criar conta','login('+!create+')')+(central?'':btn('Instalar Curral','install()'))+'</div><p>Use a mesma conta no Curral e na Central. Entre apenas em um dispositivo de confiança. Dados locais permanecem no aparelho após sair.</p></div></section>'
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
 const token=profile.access_token
 localStorage.removeItem(authKey)
 request('/auth/v1/logout?scope=local',{},token).catch(()=>{}).finally(()=>location.reload())
 profile=null;login()
}
async function cloud(query='',body,target=endpoint){
 let a=JSON.parse(localStorage.getItem(authKey)||'null')
 if(!a||a.user.id!==userId())throw Error()
 if(a.expires_at*1000<Date.now()+60000){
 const r=await request('/auth/v1/token?grant_type=refresh_token',{refresh_token:a.refresh_token})
 if(!r.ok){if([400,401].includes(r.status)&&localStorage.getItem(authKey)===JSON.stringify(a)){localStorage.removeItem(authKey);location.reload()}throw Error()}
 const updated=await r.json()
 if(localStorage.getItem(authKey)!==JSON.stringify(a)||updated.user.id!==userId())throw Error()
 a=profile=updated;localStorage.setItem(authKey,JSON.stringify(a))
 }
 const r=await request(target+query,body,a.access_token)
 if(body&&r.status===409&&(await cloud('?select=envio&envio=eq.'+body.envio)).length)return
 if(!r.ok)throw Error()
 if(!body)return r.json()
}
function queue(){return allSessions().filter(s=>s.end&&!localStorage.getItem(storeKey+s.envio))}
function toolsBar(){return btn('Minhas fazendas','chooseFarm()','item')+'<div class="sync"><span id="status">'+(navigator.onLine?'Online':'Sem rede')+' · '+queue().length+' a enviar</span>'+btn('Sincronizar','sendPending()')+alternate+'</div>'}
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
async function dashboard(){
 show('home','<div class="sync">'+alternate+btn('Atualizar','dashboard()')+'</div><div class="hero">'+scene()+'<div class="cap gold">REPROGEN CENTRAL</div><h1>Manejos de campo</h1></div><section class="panel"><h2>Rebanhos da conta</h2><div id="herds">Buscando fazendas…</div></section><details class="panel"><summary>Importar rebanho para o Curral</summary><p>Selecione o JSON Reprogen com 72 colunas. A nova versão fica na sua conta. Depois, no Curral, abra Minhas fazendas e selecione a propriedade.</p><input id="herdFile" type="file" accept=".json"><button onclick="uploadHerd()">Validar e importar</button><div id="cloudMessage" class="notice"></div></details><div id="report" class="panel">Buscando sessões…</div>')
 try{
 listHerds()
 let result=[],batch
 do{batch=await cloud('?tipo=eq.sessao&select=dados&order=criado.desc,envio.desc&limit=100&offset='+result.length);result.push(...batch.map(p=>p.dados))}while(batch.length===100)
 if(!$('report'))return
 packages=result
 $('report').innerHTML='<div class="columns"><label>Fazenda<select id="farmFilter" onchange="renderReport()"><option value="">Todas</option>'+[...new Set(packages.map(s=>s.farm))].map(v=>option(v,v)).join('')+'</select></label><label>Brinco, RFID ou lote<input type="search" id="term" oninput="renderReport()" placeholder="Buscar nos lançamentos"></label></div><div id="totals"></div>'
 renderReport()
 }catch{if($('report'))$('report').textContent='Não foi possível obter as sessões. Verifique a rede e atualize.'}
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
 return '<div class="panel"><b class="gold">'+esc(r.id)+'</b> · '+esc(r.loteIA||r.local)+Object.entries(r.values).map(([a,b])=>fact(a,b)).join('')+esc(r.issues.join(' · '))+'</div>'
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
async function uploadHerd(){
 let dados,fazenda
 try{dados=JSON.parse(await $('herdFile').files[0].text());fazenda=validateHerd(dados)}
 catch{return message('Confira o arquivo JSON, as 72 colunas, a fazenda e se há brincos ou RFIDs repetidos.')}
 if(!confirm('Enviar '+dados[1].length+' animais de '+fazenda+' para a conta '+profile.user.email+'?'))return
 message('Enviando…')
 try{await cloud('',{tipo:'rebanho',fazenda,dados,envio:crypto.randomUUID()});message('Rebanho salvo. No Curral, abra Minhas fazendas.');listHerds()}
 catch{message('Falha ao enviar. Confira a conexão e o tamanho do arquivo.')}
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
 show('farms',pageHeading('Minhas fazendas','Escolha o rebanho para consultar ou iniciar o manejo.')+
 '<section class="panel"><div id="herds">Buscando fazendas…</div><div id="cloudMessage" class="notice" role="status"></div></section>'+
 '<div class="sync">'+btn('Atualizar','chooseFarm()')+alternate+'</div>'+btn('Usar demonstração · 8 animais','selectHerd(-1)')+btn('Minha conta','account()'))
 listHerds()
}
function farmShelf(){return JSON.parse(localStorage.getItem(storeKey+'.farms')||'[]')}
async function listHerds(){
 const id=++loadNumber,owner=userId(),local=farmShelf()
 let online=false,result=[]
 try{
 result=await cloud('?select=envio,fazenda,animais,criado&order=fazenda.asc',undefined,'/rest/v1/rp_curral_fazendas')
 online=true
 }catch{}
 if(id!==loadNumber||owner!==userId()||!$('herds'))return
 herdOptions=online?result:local
 $('herds').innerHTML=(online?'':'<p>Sem conexão com a Central. Mostrando cópias locais.</p>')+
 (herdOptions.map((h,i)=>{
 const cached=local.find(x=>x.envio===h.envio)
 const label='<span><b>'+esc(h.fazenda)+'</b><p>'+num(h.animais)+' animais · '+(cached?'No aparelho':central?'Abrir no Curral':'Baixar e abrir')+'</p></span>'+icon('go')
 return btn(label,'selectHerd('+i+')','item')
 }).join('')||'<p>Nenhuma fazenda disponível. Importe um rebanho na Central ou atualize com internet.</p>')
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
boot()
