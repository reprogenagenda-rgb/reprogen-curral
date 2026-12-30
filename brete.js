// Tela do brete · um animal por vez, com o mesmo passo a passo em todos os manejos.
// Número (usual ou eletrônico) → alerta, se houver → animal → Confirmar → próximo.
var ask=null,draftRow=null,linking='',renaming='',calfTag=false,undoData=null,gateMsg='',alertAct={}
var stripKeys={cat:13,raca:14},stripNames={lote:'Lote',cat:'Categoria',raca:'Raça',impl:'Implante'},stripFields={cat:'Categoria',raca:'Raça',impl:'Uso do dispositivo',lote:'Lote IATF'}
var femaleOps=['IATF','D0','DG final','DG 30–60','Parto','Ressinc','Aborto','Retirada']
var eccMain=['2.50','2.75','3.00','3.25','3.50','3.75','4.00'],eccRest=['1.00','1.25','1.50','1.75','2.00','2.25','4.25','4.50','4.75','5.00']
function comma(v){return String(v).replace('.',',')}
function tail(v){const d=chipKey(v).slice(-6);return d.slice(0,3)+' '+d.slice(3)}
function nice(v){v=String(v||'').replace(/^Usado(\d)/,'Usado $1');return v&&v===v.toUpperCase()&&/[A-ZÀ-Ý]{3}/.test(v)?v.toLowerCase().replace(/(^|[\s/(-])([a-zà-ý])(?=[a-zà-ý])/g,(m,a,b)=>a+b.toUpperCase()):v}
function tagSize(v,box){return 'style="--n:'+Math.max(3,Math.min(16,String(v).length))+'"'}
function rowAt(j){return j<0?draftRow:rows[j]}
function guide(s){return s.guia||{modo:'usual',regras:{}}}
function setGuide(patch){const next=JSON.parse(JSON.stringify(sessions));next[0].guia={...guide(next[0]),...patch};return put(next)}
// Sinais curtos, sintetizados no aparelho; nunca dependem da internet.
var alertSignals={ok:{tones:[[880,.10]],v:[40]},pending:{tones:[[660,.12],[660,.12]],v:[90,70,90]},identity:{tones:[[880,.12],[440,.18]],v:[130,80,130]},repro:{tones:[[1100,.16],[700,.16],[1100,.22]],v:[240,100,240,100,300]},error:{tones:[[440,.22],[330,.25]],v:[350,100,350]}}
function signalPrefs(){try{return {...{sound:true,vibration:true},...JSON.parse(localStorage.getItem('rp-alertas-v1')||'{}')}}catch{return {sound:true,vibration:true}}}
function setSignalPref(k,v){try{const p=signalPrefs();p[k]=!!v;localStorage.setItem('rp-alertas-v1',JSON.stringify(p))}catch{}}
function signalSettings(){const p=signalPrefs();return '<details class="panel"><summary>Som e vibração</summary><label><input type="checkbox" '+(p.sound?'checked':'')+' onchange="setSignalPref(\'sound\',this.checked)"> Som dos alertas</label><label><input type="checkbox" '+(p.vibration?'checked':'')+' onchange="setSignalPref(\'vibration\',this.checked)"> Vibração (se o aparelho permitir)</label><div class="grid">'+[['ok','Salvo'],['pending','Pendência'],['identity','Identificação'],['repro','Divergência reprodutiva'],['error','Erro']].map(([k,l])=>btn(l,'signalAlert(\''+k+'\')')).join('')+'</div></details>'}
function signalAlert(kind='identity'){
 const x=alertSignals[kind]||alertSignals.identity,p=signalPrefs()
 if(p.vibration)try{navigator.vibrate?.(x.v)}catch{}
 if(p.sound)try{
  const A=window.AudioContext||window.webkitAudioContext;if(!A)return
  const a=signalAlert.ctx||(signalAlert.ctx=new A());a.resume?.()?.catch?.(()=>{})
  let t=a.currentTime
  for(const [f,d] of x.tones){const o=a.createOscillator(),g=a.createGain();o.frequency.value=f;g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.16,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+d);t+=d+.08}
 }catch{}
}
function warn(){signalAlert('identity')}

// Lote · o manejo tem um lote ativo e cada animal tem o seu.
function activeLot(s){
 if(isExit(s.ops))return null
 if(s.ops.includes('D0')){const v=s.defaults?.['Lote IATF']||s.service?.['Lote IATF'];if(v)return {k:59,name:v}}
 for(const k of [59,42,21]){const v=s.filters[k];if(v&&!/^Sem /.test(v))return {k,name:v}}
 return null
}
function homeLot(r,k){return String((k===21?r[21]:k===42?reproductiveLot(r)||r[59]:r[59]||reproductiveLot(r))||'')}
function lotKey(s){return activeLot(s)?.k??(rows.some(r=>r[59])?59:rows.some(r=>r[42])?42:21)}
function lotWord(k){return k===21?'local':'lote'}
function lotNames(k){
 const p=tagPlan(),set=new Set(p.rows.map(r=>k===42?reproductiveLot(r):r[k]).filter(Boolean)),s=sessions[0],L=s&&!s.end&&!inDesk()?activeLot(s):null
 if(L?.k===k)set.add(L.name)
 return [...set].sort((a,b)=>String(a).localeCompare(String(b),'pt-BR',{numeric:true}))
}
// O lote de IA e o lote reprodutivo andam juntos na troca.
function lotFields(r,k,name){
 const c={},set=(f,v)=>{if(String((f===42?reproductiveLot(r):r[f])??'')!==String(v??''))c[f]=[r[f]||null,v||null]}
 set(k,name)
 if(k===21)return c
 const other=k===59?42:59,list=tagPlan().rows,of=(x,f)=>f===42?reproductiveLot(x):x[f],n={}
 for(const x of list)if(of(x,k)===name&&of(x,other))n[of(x,other)]=(n[of(x,other)]||0)+1
 const twin=Object.entries(n).sort((a,b)=>b[1]-a[1])[0]?.[0]
 if(twin)set(other,twin)
 else if(r[other])set(other,name)
 return c
}
// Conta no grupo quem veio nos filtros ou passou para o lote do manejo.
function inGroup(r,s){const L=activeLot(s);return inside(r,s.filters)||!!L&&key(homeLot(r,L.k))===key(L.name)&&onlyLotDiffers(r,s)}
function onlyLotDiffers(r,s){const k=activeLot(s)?.k;return !!k&&inside(r,Object.fromEntries(Object.entries(s.filters).filter(([f])=>+f!==k&&!(k!==21&&[42,59].includes(+f)))))}

// Início do manejo · como identificar, lote e protocolo.
function prepare(){
 const s=sessions[0],g=guide(s),d0=s.ops.includes('D0'),L=activeLot(s),k=lotKey(s)
 dirty=false;active=null;ask=null
 const card=(m,big,t,d)=>'<button type="button" class="brWay" id="way-'+m+'" aria-pressed="'+(g.modo===m)+'" onclick="pickWay(\''+m+'\')"><b class="num">'+big+'</b><strong>'+t+'</strong><span>'+d+'</span></button>'
 show('work','<section class="br brStart'+(s.ops.includes('Venda')?' sell':'')+'" id="gate"><div class="brTop">'+btn(icon('back'),'summary(0)','brBack')+'<span>'+esc(s.farm)+', '+esc(operationName(s))+'</span></div><h1>Como vai identificar os animais?</h1><div class="brWays">'+card('usual','3087','Número usual','Digitar o brinco visual')+card('chip','076 000 000 003 087','ID eletrônico','Ler o chip com o bastão')+'</div><div id="rdBox" role="status" hidden></div><button type="button" id="rdBtn" class="brSaleLine" onclick="testReader()" hidden>Testar bastão</button>'+(fieldNames(s).includes('Peso (kg)')?'<div id="scBox" role="status" hidden></div><button type="button" id="scBtn" class="brSaleLine" onclick="openScaleBox()">Ligar balança</button>':'')+
 (dgFree(s)?'':d0?lotControls(s):isExit(s.ops)?'<p class="brNote">'+(s.ops.includes('Morte')?'A causa se marca em cada animal.':'Destino e comprador se repetem no próximo animal.')+' Quem for lançado sai do rebanho.</p>'+(s.ops.includes('Venda')?'<div class="grid">'+priceBox(g,'cabeça')+'</div>':''):'<label class="brField">'+(k===21?'Local':'Lote')+' deste manejo<select id="prLot">'+option('','Toda a fazenda, sem alerta de '+lotWord(k),L?.name||'')+lotNames(k).map(x=>option(x,x,L?.name||'')).join('')+'</select></label><p class="brNote">Animal de outro '+lotWord(k)+' gera alerta.</p>')+
 (s.ops.includes('IATF')?gnrhBox():'')+
 '<div class="stick">'+btn(g===s.guia?'Continuar':'Começar','beginWork()','brMain ready')+'</div></section><section id="result"></section><div id="feedback" hidden></div>')
 prepare.modo=g.modo;reader.test=false;reader.odd='';paintReader()
 if($('scBox')){scale.open=false;paintScale();reopenScale()}
 if(s.ops.includes('IATF'))pickGnrh(g.gnrh||'')
}
function pickWay(m){prepare.modo=m;for(const x of ['usual','chip'])$('way-'+x).setAttribute('aria-pressed',String(x===m));paintReader()}
// GnRH na IATF: escolhido uma vez para o lote. '' repete o animal anterior.
const gnrhWays=[['SIM','Em todas','Já vem marcado em cada animal. Troque só em quem não aplicar.'],['SEMCIO','Só sem cio','Quem não deu cio já fica com GnRH.'],['','Igual à anterior','Marque na primeira. As próximas já vêm iguais.']]
function gnrhBox(){return '<div class="brAsk"><span class="brLab">GnRH na hora da IATF</span><div class="brPicks c3">'+gnrhWays.map(([v,t])=>'<button type="button" id="gnrh-'+v+'" onclick="pickGnrh(\''+v+'\')">'+t+'</button>').join('')+'</div></div><p class="brNote" id="gnrhNote"></p>'}
function pickGnrh(v){prepare.gnrh=v;for(const [k,,d] of gnrhWays){$('gnrh-'+k).setAttribute('aria-pressed',String(k===v));if(k===v)$('gnrhNote').textContent=d}}
function gnrhOf(cio){return {'CIO':'NÃO','NÃO CIO':'SIM'}[cio]||''}
function gnrhByCio(s,k){
 const names=fieldNames(s),e=k==='Cio'&&s.guia?.gnrh==='SEMCIO'&&$('v'+names.indexOf('GnRH'))
 if(e)e.value=gnrhOf($('v'+names.indexOf('Cio')).value)
}
// Venda na balança: Fica ou Vender em cada animal. Destino, comprador e preço se informam na primeira venda.
function canSell(s){return s.ops.some(k=>k==='Pesagem'||k==='Desmama')&&!isExit(s.ops)&&!s.ops.some(k=>['D0','IATF','Retirada','Ressinc'].includes(k))}
function isSold(s,z){return s.ops.includes('Venda')||z.values?.Venda==='SIM'}
const saleKeys=['Destino da venda','Comprador','Preço']
// Preço por quilo, por arroba (15 kg de carcaça, conforme o rendimento) ou por cabeça.
const saleUnits=['kg','@','cabeça']
function priceBox(g,unit){
 const u=g.precoPor||unit||'kg'
 return '<label>Preço (R$)<input id="salePrice" inputmode="decimal" autocomplete="off" value="'+esc(g.preco||'')+'"></label><label>Por<select id="saleUnit" onchange="paintYield()">'+saleUnits.map(x=>option(x,x==='@'?'@ (arroba)':x,u)).join('')+'</select></label><label id="yieldBox"'+(u==='@'?'':' hidden')+'>Rendimento da carcaça (%)<input id="saleYield" inputmode="decimal" autocomplete="off" value="'+esc(g.rendimento||'50')+'"></label>'
}
function paintYield(){$('yieldBox').hidden=$('saleUnit').value!=='@'}
function brNum(v){
 const t=String(v??'').replace(/[R$\s]/g,'');if(!t)return 0
 const n=Number(t.includes(',')?t.replace(/\./g,'').replace(',','.'):/^\d{1,3}(\.\d{3})+$/.test(t)?t.replace(/\./g,''):t);return Number.isFinite(n)&&n>0?n:0
}
function money(n){return n?'R$\u00a0'+n.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}):''}
function arrobas(v){return (Number(String(v['Peso (kg)']||'').replace(',','.'))||0)*brNum(v['Rendimento (%)'])/100/15}
function saleValue(v){
 const p=brNum(v['Preço']);if(!p)return 0
 return v['Preço por']==='cabeça'?p:v['Preço por']==='@'?p*arrobas(v):p*(Number(String(v['Peso (kg)']||'').replace(',','.'))||0)
}
// O preço grava junto a unidade e o rendimento que valiam na hora.
function priceTag(v,g,old){
 if(!v['Preço']){delete v['Preço por'];delete v['Rendimento (%)'];return v}
 const keep=old&&old['Preço']===v['Preço']&&old['Preço por'],u=keep?old['Preço por']:g.precoPor||'kg'
 v['Preço por']=u
 if(u==='@')v['Rendimento (%)']=keep?old['Rendimento (%)']:g.rendimento||'50';else delete v['Rendimento (%)']
 return v
}
function keepPrice(s){
 const g=s.guia,was=[g.preco,g.precoPor,g.rendimento].join('|')
 g.preco=$('salePrice').value.trim();g.precoPor=$('saleUnit').value||'kg';g.rendimento=g.precoPor==='@'?$('saleYield').value.trim()||'50':''
 const sold=s.records.filter(z=>isSold(s,z)),same=[g.preco,g.precoPor,g.rendimento].join('|')===was
 if(!sold.length||same||!g.preco)return
 const priced=sold.filter(z=>z.values['Preço']),all=priced.length&&confirm('Usar o preço novo também '+(priced.length>1?'nos '+num(priced.length)+' animais já vendidos':'no animal já vendido')+'?')
 for(const z of sold)if(all||!z.values['Preço']){z.values['Preço']=g.preco;priceTag(z.values,g);z.issues=z.issues.filter(x=>x!=='Conferir preço')}
}
function saleAsk(n,v){return '<div class="brAsk" data-k="Venda"><div class="brPicks c2" role="group" aria-label="Venda">'+[['NÃO','Fica'],['SIM','Vender']].map(([a,b])=>'<button type="button" data-n="'+n+'" data-v="'+a+'" aria-pressed="'+(a===v)+'" onclick="pickSold(this)">'+b+'</button>').join('')+'</div><button type="button" id="saleLine" class="brSaleLine" hidden onclick="openSale()"></button><input type="hidden" id="v'+n+'" value="'+v+'"></div>'}
function saleInput(k){return $('v'+fieldNames(sessions[0]).indexOf(k))}
function pickSold(b){
 const sell=b.dataset.v==='SIM',was=saleInput('Venda').value==='SIM'
 if(sell!==was)pickV(b)
 if(sell&&(was||!guide(sessions[0]).vendaOk))openSale()
}
function saleUnit(){
 const s=sessions[0],old=ask.rec&&!ask.repriced?previous(s,ask.j)?.values:null
 return old?.['Preço']&&old['Preço']===saleInput('Preço').value&&old['Preço por']||guide(s).precoPor||'kg'
}
function paintSale(){
 const e=$('saleLine');if(!e||!canSell(sessions[0]))return
 const [d,c,p]=saleKeys.map(k=>saleInput(k).value)
 e.hidden=saleInput('Venda').value!=='SIM'
 e.textContent=[d,c,p&&'R$ '+p+' por '+saleUnit()].filter(Boolean).join(' · ')||'Informar destino, comprador e preço'
}
var saleForm={}
function openSale(){
 const g=guide(sessions[0]),[d,c,p]=saleKeys.map(k=>saleInput(k).value)
 saleForm={destino:d,todos:g.venda==='TODOS'}
 $('brPick').innerHTML='<h2>Dados da venda</h2><p>Informe uma vez. Vale deste animal em diante.</p><div class="brSaleForm" onkeydown="if(event.key===&quot;Enter&quot;){event.preventDefault();doneSale()}"><div class="brPicks c2" role="group" aria-label="Destino da venda">'+lists['Destino da venda'].map((x,i)=>'<button type="button" id="saleTo'+i+'" aria-pressed="'+(x===d)+'" onclick="pickDest('+i+')">'+x+'</button>').join('')+'</div><div class="grid"><label class="wide">Comprador<input id="saleBuyer" autocomplete="off" value="'+esc(c)+'"></label>'+priceBox({...g,preco:p||g.preco,precoPor:p?saleUnit():g.precoPor})+'</div><button type="button" id="saleAll" class="brCheck" role="checkbox" aria-checked="'+saleForm.todos+'" onclick="allSold()"><i></i><span>Vender os próximos também</span></button></div>'+btn('Pronto','doneSale()','brMain ready')
 $('capture').classList?.add('picking');window.scrollTo(0,0)
}
function pickDest(i){
 const list=lists['Destino da venda'];saleForm.destino=saleForm.destino===list[i]?'':list[i]
 list.forEach((x,j)=>$('saleTo'+j).setAttribute('aria-pressed',String(x===saleForm.destino)))
}
function allSold(){saleForm.todos=!saleForm.todos;$('saleAll').setAttribute('aria-checked',String(saleForm.todos))}
function doneSale(){
 const next=JSON.parse(JSON.stringify(sessions)),s=next[0]
 s.guia={...guide(s),venda:saleForm.todos?'TODOS':'ALGUNS',vendaOk:true,destino:saleForm.destino,comprador:$('saleBuyer').value.trim()}
 fillSale(s);keepPrice(s)
 if(!put(next))return
 rebuild();ask.repriced=true
 saleInput('Destino da venda').value=s.guia.destino;saleInput('Comprador').value=s.guia.comprador;saleInput('Preço').value=s.guia.preco
 dirty=true;closePick();paintOk()
}
// Destino e comprador informados depois completam quem já foi vendido sem eles.
function fillSale(s){
 for(const z of s.records)if(z.values.Venda==='SIM'){
  if(s.guia.destino&&!z.values['Destino da venda']){z.values['Destino da venda']=s.guia.destino;z.issues=z.issues.filter(x=>x!=='Destino da venda')}
  if(s.guia.comprador&&!z.values.Comprador)z.values.Comprador=s.guia.comprador
 }
}
function saleFacts(s){
 const all=s.records.filter(z=>isSold(s,z));if(!all.length)return ''
 const by={};for(const z of all)(by[z.values.Comprador||'']??=[]).push(z)
 const text=a=>{const kg=a.map(z=>Number(String(z.values['Peso (kg)']||'').replace(',','.'))).filter(x=>x>0),t=kg.reduce((x,y)=>x+y,0),f=x=>x.toLocaleString('pt-BR',{maximumFractionDigits:1})
  return num(a.length)+(a.length>1?' animais':' animal')+(kg.length?' · '+f(t)+' kg · média '+f(t/kg.length)+' kg':'')+(kg.length&&kg.length<a.length?' · '+num(a.length-kg.length)+' sem peso':'')}
 const worth=a=>a.map(z=>saleValue(z.values)).filter(x=>x>0),sum=a=>a.reduce((x,y)=>x+y,0)
 const paid=worth(all),at=all.filter(z=>z.values['Preço por']==='@'),yields=[...new Set(at.map(z=>z.values['Rendimento (%)']))]
 const names=Object.keys(by)
 return fact('Vendidos',text(all))+(at.length?fact('Arrobas',sum(at.map(z=>arrobas(z.values))).toLocaleString('pt-BR',{maximumFractionDigits:2})+' @'+(yields.length===1?' · rendimento '+yields[0]+'%':'')):'')+
 (paid.length?fact('Valor da venda',money(sum(paid))+' · média '+money(sum(paid)/paid.length)+(paid.length<all.length?' · '+num(all.length-paid.length)+' sem valor':'')):'')+
 (names.length>1?names.map(k=>fact(k||'Sem comprador',text(by[k])+(worth(by[k]).length?' · '+money(sum(worth(by[k]))):''))).join(''):'')
}
function gnrhFacts(s){
 if(!s.ops.includes('IATF')||!s.records.length)return ''
 const n=v=>s.records.filter(z=>(z.values.GnRH||'')===v).length,a=[['SIM','com'],['NÃO','sem'],['','não marcado']].filter(([v])=>n(v)).map(([v,t])=>num(n(v))+' '+t)
 return fact('GnRH na IATF',a.join(' · '))
}
// O que valia para o lote e ficou em branco é completado em quem já passou. Resposta já dada não muda.
const lotKeys=['Protocolo','Fabricante','Indução','Protocolo de indução']
function fillLot(s){
 for(const z of s.records)if(hasD0(s,z))for(const k of lotKeys){
  const v=s.defaults[k];if(!v||z.values[k]||k==='Protocolo de indução'&&z.values['Indução']!=='SIM')continue
  z.values[k]=v;z.issues=z.issues.filter(x=>x!==k)
  if(k==='Indução'&&v==='SIM'&&!z.issues.includes('Protocolo de indução'))z.issues.push('Protocolo de indução')
 }
}
// Correções são novos pacotes, nunca sobrescrevem uma sessão já encerrada.
function correctionView(z){return {values:z.values||{},issues:z.issues||[],iaRef:z.iaRef||'',iaSnapshot:z.iaSnapshot||null}}
function fixSignature(v){return JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x)}
function applyCorrections(pool){
 const out=pool.map(t=>t),map=new Map(out.map((t,i)=>[t.envio,i]))
 const edits=pool.filter(t=>t.end&&t.ops?.length===1&&t.ops[0]==='Correção de pendência'&&t.correction).sort((a,b)=>String(a.start).localeCompare(String(b.start))||String(a.envio).localeCompare(String(b.envio)))
 for(const e of edits){
  const c=e.correction,i=map.get(c.target),t=out[i];if(!t||!t.end||t.farm!==e.farm||t.base!==e.base||!fixKinds.includes(c.kind))continue
  if(c.kind==='Dados do serviço D0'){
   if(fixSignature(t.service||{})!==fixSignature(c.beforeService||{})){out[i]={...t,records:t.records.map(z=>({...z,issues:[...new Set([...z.issues,'Conferir correções concorrentes'])]}))};continue}
   const service={...t.service};for(const k of ['Estado','Município','Estação','Regional'])if(!service[k]&&typeof c.afterService?.[k]==='string')service[k]=c.afterService[k].trim()
   if(['Estado','Município','Estação','Regional'].some(k=>!service[k]))continue
   out[i]={...t,service,records:t.records.map(z=>z.issues.includes(c.kind)?{...z,issues:z.issues.filter(x=>x!==c.kind),corrections:[...(z.corrections||[]),{envio:e.envio,kind:c.kind,team:e.team,time:e.start}]}:z)};continue
  }
  const indices=t.records.flatMap((z,j)=>key(z.idAnterior||z.id)===key(c.id)&&String(z.time||'')===c.time&&(!c.rfid||!z.rfid||chipKey(c.rfid)===chipKey(z.rfid))?[j]:[])
  if(indices.length!==1)continue
  const j=indices[0],z=t.records[j],before=correctionView(z),conflict=fixSignature(before)!==fixSignature(c.before)
  const records=t.records.slice()
  if(conflict){records[j]={...z,issues:[...new Set([...z.issues,'Conferir correções concorrentes'])]}}
  else if(c.after&&Array.isArray(c.after.issues)&&c.after.values&&c.after.issues.every(x=>typeof x==='string')){
   records[j]={...z,values:c.after.values,issues:c.after.issues,iaRef:c.after.iaRef||'',iaSnapshot:c.after.iaSnapshot||null,corrections:[...(z.corrections||[]),{envio:e.envio,kind:c.kind,team:e.team,time:e.start}]}
  }else continue
  out[i]={...t,records}
 }
 return out
}
var fixDraft=null
// O texto acessível da ação permanece estável. O chip fica visível e na descrição.
function pendingIdentityButton(z,fn){
 const a=nowOf(z),label=esc(showName(a.id)+' · Corrigir'),desc=esc(chipText(z.rfid===undefined?undefined:a.rfid))
 return btn(recordIdentity(z)+' · Corrigir',fn,'item').replace('<button ','<button aria-label="'+label+'" aria-description="'+desc+'" ')
}
function pendingBox(s){
 const p=pending(s);if(!p.length)return editRequests(s)+'<h2>Informações pendentes</h2><p>Nenhuma pendência.</p>'
 const n={};for(const z of p)for(const k of new Set(z.issues))n[k]=(n[k]||0)+1
 const lot=!s.end&&s.ops.includes('D0')&&lotKeys.some(k=>n[k]),i=sessions.findIndex(t=>t.envio===s.envio)
 return editRequests(s)+'<h2>Informações pendentes</h2>'+(s.end?'':'<p>Não impedem o manejo. Complete quando puder.</p>')+
 Object.entries(n).sort((a,b)=>b[1]-a[1]).map(([k,q])=>'<details><summary><span>'+esc(k)+'</span><b>'+num(q)+(q>1?' animais':' animal')+'</b></summary>'+p.filter(z=>z.issues.includes(k)).map(z=>s.end&&fixKinds.includes(k)?pendingIdentityButton(z,'openPendingFix('+i+','+s.records.indexOf(z)+','+fixKinds.indexOf(k)+')'):(!s.end?pendingIdentityButton(z,'work();openRow('+lookup[key(nowOf(z).id)]+')'):recordIdentity(z)+fact('Pendência','Revisão técnica necessária'))).join('')+'</details>').join('')+
 (lot?btn('Completar o protocolo do lote','prepare()'):'')+'<details><summary>Ver por animal · '+num(p.length)+'</summary>'+p.map(z=>s.end?'<div class="panel">'+recordIdentity(z)+''+z.issues.map(k=>fixKinds.includes(k)?btn(esc(k),'openPendingFix('+i+','+s.records.indexOf(z)+','+fixKinds.indexOf(k)+')','item'):fact('Pendência',k)).join('')+'</div>':btn(recordIdentity(z)+esc(z.issues.join(', ')),'work();openRow('+lookup[key(nowOf(z).id)]+')','item')).join('')+'</details>'
}
function openPendingFix(i,j,k){
 if(!leave()||!quickAllowed())return
 const raw=sessions[i],s=cycles().find(t=>t.envio===raw?.envio)||raw,z=s?.records[j],kind=fixKinds[k]
 if(!s?.end||!z?.issues.includes(kind)||!s.envio)return
 fixDraft={i,j,k,scope:quickScope(),stored:quickStored(),target:s.envio,before:JSON.stringify(correctionView(z))}
 let html=''
 if(['Ciclicidade','Ciclicidade DG'].includes(kind))html='<label>'+kind+'<select id="fixValue">'+option('','Selecione','')+lists[kind].map(x=>option(x,x)).join('')+'</select></label>'
 else if(kind==='Dados do serviço D0')html='<p>Completar os dados em branco de toda esta sessão, sem alterar os já informados.</p>'+['Estado','Município','Estação','Regional'].map((name,n)=>'<label>'+name+'<input id="fixSvc'+n+'" value="'+esc(s.service?.[name]||'')+'"'+(s.service?.[name]?' readonly':'')+'></label>').join('')
 else if([reproReviewIssue,'Conferir possível perda gestacional'].includes(kind))html='<label>Resultado da revisão<input id="fixNote" placeholder="Confirmação e conduta" maxlength="300"></label>'
 else if(isDiagnosis(s.ops))html=cyclePick(s,z,'IATF','iaRef')+gestPanel(z.values,'fixGest')
 show('pendingFix',pageHeading('Corrigir pendência',s.date)+recordIdentity(z)+'<div class="panel"><h2>'+esc(kind)+'</h2>'+html+'<label>Responsável<input id="fixTeam" value="'+esc(who())+'"></label></div>'+btn('Salvar correção','savePendingFix()','primary')+btn('Voltar','summary('+i+')','item'))
 if($('iaRef')){const refresh=()=>gestRefresh(s.date,true,$('iaRef').value,'fixGest');$('iaRef').onchange=refresh;$('fixGestBox').oninput=refresh;refresh()}
}
function savePendingFix(){
 const d=fixDraft;if(!d||!quickAllowed()||JSON.stringify(d.scope)!==JSON.stringify(quickScope())||d.stored!==quickStored()||!quickLocalOk(d.stored))return alert('A sessão mudou. Reabra as pendências.')
 const raw=sessions[d.i],s=cycles().find(t=>t.envio===d.target),z=s?.records[d.j],kind=fixKinds[d.k]
 if(!s||raw?.envio!==d.target||!z?.issues.includes(kind)||JSON.stringify(correctionView(z))!==d.before)return alert('A pendência mudou. Reabra a sessão.')
 const team=$('fixTeam').value.trim();if(!team)return alert('Informe o responsável.')
 const before=correctionView(z),after=JSON.parse(JSON.stringify(before)),v=after.values;let servicePatch=null
 if(['Ciclicidade','Ciclicidade DG'].includes(kind)){const value=$('fixValue').value;if(!lists[kind].includes(value))return alert('Selecione a informação.');v[kind]=value}
 else if([reproReviewIssue,'Conferir possível perda gestacional'].includes(kind)){const note=$('fixNote').value.trim();if(!note)return alert('Informe a conclusão da revisão.');v[kind===reproReviewIssue?'Revisão da retificação':'Revisão de perda gestacional']=note}
 else if(kind==='Dados do serviço D0'){const afterService={...s.service};['Estado','Município','Estação','Regional'].forEach((name,n)=>{if(!afterService[name])afterService[name]=$('fixSvc'+n).value.trim()});if(['Estado','Município','Estação','Regional'].some(name=>!afterService[name]))return alert('Complete os dados do serviço.');servicePatch={beforeService:s.service||{},afterService}}
 else{
  const ref=$('iaRef')?.value;if(!ref)return alert('Não há vínculo inequívoco. Confira o histórico antes de corrigir.')
  if(['natural','unknown'].includes(ref)){if(!/^1/.test(v.Resultado))return alert('Origem gestacional exige DG positivo.');const g=gestRead('fixGest');if(g[gestKeys[0]]&&!gestEstimate(s.date,g[gestKeys[0]],g[gestKeys[1]],g[gestKeys[2]]))return alert('Confira a idade informada.');if(ref==='unknown')g[gestKeys[3]]='';Object.assign(v,g);v['Origem da prenhez']=ref==='natural'?'Repasse':'';after.iaSnapshot=null}
  else{if(!gestCanSave(s.date,v.Resultado,ref,'fixGest'))return alert('Confira a idade e a origem da gestação.');const a=autoIa(s,z);if(a.ref!==ref)return alert('IATF não identificada automaticamente.');const ia=cycles().find(t=>t.envio===ref&&t.farm===s.farm),item=ia?.records.find(x=>cycleMatch(s,z,ia,x));if(!item)return alert('IATF não localizada.');for(const k of gestKeys)delete v[k];gestCapture(v,after.issues,s.date,ref,'fixGest');v['Origem da prenhez']=linkedOrder(s,z,ref);after.iaSnapshot=ref.startsWith('ficha:')?{date:ia.date,lot:item.loteIA,values:item.values}:null}
  after.iaRef=ref;after.issues=after.issues.filter(x=>!['Vincular IATF','Conferir histórico da IATF','Origem da prenhez','Conferir idade gestacional'].includes(x))
 }
 after.issues=after.issues.filter(x=>x!==kind)
 const now=new Date().toISOString(),e={envio:crypto.randomUUID(),base:s.base,farm:s.farm,date:s.date,start:now,end:now,team,ops:['Correção de pendência'],filters:{},expected:0,records:[],correction:{target:s.envio,id:z.idAnterior||z.id,rfid:z.rfid||'',time:String(z.time||''),kind,before,after,...servicePatch}}
 // Record remains in the immutable original session; new packet enters existing offline queue.
 const next=sessions.slice();next.splice(next[0]&&!next[0].end?1:0,0,e);if(!put(next))return
 fixDraft=null;dirty=false;rebuild();summary(sessions.findIndex(t=>t.envio===s.envio));if(typeof sendPending==='function')sendPending()
}
function beginWork(){
 const next=JSON.parse(JSON.stringify(sessions)),s=next[0],lot=$('prLot')?.value,k=lotKey(s),now=activeLot(s)?.name||''
 s.guia={regras:{},...s.guia,modo:prepare.modo||'usual'}
 if(s.ops.includes('IATF'))s.guia.gnrh=prepare.gnrh||''
 if(s.ops.includes('Venda')&&$('salePrice'))keepPrice(s)
 if(s.ops.includes('D0')&&$('lot0')){
  const before=s.defaults;s.defaults=Object.fromEntries(d0Keys.map((k,i)=>[k,$('lot'+i).value.trim()]))
  if(before)for(const k of d0Keys)if(s.defaults[k]&&key(before[k])!==key(s.defaults[k]))s.loteDesde={...s.loteDesde,[k]:s.records.length}
  fillLot(s)
 }
 else if(!dgFree(s)&&!s.ops.includes('D0')&&!isExit(s.ops)&&lot!=null&&lot!==now){
  s.filters={...s.filters};for(const f of k===21?[21]:[59,42])delete s.filters[f]
  if(lot)s.filters[k]=lot
  const past=new Set(s.records.map(z=>key(nowOf(z).id)));s.expected=rows.filter(r=>inside(r,s.filters)&&(alive(r)||past.has(key(r[8])))).length
 }
 if(put(next))work()
}
const d0Keys=['Lote IATF','Protocolo','Fabricante','Uso do dispositivo','Categoria','Raça','Indução','Protocolo de indução','Ordem IATF','Ressincronização']
const conceptProtocolCodes=[...Array.from({length:15},(_,i)=>String(i+1)),'5PGF2X','6PGF2X','15PGF2X',...Array.from({length:6},(_,i)=>(i+1)+'PGF0')]
const conceptBrands=['Agener','Zoetis','Ourofino','MSD','GlobalGen','MISTO']
// O que se repete no D0. A resposta do animal anterior segue até alguém trocar. Trocou no lote, vale o lote dali em diante.
function lastD0(s,rec,from=0){return s.records.slice(from).filter(z=>z!==rec&&hasD0(s,z)).at(-1)}
function keepD0(s,rec,k){return lastD0(s,rec,s.loteDesde?.[k]||0)?.values[k]||s.defaults?.[k]||''}
// O último D0 da fazenda, dos 60 dias anteriores, preenche a tela do lote para conferir.
function farmD0(s){
 const list=cycles().filter(t=>t.envio!==s.envio&&t.end&&t.farm===s.farm&&t.date<=s.date&&Date.parse(s.date)-Date.parse(t.date)<=60*864e5).sort((a,b)=>b.date.localeCompare(a.date)||String(b.end).localeCompare(String(a.end)))
 for(const t of list){const z=t.records.filter(z=>hasD0(t,z)&&z.values.Protocolo).at(-1);if(z)return {date:t.date,values:Object.fromEntries(lotKeys.filter(k=>z.values[k]).map(k=>[k,z.values[k]]))}}
 return null
}
// IATFs da matriz neste ciclo: depois do último parto ou aborto e nos últimos 200 dias. A mesma data conta uma vez.
function cycleIas(s,r,pool){
 const own=pool.filter(t=>t.envio!==s.envio&&t.end&&t.farm===s.farm&&t.date<s.date).flatMap(t=>(t.records||[]).filter(z=>cycleMatch(s,r,t,z)).map(z=>({t,z})))
 const row=rows.find(x=>key(x[8])===key(r.id)),born=String(row?.[69]||'').split('/').reverse().join('-')
 const cut=[born,...own.filter(e=>e.t.ops.some(k=>k==='Parto'||k==='Aborto')).map(e=>e.t.date)].filter(d=>/^\d{4}-\d\d-\d\d$/.test(d)&&d<=s.date).sort().at(-1)||''
 const seen=new Set()
 return own.filter(e=>e.t.ops.includes('IATF')&&e.t.date>cut&&Date.parse(s.date)-Date.parse(e.t.date)<=200*864e5).sort((a,b)=>a.t.date.localeCompare(b.t.date)).filter(e=>!seen.has(e.t.date)&&seen.add(e.t.date))
}
// Próxima ordem pelo histórico. Ordem gravada na IATF anterior é certa; sem ela, vale a contagem.
function nextOrder(s,r,pool,ref){
 const list=cycleIas(s,r,pool),e=list.find(x=>x.t.envio===ref)||list.at(-1),known=Number(linkedOrder(s,r,ref,pool).slice(4)||e&&linkedOrder(s,r,e.t.envio,pool).slice(4))||0
 return {n:known?known+1:list.length?list.length+1:0,known:!!known,date:e?.t.date||''}
}
function suggestOrder(s,r,rec,pool,ref){
 const combo=isDiagnosis(s.ops),h=nextOrder(s,r,pool,ref),lot=s.defaults?.['Ordem IATF']||'',name=n=>n>0&&n<=5?'IATF'+n:''
 if(h.n)return name(h.known?h.n:Math.max(h.n,Number(lot.slice(4))||0))
 // Sem histórico, segue a anterior. No D0 simples, só a ordem que alguém escolheu, não a que veio do histórico dela.
 const past=s.records.slice(s.loteDesde?.['Ordem IATF']||0).filter(z=>z!==rec&&hasD0(s,z)&&z.values['Ordem IATF']),last=past.at(-1)
 if(last&&(combo||name(nextOrder(s,last,pool,'').n)!==last.values['Ordem IATF']))return last.values['Ordem IATF']
 return lot||(combo?'':'IATF1')
}
// Protocolo em uma linha só. Abre quando falta algo e mostra o que vai ser gravado.
const protoAsks=['Protocolo','Fabricante','Indução','Protocolo de indução','Ordem IATF','Ressincronização']
function protoField(n,k,v){
 if(k==='Fabricante'){
  v=conceptBrands.find(x=>key(x)===key(v))||v
  const list=v&&!conceptBrands.includes(v)?[...conceptBrands,v]:conceptBrands
  return '<div class="brAsk" data-k="Fabricante"><span class="brLab">Fabricante</span><div class="brPicks c3">'+list.map(x=>'<button type="button" data-n="'+n+'" data-v="'+esc(x)+'" aria-pressed="'+(x===v)+'" onclick="pickV(this)">'+esc(x==='MISTO'?'Misto':x)+'</button>').join('')+btn('Outro','otherBrand('+n+')')+'</div><input type="hidden" id="v'+n+'" aria-label="Outro fabricante" placeholder="Nome do fabricante" autocomplete="off" value="'+esc(v)+'"></div>'
 }
 if(k==='Indução')return picks(n,k,[['NÃO','Sem indução'],['SIM','Com indução']],v,'c2')
 if(k==='Ordem IATF')return picks(n,k,lists[k].map(x=>[x,x.slice(4)+'ª']),v,'c5','Ordem da IATF')
 return '<label class="brAsk" data-k="'+esc(k)+'"><span class="brLab">'+esc(k)+'</span>'+conceptInput(k,'v'+n,v).replace('<input ','<input onfocus="this.select()" autocomplete="off" ')+'</label>'
}
function otherBrand(n){const e=$('v'+n);e.type='text';e.value='';syncPicks();paintOk();e.focus()}
function protoCard(html){return '<details class="brCard" id="protoCard"><summary><span><small id="protoTop"></small><b id="protoTxt"></b></span><em>Trocar</em></summary><div class="protoBody">'+html+'</div></details>'}
function paintProto(first){
 const card=$('protoCard'),s=sessions[0];if(!card||!ask||!s.ops.includes('D0'))return
 const v=k=>String(fieldEl(s,k)?.value||'').trim(),last=lastD0(s,ownRecord(s)),txt=[v('Protocolo')&&'Protocolo '+v('Protocolo'),v('Fabricante'),v('Indução')==='SIM'?'Com indução'+(v('Protocolo de indução')?' '+v('Protocolo de indução'):''):'',v('Ordem IATF'),v('Ordem IATF')&&v('Ordem IATF')!=='IATF1'&&v('Ressincronização')].filter(Boolean)
 const miss=['Protocolo','Fabricante','Indução','Ordem IATF'].filter(k=>!v(k))
 $('protoTop').textContent=miss.length?'Falta '+miss.map(k=>k==='Ordem IATF'?'ordem':k.toLowerCase()).join(', '):last&&lotKeys.every(k=>key(last.values[k])===key(k==='Protocolo de indução'&&v('Indução')!=='SIM'?'':v(k)))?'Igual ao anterior':'Protocolo do animal'
 $('protoTxt').textContent=txt.join(' · ')||'Preencher uma vez'
 // Faltando algo, abre antes do CL e do ECC. Completo, fica em uma linha depois deles.
 if(first){card.open=miss.length>0;card.classList?.toggle('done',!miss.length)}
}
function ownRecord(s){return ask.j<0?null:previous(s,ask.j)}
function conceptSuggestions(k,id){
 const options=k==='Protocolo'?[...conceptProtocolCodes,...conceptProtocolCodes.filter(x=>/^\d+$/.test(x)).flatMap(x=>['X','RB','FSH'].map(h=>x+h))]:k==='Fabricante'?conceptBrands:[]
 return options.length?' list="'+id+'List"><datalist id="'+id+'List">'+options.map(x=>option(x,x)).join('')+'</datalist':''
}
function conceptInput(k,id,v){
 const dl=conceptSuggestions(k,id)
 return '<input id="'+id+'" value="'+esc(v)+'"'+(dl||'')+'>'
}
function lotControls(s){
 const near=s.filters[42]?rows.find(r=>reproductiveLot(r)===s.filters[42]&&r[59])?.[59]||s.filters[42]:''
 const old=s.defaults?null:farmD0(s),data=s.defaults||{...old?.values,'Lote IATF':s.service?.['Lote IATF']||s.filters[59]||near||'','Ordem IATF':isDiagnosis(s.ops)?'':'IATF1'}
 return '<section id="lotSettings"><h2>Lote e protocolo</h2><p>Valem para todos. O que mudar em um animal segue para os próximos.</p>'+(old?'<p class="gold">Protocolo igual ao D0 de '+frDia(old.date)+'. Confira.</p>':'')+'<div class="grid">'+d0Keys.map((k,i)=>{
 const v=data[k]||''
 return '<label>'+(k==='Uso do dispositivo'?'Implante':k)+(lists[k]?'<select id="lot'+i+'">'+option('','Selecione',v)+lists[k].map(x=>option(x,x,v)).join('')+'</select>':i?conceptInput(k,'lot'+i,v):'<input id="lot'+i+'" value="'+esc(v)+'" list="lotList">')+'</label>'
 }).join('')+'</div><datalist id="lotList">'+lotNames(59).map(x=>option(x,x)).join('')+'</datalist></section>'
}

// Número do animal.
function countText(s){
 if(dgFree(s)){const n=dgExamined(s);return num(n)+(n===1?' examinada':' examinadas')}
 if(isExit(s.ops)){const n=s.records.length,w=s.ops.includes('Morte')?'morte':'venda';return num(n)+' '+w+(n===1?'':'s')}
 const out=s.records.filter(z=>z.deFora||z.issues.includes('Fora do grupo')).length
 return num(s.records.length-out)+' de '+num(s.expected)+(out?', '+num(out)+' de fora':'')
}
function work(msg){
 var s=sessions[0];if(!s||s.end)return home();
 if(!s.guia)return prepare()
 dirty=false;active=null;ask=null
 const L=activeLot(s)
 show('work','<section class="br" id="gate"><div class="brTop">'+btn(icon('back'),'summary(0)','brBack')+'<button type="button" class="brWhat" onclick="prepare()">'+esc(operationName(s)+(s.date===localDay()?'':' de '+shortDay(s.date))+(L?', '+L.name:''))+'</button><span id="brCount">'+countText(s)+'</span></div><div id="brWayBar"></div>'+
 '<div class="brBox" onclick="focusQ()"><div id="brSaved"></div><div id="brBig" class="num" aria-hidden="true"></div><div id="brHint" role="status"></div><input id="q" inputmode="none" aria-label="Número do animal" autocomplete="off" autocapitalize="characters" enterkeyhint="go" oninput="typed()" onkeydown="if(event.key===&quot;Enter&quot;){event.preventDefault();search()}"></div>'+
 '<div id="brHits" role="group" aria-label="Números parecidos" hidden></div>'+
 '<div class="brKeys">'+['1','2','3','4','5','6','7','8','9','ABC','0','⌫'].map(k=>'<button type="button" data-k="'+k+'" aria-label="'+({ABC:'Letras','⌫':'Apagar'}[k]||k)+'" onpointerdown="event.preventDefault()" onclick="tapKey(\''+k+'\')">'+k+'</button>').join('')+'</div>'+
 '<button type="button" id="brGo" class="brMain" onclick="search()">Continuar</button></section><section id="result"></section><div id="feedback" role="status" hidden></div>')
 gateMsg='';$('q').value=''
 if(msg)$('feedback').textContent=msg
 $('brSaved').innerHTML=msg?'<div class="brOk"><span>'+esc(msg.replace(/^✓ /,''))+'</span>'+(undoReady()?btn('Desfazer','undoLast()'):'')+'</div>':''
 paintGate();focusQ()
}
function focusQ(){const q=$('q');if(q?.focus)q.focus({preventScroll:true})}
function paintGate(){
 const s=sessions[0],g=guide(s),q=String($('q').value||''),chip=g.modo==='chip'&&!linking&&!renaming,d=q.replace(/[\s.\-]/g,'')
 $('brWayBar').innerHTML=linking?'<div class="brLink"><div><b>Chip '+tail(linking)+' sem animal</b><span>Digite o número usual dele</span></div>'+btn('Ignorar','dropLink()')+'</div>':
 renaming?'<div class="brLink"><div><b>'+(calfTag?'Brinco':'Número')+' novo: '+esc(renaming)+'</b><span>'+(calfTag?'Digite o número da mãe':'Digite o número antigo ou leia o chip')+'</span></div>'+btn('Voltar','dropLink()')+'</div>':
 '<div class="brMode" role="group" aria-label="Como identificar o animal">'+[['usual','Número usual'],['chip','ID eletrônico']].map(([m,t])=>'<button type="button" aria-pressed="'+(g.modo===m)+'" onclick="setWay(\''+m+'\')"><i></i>'+t+'</button>').join('')+'</div>'
 const big=$('brBig'),n=chip&&/^\d+$/.test(d)?d.replace(/(\d{3})(?=\d)/g,'$1 '):key(q)
 big.className='num'+(q?'':chip?' wait':' empty')
 big.innerHTML=q?esc(n):chip?'<svg viewBox="0 0 84 84" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"><path d="M14 70 44 40"/><circle cx="52" cy="32" r="10" fill="currentColor" stroke="none"/><path d="M50 10a22 22 0 0 1 24 24"/><path d="M34 14a22 22 0 0 0-3 14"/><path d="M56 53a22 22 0 0 0 14-3"/></svg><strong>Passe o bastão</strong>':'<i></i><i></i><i></i><i></i>'
 big.style?.setProperty?.('--n',String(Math.max(4,n.length)))
 const ok=chip?d.length>=6:!!q.trim(),more=paintHits(q.trim(),chip)-4
 $('brHint').textContent=gateMsg||(chip?q?d.length<6?'Faltam '+(6-d.length)+' números do final do chip':'':'ou digite os 6 últimos números':more>0?'Mais '+num(more)+' parecido'+(more>1?'s':''):'')
 $('brHint').className=gateMsg?'bad':''
 if(q)$('brSaved').innerHTML=''
 $('brGo').className='brMain'+(ok?' ready':' long');$('brGo').textContent=ok?linking?'Ligar e continuar':'Continuar':chip?'Leia o chip':linking||renaming||!s.records.length?'Digite o número':'Próximo número'
}
function typed(){gateMsg='';paintGate()}
// Parecidos enquanto digita: um toque abre o animal sem terminar o número.
var gateHits=[]
function paintHits(q,chip){
 const s=sessions[0],k=chip?q.replace(/[\s.\-]/g,''):key(q),L=activeLot(s),box=$('brHits'),all=q?chip?similarChips(k):similar(k):[]
 gateHits=all.slice(0,4)
 box.hidden=!q;$('gate').classList?.toggle('typing',!!q)
 box.innerHTML=gateHits.map((h,n)=>{
  const row=rows[h.i],home=homeLot(row,L?.k??lotKey(s)),small=h.gone&&!h.done?goneText(h.gone):untagged(h.id)&&!h.done?calfText(row,s.date):chip?'Chip '+tail(row[4]):h.done?'Já passou':L&&h.group?'Deste '+lotWord(L.k):home||'Sem '+lotWord(L?.k??lotKey(s))
  const at=chip||h.kind===.5?-1:h.kind===2?h.id.lastIndexOf(k):h.id.indexOf(k)
  const label=untagged(h.id)?esc(nameAt(row)):at<0?esc(h.id):esc(h.id.slice(0,at))+'<i>'+esc(h.id.slice(at,at+k.length))+'</i>'+esc(h.id.slice(at+k.length))
  return '<button type="button" class="'+[h.done?'done':h.group&&!h.gone?'':'out',h.kind===0&&'same',nameAt(row).length>7&&'long'].filter(Boolean).join(' ')+'" aria-label="'+esc('Abrir '+nameAt(row)+', '+small)+'" onpointerdown="event.preventDefault()" onclick="openHit('+n+')"><b class="num idVisual">'+label+'</b>'+chipLine(row[4])+'<small>'+esc(small)+'</small></button>'
 }).join('')||'<p>Nenhum '+(chip?'chip':'número')+' parecido</p>'
 return all.length
}
function openHit(n){
 const h=gateHits[n];if(!h)return
 const j=rows[h.i]&&key(rows[h.i][8])===h.id?h.i:lookup[h.id]
 return j===undefined?paintGate():openFound(j)
}
function openFound(j){
 if(renaming)return whoGetsTag(j)
 if(linking&&rows[j][4])return swapAlert(j,linking)
 return enter(j,linking?{chip:linking}:{})
}
// Número novo digitado junto com o da mãe: o brinco pode ser da cria que ainda está sem ele.
function whoGetsTag(j){
 const id=renaming,calves=calvesOf(j,sessions[0].date).filter(i=>untagged(rows[i][8])),name=nameAt(rows[j])
 const calf=i=>({...(calves.length>1?calfPick(i):{label:'É da cria dela',small:calfText(rows[i],sessions[0].date)}),run:()=>enter(i,{id})})
 if(untagged(rows[j][8])||!calves.length&&!calfTag)return enter(j,{id})
 if(!calves.length)return gateFail('A '+name+' não tem cria sem brinco.')
 if(calfTag&&calves.length===1)return enter(calves[0],{id})
 alertBox({quiet:true,title:'De quem é o brinco '+id+'?',big:name,back:'Voltar',actions:[...calves.slice(0,4).map(calf),!calfTag&&{label:'É da vaca '+name,small:'Troca o número dela',run:()=>enter(j,{id})}]})
}
function calfPick(i){
 const r=rows[i],bare=untagged(r[8])
 return {label:['Cria',calfSex(r),bare?'':r[8]].filter(Boolean).join(' '),small:[calfAge(r,sessions[0].date),bare&&'sem brinco'].filter(Boolean).join(', ')}
}
function calfVia(i){return untagged(rows[i][8])?'':'Cria da '+rows[i][28]}
// Quem digita a mãe para lançar a cria muda para ela com um toque, levando chip e número já lidos.
function calfOps(s){return !s.ops.some(x=>femaleOps.includes(x))}
function calfList(j){const s=sessions[0];return j<0||!calfOps(s)||isMale(rows[j])?[]:calvesOf(j,s.date)}
function toCalf(i){
 const o={chip:ask?.chip,id:ask?.id,via:calfVia(i)}
 if(dirty&&!confirm('Trocar para a cria? O que foi preenchido aqui não será salvo.'))return
 dirty=false;enter(i,o)
}
function calfAsk(j){
 const list=calfList(j),s=sessions[0]
 if(list.length===1)return toCalf(list[0])
 const o={chip:ask?.chip,id:ask?.id}
 alertBox({quiet:true,title:'Qual cria?',big:nameAt(rows[j]),back:'Voltar',actions:list.slice(0,5).map(i=>({...calfPick(i),run:()=>enter(i,{...o,via:calfVia(i)})}))})
}
function calfActions(list){const s=sessions[0];return list.slice(0,4).map(i=>({...(list.length>1?calfPick(i):{label:'A cria dela',small:calfText(rows[i],s.date)}),run:()=>enter(i,{via:calfVia(i)})}))}
function calfLine(j){
 const list=calfList(j).filter(i=>i!==j);if(!list.length)return ''
 return '<button type="button" id="brCalf" class="brSaleLine" onclick="calfAsk('+j+')">'+(list.length>1?'É uma das '+list.length+' crias dela':'É a cria dela: '+esc(calfText(rows[list[0]],sessions[0].date)))+'</button>'
}
function bare(v){return key(v).replace(/^0+(?=.)/,'')}
// Ordem: número exato, depois quem é do grupo e ainda não passou, quem já passou e por fim os de fora.
// Em cada parte: começa com o que foi digitado, termina com ele ou contém.
function similar(k){
 if(!k||/^\d{9,}$/.test(k))return []
 const two=k.length>1,b=bare(k)
 return ranked(r=>{const id=key(r[8]);if(untagged(id))return id===k?0:bare(seekId(r))===b?.7:9;return id===k?0:bare(id)===b?.5:id.startsWith(k)?1:two&&(id.endsWith(k)||key(r[36])===k)?2:two&&id.includes(k)?3:9})
}
function similarChips(d){
 if(!/^\d{2,14}$/.test(d))return []
 return ranked(r=>{if(!r[4])return 9;const c=chipKey(r[4]);return c.slice(-6).startsWith(d)?1:c.endsWith(d)?2:9})
}
function ranked(kindOf){
 const s=sessions[0],done=new Set(s.records.map(z=>key(nowOf(z).id))),list=[]
 rows.forEach((r,i)=>{
  const kind=kindOf(r);if(kind===9)return
  const id=key(r[8]),h={i,id,kind,group:inGroup(r,s),done:done.has(id),gone:goneOf(r)}
  h.n=kind<1?kind:kind+(h.done?10:0)+(h.group?0:20)+(h.gone&&!h.done?40:0)+(linking&&r[4]?5:0);list.push(h)
 })
 return list.sort((a,b)=>a.n-b.n||a.id.length-b.id.length||(a.id<b.id?-1:a.id>b.id?1:0))
}
function tapKey(k){
 const q=$('q')
 if(k==='ABC'){q.inputMode='text';q.blur();q.focus();return}
 q.value=k==='⌫'?q.value.slice(0,-1):(q.value+k).slice(0,20);typed();focusQ()
}
function setWay(m){gateMsg='';$('q').value='';setGuide({modo:m});paintGate();focusQ()}
function dropLink(){linking='';renaming='';calfTag=false;gateMsg='';$('q').value='';paintGate();focusQ()}
function gateFail(text){signalAlert('error');gateMsg=text;$('q').value='';paintGate();focusQ()}

// O número ou o chip lido leva ao animal ou a um alerta.
function readNumber(q){
 q=String(q||'').trim();q=readChip(q)||q;if(!q)return
 const s=sessions[0],g=guide(s),d=q.replace(/[\s.\-]/g,'')
 if(isChip(q)){
  const code=chipKey(q),j=lookup[code],old=plan.former.get(code)
  if(j===undefined&&renaming)return gateFail('Esse chip não está ligado a nenhum animal.')
  linking=''
  if(!renaming&&g.modo!=='chip')setGuide({modo:'chip'})
  if(j!==undefined)return enter(j,{...(renaming?{id:renaming}:{}),via:'Lido pelo chip '+tail(code)})
  if(old)return formerAlert(old,'O chip '+tail(code))
  linking=code;return showGate()
 }
 const j=lookup[key(q)]
 if(/^\d{9,14}$/.test(d)&&j===undefined)return gateFail('Leitura incompleta: '+d.length+' de 15 números')
 if(g.modo==='chip'&&!linking&&!renaming){
  if(d.length<4)return
  const hits=rows.flatMap((r,i)=>r[4]&&chipKey(r[4]).endsWith(d)?[i]:[])
  if(hits.length===1)return enter(hits[0],{via:'Lido pelo chip '+tail(rows[hits[0]][4])})
  return pickAlert(q,hits.length?hits:j===undefined?[]:[j],hits.length?'Mais de um chip termina assim':'Nenhum chip termina assim')
 }
 if(j!==undefined)return openFound(j)
 const old=plan.former.get(key(q)),near=partMatches(key(q))
 if(renaming){
  // O número antigo também é achado pelo final. A tela mostra o antigo e o novo para conferir.
  if(near.sure)return whoGetsTag(near.list[0])
  return near.list.length?partAlert(key(q),near.list):gateFail('Não encontrei o número '+key(q)+'.')
 }
 if(old)return formerAlert(old,'O número '+key(q))
 // Um só animal com esse final abre direto. O número inteiro aparece grande para conferir.
 if(near.sure&&!linking)return enter(near.list[0],{via:'Achado pelo final '+key(q)})
 return near.list.length?partAlert(key(q),near.list):unknownAlert(key(q))
}
// Abre sozinho só quando não há dúvida: mesmo número sem os zeros da frente, ou um único final sem outro que comece igual.
function partMatches(k){
 const all=similar(k),of=n=>all.filter(h=>h.kind===n),zero=of(.5),ends=of(2)
 const one=zero.length?zero:of(1).length||k.length<3?[]:ends
 const list=(one.length===1?one.concat(all.filter(h=>h!==one[0])):all).map(h=>h.i)
 return {list,sure:one.length===1}
}
function partAlert(id,list){
 const s=sessions[0],code=linking||null,more=list.length-5
 alertBox({quiet:true,title:'Qual é o animal?',big:id,sub:more>0?'Mais '+num(more)+' com esse número. Digite mais um algarismo para reduzir.':'',back:'Corrigir',actions:[
 ...list.slice(0,5).map(i=>({label:nameAt(rows[i]),chip:rows[i][4],small:untagged(rows[i][8])?calfText(rows[i],s.date):[inGroup(rows[i],s)&&activeLot(s)?'Deste '+lotWord(activeLot(s).k):lotLabel(rows[i]),nice(rows[i][1])].filter(Boolean).join(' · '),run:()=>renaming?whoGetsTag(i):code&&rows[i][4]?swapAlert(i,code):enter(i,code?{chip:code}:{via:'Achado por '+id})})),
 {label:'Nenhum destes',run:()=>renaming?gateFail('Confira o número antigo.'):unknownAlert(id)}]})
}
function showGate(){$('result').innerHTML='';$('gate').hidden=false;active=null;ask=null;gateMsg='';$('q').value='';paintGate();focusQ()}
function notThis(){dirty=false;showGateOrWork()}
function showGateOrWork(){$('brBig')?showGate():work()}
// Alerta de tela inteira. As decisões ficam em alertAct para não passar texto livre no botão.
function alertBox(o){
 if(!o.quiet)signalAlert(o.signal||'identity');alertAct={};if($('gate'))$('gate').hidden=true
 const list=(o.actions||[]).filter(Boolean)
 list.forEach((a,i)=>alertAct[i]=a.run)
 $('result').innerHTML='<div class="br brAlert'+(o.quiet?' calm':'')+'" role="alertdialog" aria-label="'+esc(o.title+', '+o.big)+'"><div class="brTop"><strong><svg viewBox="0 0 32 30" fill="none" aria-hidden="true"><path d="M16 3 30 27H2Z" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path class="cut" d="M16 11v7.5M16 22.8v.2" stroke-width="3.2" stroke-linecap="round"/></svg>'+esc(o.title)+'</strong>'+btn(o.back||'Não é este','notThis()','brNo')+'</div>'+
 '<div class="brWho"><h1 class="num" '+tagSize(o.big)+'>'+esc(o.big)+'</h1>'+(Object.prototype.hasOwnProperty.call(o,'chip')?chipLine(o.chip):'')+(o.head?'<h2 class="num">'+esc(o.head)+'</h2>':'')+(o.sub?'<p>'+esc(o.sub)+'</p>':'')+'</div><div class="brActs">'+
 list.map((a,i)=>'<button type="button" class="'+(i?'':'first')+(a.small?'':' slim')+'" onclick="alertAct['+i+']()"><b>'+esc(a.label)+'</b>'+(Object.prototype.hasOwnProperty.call(a,'chip')?chipLine(a.chip):'')+(a.small?'<span>'+esc(a.small)+'</span>':'')+'</button>').join('')+
 (o.same?'<button type="button" id="brSame" class="brCheck" role="checkbox" aria-checked="false" onclick="markSame()"><i></i><span>'+esc(o.same)+'</span></button>':'')+'</div></div>'
 window.scrollTo(0,0)
}
function markSame(){const b=$('brSame'),on=b.getAttribute('aria-checked')!=='true';b.setAttribute('aria-checked',String(on));markSame.on=on}
function formerAlert(old,what){
 const r=rows[old.j]
 alertBox({title:'Alerta: identificação antiga',big:r[8],chip:r[4],head:lotLabel(r),sub:what+' foi trocado em '+old.e.date.split('-').reverse().join('/')+'. Hoje é o '+r[8]+'.',back:'Voltar',actions:[{label:'Abrir o '+r[8],run:()=>enter(old.j)}]})
}
function pickAlert(q,list,title){
 alertBox({title,big:q,sub:list.length?'Qual é o animal?':'Confira o número ou marque Número usual.',back:'Voltar',actions:list.slice(0,4).map(j=>({label:'É '+(untagged(rows[j][8])?'a '+nameAt(rows[j]).toLowerCase():'o '+rows[j][8]),chip:rows[j][4],small:lotLabel(rows[j]),run:()=>enter(j)}))})
}
function swapAlert(j,code){
 const r=rows[j]
 alertBox({title:'Alerta: já tem chip',big:nameAt(r),chip:r[4],sub:'Trocar pelo chip '+code+' que foi lido agora?',actions:[...calfList(j).filter(i=>!rows[i][4]).slice(0,3).map(i=>({label:'O chip é da cria dela',small:calfText(rows[i],sessions[0].date),run:()=>enter(i,{chip:code})})),...chipReasons.map(why=>({label:why===wrongChip?'O antigo era de outro animal':'Trocar: '+why.toLowerCase(),run:()=>enter(j,{chip:code,why})}))]})
}
function unknownAlert(typed,plainId){
 const s=sessions[0],code=linking||null,pre=!plainId&&/^\d{1,8}$/.test(typed)?herdPrefix():'',id=pre+typed,bad=tagProblem(id,-1)
 // Número parecido com o de outro animal sempre pergunta.
 if(guide(s).regras['+novo']&&!bad&&!similar(typed).length)return startNew(id,code)
 markSame.on=false
 alertBox({title:'Alerta: não está no rebanho',big:id,sub:bad||'Confira o brinco antes de continuar.',back:'Corrigir',actions:[
 !bad&&{label:'É animal novo',small:'Cadastra junto com o manejo',run:()=>{if(markSame.on)setGuide({regras:{...guide(sessions[0]).regras,'+novo':'novo'}});startNew(id,code)}},
 !bad&&!code&&rows.some(r=>untagged(r[8])&&alive(r))&&{label:'É de uma cria sem brinco',small:'Digite o número da mãe',run:()=>{renaming=id;calfTag=true;showGateOrWork();paintGate()}},
 !bad&&!code&&{label:'Mudou de número',small:'Já é do rebanho com outro brinco',run:()=>{renaming=id;calfTag=false;showGateOrWork();paintGate()}},
 pre&&{label:'O número é só '+typed,small:'Sem '+pre.trim()+' na frente',run:()=>unknownAlert(typed,true)}],same:bad?'':'Os próximos que não estiverem no rebanho também são novos'})
}
function startNew(id,code){
 const s=sessions[0],last=s.records.at(-1),L=activeLot(s),near=last&&rows[lookup[key(nowOf(last).id)]]
 draftRow=blankRow(s.date,{id,rfid:code||null})
 draftRow[1]=draftRow[1]||(s.ops.some(x=>femaleOps.includes(x))?'FÊMEA':near?.[1]||s.filters[1]||null)
 if(L)for(const [k,[,v]] of Object.entries(lotFields(draftRow,L.k,L.name)))draftRow[k]=v
 enter(-1,{chip:code})
}

// Entrada do animal · confere o lote antes de abrir.
function enter(j,opt={}){
 const s=sessions[0],r=rowAt(j),rec=j<0?null:previous(s,j),L=activeLot(s),k=lotKey(s),casa=homeLot(r,k)
 active=j;dirty=false
 ask={j,k,casa,lot:casa,via:opt.via||'',chip:opt.chip||null,why:opt.why||'',id:opt.id||null,fill:opt.fill||null,mudou:{},sel:null,volta:!!opt.volta,fora:!!opt.fora}
 const calves=rec||opt.volta||opt.fora||opt.mae||opt.id||opt.chip?[]:calfList(j)
 if(isDiagnosis(s.ops)&&dgMale(r))return maleAlert(j,opt)
 const g=j>=0&&!rec&&!opt.volta&&!opt.fora&&goneOf(r)
 if(g&&g.date<=s.date)return goneAlert(j,opt,g)
 // Na morte, vaca com cria ao pé sempre pergunta: o vaqueiro conhece o bezerro pelo número da mãe.
 if(calves.length&&s.ops.includes('Morte'))return alertBox({quiet:true,title:'Quem morreu?',big:nameAt(r),back:'Corrigir',actions:[{label:'A vaca',small:'Nº '+r[8],run:()=>enter(j,{...opt,mae:true})},...calfActions(calves)]})
 const cedo=!rec&&earlyBirth(r,s)
 if(cedo)return birthAlert(j,opt,cedo)
 const estranho=!rec&&!opt.conferir&&dgDirect(s.ops)&&dgCheck(r,s)
 if(estranho)return dgAlertBox(j,opt,estranho)
 if(opt.sel)Object.assign(ask,{lot:opt.sel.lot,mudou:{...opt.sel.mudou},sel:opt.sel})
 if(L&&!rec&&!opt.sel&&j>=0&&key(casa)!==key(L.name)){
  const rule=guide(s).regras[key(casa)||'+sem']
  if(!rule)return lotAlert(r,L)
  ask.lot=rule==='passar'?L.name:rule==='manter'?casa:rule.slice(1);ask.same=true
 }
 form(j)
}
// Animal que já saiu do rebanho: avisa, mas nada impede o manejo.
function goneAlert(j,opt,g){
 alertBox({title:'Alerta: saiu do rebanho',big:nameAt(rows[j]),head:goneText(g),sub:g.info||'Confira o número antes de continuar.',back:'Corrigir',actions:[
 ...calfActions(opt.id||opt.chip?[]:calfList(j)),
 {label:'Está no rebanho',small:'A saída foi engano. O animal volta',run:()=>enter(j,{...opt,volta:true})},
 {label:'Registrar assim mesmo',small:'Continua fora e fica para conferir',run:()=>enter(j,{...opt,fora:true})}]})
}
// Macho não recebe diagnóstico de gestação. Regra de Tomaz, de 30/12/2026: não há como registrar assim mesmo.
// Se a vaca está como macho por engano, o sexo se corrige no cadastro dela.
function dgMale(r){return /^(M|MACHO)$/.test(key(r?.[1]))}
function maleAlert(j,opt){
 const r=rowAt(j)
 if(ask)ask.fix={edit:j,j,opt}
 alertBox({title:'Macho não recebe diagnóstico',big:nameAt(r),chip:r[4],head:'Macho no cadastro',sub:'Confira o número do animal.',back:'Corrigir o número',actions:j<0?[]:[
 {label:'É fêmea',small:'Corrigir o sexo no cadastro dela',run:()=>openEditor(j,{go:1})}]})
}
// DG de animal que, pelo cadastro, não deveria passar por ele.
function dgAlertBox(j,opt,why){
 const r=rowAt(j)
 alertBox({title:'Alerta: confira o animal',big:nameAt(r),chip:r[4],head:why,sub:'O cadastro não combina com diagnóstico de gestação.',back:'Corrigir',actions:[
 {label:'Registrar assim mesmo',small:'Fica para conferir o cadastro',run:()=>enter(j,{...opt,conferir:true})}]})
}
// Tempo fisiológico da matriz, a mesma conta do servidor do WhatsApp. Gestação do Nelore: uns 293 dias.
// Com menos de 270 dias entre partos não cabe outra gestação, e antes de 15 meses de idade não dá tempo de parir.
var birthGap=270,birthAge=456
function earlyBirth(r,s){
 if(!s.ops.includes('Parto')||typeof dayStamp==='undefined')return null
 const id=key(r[8]),at=dayStamp(s.date),day=864e5,past=[],add=(t,j)=>{const n=t==null?0:Math.round(Math.abs(at-t)/day);if(n>3&&n<birthGap)past.push({t,n,j})}
 // Data de parto já corrigida, na cria ou no último parto da vaca, não vale mais. Conta o que estava escrito na hora de cada correção.
 const undone=new Map(),off=(d,time)=>undone.get(d)>time,me=plan?.ids.get(id);let last=null
 for(const [c,list] of plan?.trail||[]){
  let mother=rows[c][28],born=rows[c][10]
  for(const e of list.slice().reverse())if(e.tipo==='dados'){
   const f=e.campos||{}
   if(c===me&&f[69]&&!last)last={time:e.time,t:dayStamp(f[69][1])}
   if(!f[28]&&!f[10])continue
   if(f[28])mother=f[28][0]
   if(f[10])born=f[10][0]
   const d=dayStamp(born)
   if(d!=null&&mother&&key(nowOf({id:mother,time:e.time}).id)===id&&!off(d,e.time))undone.set(d,e.time)
  }
 }
 rows.forEach((c,j)=>{if(c[28]&&key(c[28])===id)add(dayStamp(c[10]),j)})
 if(!off(dayStamp(r[69]),last?.time||''))add(dayStamp(r[69]))
 for(const t of cycles())if(t.start!==s.start&&t.ops?.includes('Parto')&&t.farm===s.farm)for(const z of t.records||[]){
  const d=dayStamp(t.date),time=z.time||t.end||''
  if(key(nowOf(z).id)===id&&!off(d,time)&&!(last&&time<last.time&&(last.t==null||d>last.t)))add(d)
 }
 if(past.length){
  const p=past.sort((a,b)=>a.n-b.n)[0],calf=past.find(x=>x.j!==undefined&&Math.abs(x.t-p.t)<=3*day)?.j,date=brDay(p.t)
  return {date,calf,head:p.t<at?'Pariu há '+p.n+' dias':'Tem parto '+p.n+' dias depois',sub:'Em '+date+(calf===undefined?'':', cria '+rows[calf][8]+(rows[calf][1]?', '+nice(rows[calf][1]).toLowerCase():''))+'. Não dá tempo de outra gestação.',pedido:'Corrigir o parto de '+date}
 }
 const born=dayStamp(r[10])
 if(born!=null&&born<=at&&(at-born)/day<birthAge){const m=Math.floor((at-born)/day/30.44);return {own:true,head:m<1?'Tem menos de 1 mês':'Tem só '+m+(m>1?' meses':' mês'),sub:'Nascida em '+brDay(born)+'. Não dá tempo de ter parido.',pedido:'Corrigir o nascimento, que está '+brDay(born)}}
 return null
}
// O parto não entra. Quem está no curral corrige o que está errado ou deixa o pedido para a Central.
function birthAlert(j,opt,e){
 ask.fix={j,opt,edit:e.calf??j}
 const edit=e.own?j>=0&&{label:'Corrigir o nascimento',small:'Abre o cadastro dela',run:()=>openEditor(j,{go:10})}:e.calf===undefined?j>=0&&{label:'Corrigir o último parto',small:'Abre o cadastro dela',run:()=>openEditor(j,{go:69})}:{label:'Corrigir o parto anterior',small:'Abre a cria '+rows[e.calf][8]+': nascimento ou mãe',run:()=>openEditor(e.calf,{go:10})}
 alertBox({title:'Parto não aceito',big:rowAt(j)[8],head:e.head,sub:e.sub,back:'Voltar',actions:[
 {label:'É outra vaca',small:'Digitar o número certo',run:notThis},edit,
 {label:'Pedir edição',small:'O parto não entra e a Central recebe o pedido',run:()=>askEdit(j,e)}]})
}
function askEdit(j,e){
 const next=JSON.parse(JSON.stringify(sessions)),s=next[0],id=rowAt(j)[8]
 s.pedidos=(s.pedidos||[]).filter(p=>key(p.id)!==key(id)).concat({id,texto:e.pedido,parto:s.date,time:new Date().toISOString()})
 dirty=false
 if(put(next))work('✓ Pedido de edição do '+id+' guardado')
}
function editRequests(s){
 const p=s.pedidos||[]
 return p.length?'<h2>Pedidos de edição</h2><p>Estes partos não entraram.</p><div class="panel">'+p.map(x=>fact(x.id,x.texto)).join('')+'</div>':''
}
function lotAlert(r,L){
 const s=sessions[0],w=lotWord(L.k),W=w[0].toUpperCase()+w.slice(1),casa=ask.casa
 markSame.on=false
 const go=(rule,lot,pick)=>{ask.lot=lot;if(markSame.on)ask.rule=rule;ask.marked=markSame.on;form(ask.j);if(pick)openPick('lote')}
 alertBox({title:casa?'Alerta: outro '+w:'Alerta: sem '+w,big:nameAt(r),chip:r[4],head:casa?W+' '+casa:'Sem '+w+' no cadastro',sub:'Este manejo é do '+L.name,actions:[
 {label:casa?'Passar para este '+w:'Colocar neste '+w,small:casa?'Sai do '+casa:'Entra no '+L.name,run:()=>go('passar',L.name)},
 {label:casa?'Manter onde está':'Deixar sem '+w,small:casa?'Faz o manejo e segue no '+casa:'Só faz o manejo',run:()=>go('manter',casa)},
 {label:'Escolher outro '+w,run:()=>go('',casa,true)}],same:casa?'Fazer igual com os próximos do '+casa:'Fazer igual com os próximos sem '+w})
}

// Tipo (Reprodução, Engorda) é do cadastro. Categoria (Nulípara, Primípara…) fica no histórico, a não ser que a base já traga categorias nesse campo.
function isMale(r){return key(r[1])==='MACHO'}
function baseHasCategory(){return rows.some(r=>lists.Categoria.includes(r[13]))}
function writesCategory(r){return isMale(r)||(r[13]?lists.Categoria.includes(r[13]):baseHasCategory())}
// Categoria, raça e implante: do cadastro ou, na falta, do animal anterior.
function carry(s,r,rec){
 const D=s.defaults||{},past=s.records.filter(z=>z!==rec),last=past.at(-1),same=!last||!r[1]||!last.sexo||last.sexo===r[1]
 const novo=ask.j<0,rep=s.ops.some(x=>femaleOps.includes(x)),d0=s.ops.includes('D0'),out={}
 const f=rec||ask.fill
 const of=(v,o)=>({v:v||'',o:v?o:''})
 if(ask.sel)return ask.sel.strip
 const used=past.filter(z=>z.values['Uso do dispositivo']),before=used.at(-1)?.values['Uso do dispositivo']
 out.impl=f?.values['Uso do dispositivo']?of(f.values['Uso do dispositivo'],'reg'):before?of(before,'ant'):of(D['Uso do dispositivo'],'lote')
 out.impl.mudou=!f&&before&&before!==(used.at(-2)?.values['Uso do dispositivo']||D['Uso do dispositivo']||before)
 const known=isMale(r)||lists.Categoria.includes(r[13])?r[13]:recentCategory(s,r)
 const carried=last?.values.Categoria||last?.categoria;const lastCat=same&&!isMale(r)&&(novo||rep)&&lists.Categoria.includes(carried)?carried:''
 out.cat=f&&(f.values.Categoria||f.categoria)?of(f.values.Categoria||f.categoria,'reg'):known?of(known,'cad'):lastCat?of(lastCat,'ant'):d0?of(D.Categoria,'lote'):of('','')
 const lastRace=novo||rep?last?.matrizRaca:''
 out.raca=r[14]?of(r[14],'cad'):f?.matrizRaca?of(f.matrizRaca,'reg'):lastRace?of(lastRace,'ant'):d0?of(D['Raça'],'lote'):of('','')
 out.de=last?nowOf(last).id:''
 return out
}
// Última categoria informada para a matriz em qualquer manejo recente.
function recentCategory(s,r){
 const list=cycles().filter(t=>t.farm===s.farm&&t.date<=s.date&&Date.parse(s.date)-Date.parse(t.date)<200*864e5).sort((a,b)=>b.date.localeCompare(a.date))
 for(const t of list){const z=t.records.find(z=>key(z.id)===key(r[8])&&(z.values?.Categoria||z.categoria));if(z&&lists.Categoria.includes(z.values.Categoria||z.categoria))return z.values.Categoria||z.categoria}
 return ''
}
function implantOn(s){return isDiagnosis(s.ops)&&s.ops.includes('D0')&&$('withD0')?.value==='1'}
function hasImplant(s){return fieldNames(s).includes('Uso do dispositivo')&&(!(isDiagnosis(s.ops)&&s.ops.includes('D0'))||implantOn(s))}
function paintStrip(){
 const s=sessions[0],st=ask.strip,w=lotWord(ask.k),names={...stripNames,cat:isMale(rowAt(ask.j))?'Tipo':'Categoria'},keys=['cat','raca'].concat(hasImplant(s)?['impl']:[])
 const lotChanged=ask.j>=0&&key(ask.lot)!==key(ask.casa),L=activeLot(s)
 $('brLot').innerHTML='<button type="button" class="brLotBtn'+(lotChanged||L&&key(ask.lot)!==key(L.name)?' on':'')+'" aria-label="'+esc((ask.k===21?'Local ':'Lote ')+(ask.lot||'não informado'))+'. Tocar para trocar" onclick="openPick(\'lote\')"><span>'+esc(ask.lot||'Sem '+w)+'</span><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5.5 8 10.5 13 5.5"/></svg></button>'
 $('brStrip').className='brStrip n'+keys.length
 $('brStrip').innerHTML=keys.map(k=>{
  const v=st[k].v,ant=st[k].o==='ant'&&!ask.mudou[k]
  return '<button type="button" class="'+(ask.mudou[k]?'on':'')+'" aria-label="'+esc(names[k]+' '+(nice(v)||'não informada')+(ant?', igual ao anterior':'')+'. Tocar para trocar')+'" onclick="openPick(\''+k+'\')"><small>'+names[k]+(ant?'<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9a6 6 0 1 0 2-4.5"/><path d="M4.6 1.6v3.4H8"/></svg>':'')+'</small><b class="num'+(nice(v).length>10?' long':'')+'">'+esc(nice(v)||'Informar')+'</b></button>'
 }).join('')
 const notes=[]
 if(ask.via)notes.push(['ok','✓ '+ask.via])
 if(ask.volta)notes.push(['ok','Volta ao rebanho'])
 if(ask.fora)notes.push(['bad','Continua fora do rebanho'])
 if(ask.chip&&ask.j>=0)notes.push(['on',(rowAt(ask.j)[4]?'Troca pelo chip ':'Liga o chip ')+tail(ask.chip)])
 if(ask.id)notes.push(['on',untagged(rowAt(ask.j)[8])?'Brinco novo da '+nameAt(rowAt(ask.j)).toLowerCase():'Era o '+rowAt(ask.j)[8]+'. Passa a ser o '+ask.id])
 if(lotChanged)notes.push(['on',ask.casa?(ask.same?'Também sai do ':'Sai do ')+ask.casa:'Entra no '+ask.lot])
 else if(L&&ask.j>=0&&key(ask.lot)!==key(L.name)&&!ask.rec)notes.push(['on',ask.casa?(ask.same?'Também segue no ':'Segue no ')+ask.casa:'Segue sem '+w])
 if(ask.j<0)notes.push(['ok','Animal novo'+(st.de&&['cat','raca','impl'].some(k=>st[k].o==='ant')?', igual ao '+st.de:'')])
 else if(st.impl.mudou&&!ask.mudou.impl&&keys.includes('impl'))notes.push(['ok','Implante segue '+nice(st.impl.v)])
 for(const t of ask.alerts)notes.push(['bad',t])
 $('brNotes').innerHTML=notes.map(([c,t])=>'<p class="'+c+'">'+esc(t)+'</p>').join('')
}

// Escolha de lote, categoria, raça ou implante sem sair do animal.
function pickList(k){
 const s=sessions[0],freq=c=>{const n={};rows.forEach(r=>{if(r[c])n[r[c]]=(n[r[c]]||0)+1});return Object.entries(n).sort((a,b)=>b[1]-a[1]).map(x=>x[0])}
 if(k==='lote')return lotNames(ask.k)
 if(k==='impl')return lists['Uso do dispositivo']
 if(k==='raca')return freq(14).slice(0,11)
 return isMale(rowAt(ask.j))?[...new Set(rows.filter(r=>isMale(r)&&r[13]).map(r=>r[13]))].sort():lists.Categoria
}
function openPick(k){
 const now=k==='lote'?ask.lot:ask.strip[k].v,list=pickList(k),r=rowAt(ask.j),id=ask.id||nameAt(r),w=lotWord(ask.k),free=k==='lote'||k==='raca'
 const own=k==='cat'&&!writesCategory(r)
 alertAct={};list.forEach((v,i)=>alertAct[i]=()=>choosePick(k,v))
 const box=$('brPick')
 box.innerHTML='<h2>'+(k==='lote'&&ask.k===21?'Local':k==='cat'&&isMale(r)?'Tipo':stripNames[k])+'</h2><p>'+(k==='impl'?'Vale deste animal em diante':own?'Fica no histórico do '+esc(id):ask.j<0?'Vai para o cadastro do '+esc(id):'Muda também no cadastro do '+esc(id))+'</p><div class="brOpts'+(list.length%2&&!free?' odd':'')+'">'+
 list.map((v,i)=>'<button type="button" aria-pressed="'+(key(v)===key(now))+'" onclick="alertAct['+i+']()">'+esc(k==='lote'?v:nice(v))+'</button>').join('')+(free?btn(k==='lote'?'Novo '+w:'Outra','otherPick(\''+k+'\')'):'')+'</div><div id="brOther" hidden></div>'+btn(now?'Manter '+esc(k==='lote'?now:nice(now)):'Voltar','closePick()','brKeep')
 $('capture').classList?.add('picking');window.scrollTo(0,0)
}
function otherPick(k){
 $('brOther').hidden=false
 $('brOther').innerHTML='<label>'+(k==='lote'?'Nome do '+lotWord(ask.k):'Qual raça?')+'<input id="otherV" autocomplete="off" autocapitalize="characters" onkeydown="if(event.key===&quot;Enter&quot;){event.preventDefault();useOther(\''+k+'\')}"></label>'+btn('Usar','useOther(\''+k+'\')','primary')
 $('otherV').focus();$('brOther').scrollIntoView?.({block:'center'})
}
function useOther(k){
 const v=$('otherV').value.trim().replace(/\s+/g,' ');if(!v)return
 choosePick(k,pickList(k).find(x=>key(x)===key(v))||(k==='raca'?key(v):v))
}
function choosePick(k,v){
 const now=k==='lote'?ask.lot:ask.strip[k].v
 if(v!==now||ask.strip[k]?.o==='ant'){
  if(k==='lote'){ask.lot=v;ask.same=false;if(ask.marked)ask.rule='='+v}
  else{ask.strip[k]={...ask.strip[k],v,o:'novo'};if(v!==now)ask.mudou[k]=true}
  syncStrip();dirty=true
 }
 closePick()
}
function closePick(){$('capture').classList?.remove('picking');$('brPick').innerHTML='';paintStrip()}
// As respostas da faixa entram nos mesmos campos gravados pelo manejo.
function syncStrip(){
 const names=fieldNames(sessions[0])
 for(const [k,f] of Object.entries(stripFields)){const e=names.includes(f)&&$('v'+names.indexOf(f));if(e)e.value=k==='lote'?ask.lot||'':ask.strip[k].v}
}

// Perguntas do manejo.
function wrapOf(e){return e?.closest?.('.brAsk')||e?.closest?.('label')}
function picks(n,k,opts,v,cls,label){
 return '<div class="brAsk" data-k="'+esc(k)+'"><span class="brLab">'+esc(label||k)+'</span><div class="brPicks '+cls+'">'+opts.map(([val,txt])=>'<button type="button" data-n="'+n+'" data-v="'+esc(val)+'" aria-pressed="'+(val===v)+'" onclick="pickV(this)">'+esc(txt||val)+'</button>').join('')+'</div><input type="hidden" id="v'+n+'" value="'+esc(v)+'"></div>'
}
function pickV(b){
 const e=$('v'+b.dataset.n);e.value=e.value===b.dataset.v?'':b.dataset.v;dirty=true
 gnrhByCio(sessions[0],fieldNames(sessions[0])[b.dataset.n])
 e.dispatchEvent(new Event('change',{bubbles:true}));syncPicks();paintOk()
}
function syncPicks(){
 if(typeof document==='undefined'||!document.querySelectorAll)return
 document.querySelectorAll('#capture [data-n]').forEach(b=>b.setAttribute('aria-pressed',String($('v'+b.dataset.n).value===b.dataset.v)))
}
function eccAsk(n,v){
 const known=[...eccMain,...eccRest].find(x=>Number(x)===Number(String(v).replace(',','.')))||v,rest=known&&!eccMain.includes(known)
 const row=(list,extra)=>list.map(x=>'<button type="button" data-n="'+n+'" data-v="'+x+'" aria-pressed="'+(x===known)+'" onclick="pickV(this)">'+comma(x)+'</button>').join('')+extra
 return '<div class="brAsk brEcc'+(rest?' rest':'')+'" data-k="ECC"><span class="brLab">ECC</span><div class="brPicks main">'+row(eccMain,btn('Outro','this.closest(\'.brEcc\').classList.add(\'rest\')'))+'</div><div class="brPicks others">'+row(eccRest,btn('Voltar','this.closest(\'.brEcc\').classList.remove(\'rest\')'))+'</div><input type="hidden" id="v'+n+'" value="'+esc(known)+'"></div>'
}
function weightAsk(n,k,v,r,solo){
 const last=k==='Peso (kg)'&&r[51]?'Último '+esc(r[51])+' kg':''
 return '<div class="brAsk brKg'+(solo?' solo':'')+'" data-k="'+esc(k)+'"><span class="brLab">'+esc(k==='Peso (kg)'?'Peso':k.replace(' (kg)',''))+(k==='Peso (kg)'?'<i id="scNow"></i>':'')+(last?'<small>'+last+'</small>':'')+'</span><div class="brKgBox"><input id="v'+n+'" class="num" inputmode="'+(solo?'none':'decimal')+'" autocomplete="off" enterkeyhint="done" aria-label="'+esc(k)+'" value="'+esc(v)+'" oninput="paintOk()" onkeydown="if(event.key===&quot;Enter&quot;){event.preventDefault();confirmRow()}"><span>kg</span></div>'+
 (solo?'<div class="brKeys">'+['1','2','3','4','5','6','7','8','9',',','0','⌫'].map(x=>'<button type="button" aria-label="'+({',':'Vírgula','⌫':'Apagar'}[x]||x)+'" onpointerdown="event.preventDefault()" onclick="tapKg('+n+',\''+x+'\')">'+x+'</button>').join('')+'</div>':'')+'</div>'
}
function tapKg(n,k){const e=$('v'+n);e.value=k==='⌫'?e.value.slice(0,-1):k===','&&e.value.includes(',')?e.value:(e.value+k).slice(0,7);dirty=true;paintOk();e.focus({preventScroll:true})}
var mainAsks=['Ciclicidade','ECC','Peso (kg)','Destino','Cio','GnRH','Dia da ressinc','Dispositivo retirado','Brinco da cria','Sexo da cria','Peso ao nascer (kg)','Condição','Tipo de parto','Fase estimada','Causa da morte','Destino da venda','Comprador']
var askLabels={'Ciclicidade':'Ciclicidade','Dia da ressinc':'Dia da ressincronização','Ciclicidade DG':'Está ciclando?','Fase estimada':'Fase estimada da gestação'}
var askTexts={'Ciclicidade':{'Cíclica':'Com CL','Anestro':'Sem CL'},'Cio':{'CIO':'Com cio','NÃO CIO':'Sem cio','NA':'Não avaliado'},'GnRH':{'SIM':'Com GnRH','NÃO':'Sem GnRH'},'Dispositivo retirado':{'SIM':'Retirado','NÃO':'Não retirado'},'Ciclicidade DG':{'SIM':'Ciclando','NÃO':'Sem ciclar'}}
var groupAsks={Touro:'Touro, inseminador e partida',Vacina:'Vacina e dose','Vermífugo':'Vermífugo e dose'},groupOf={Touro:'Touro',Inseminador:'Touro',Partida:'Touro',Vacina:'Vacina','Dose da vacina':'Vacina','Vermífugo':'Vermífugo','Dose do vermífugo':'Vermífugo'}
function askField(s,n,k,v,r,solo){
 if(k==='ECC')return eccAsk(n,v)
 if(/\(kg\)$/.test(k))return weightAsk(n,k,v,r,solo)
 if(lists[k]){const o=lists[k].map(x=>[x,askTexts[k]?.[x]||x]);return picks(n,k,o,v,k==='Ciclicidade'?'cl':'c'+(o.length===4?2:o.length>4?3:o.length),askLabels[k])}
 return '<label class="brAsk" data-k="'+esc(k)+'"><span class="brLab">'+esc(askLabels[k]||k)+'</span><input id="v'+n+'" autocomplete="off" autocapitalize="'+(k==='Brinco da cria'?'characters" placeholder="Se já tiver':'sentences')+'" value="'+esc(v)+'"></label>'
}
function form(j){
 var s=sessions[0],r=rowAt(j)
 if(!ask||ask.j!==j){const w=activeLot(s)?.k??lotKey(s);ask={j,k:w,casa:homeLot(r,w),lot:homeLot(r,w),via:'',mudou:{}};active=j}
 const rec=j<0?null:previous(s,j),fill=ask.redo?ask.fill:rec||ask.fill,dg=isDiagnosis(s.ops),combo=dg&&s.ops.includes('D0'),names=fieldNames(s),last=s.records.filter(z=>z!==rec).at(-1)
 ask.rec=!!rec;ask.alerts=[];ask.strip=carry(s,r,rec)
 const reproPool=cycles().filter(t=>t.envio!==s.envio),reproChildren=rows.filter(x=>x[0]===r[0]&&key(x[28])===key(r[8])).map(x=>x[10]);ask.d0Blocked=!validReproReview(rec?.values)&&(reproNeedsReview(s,r,reproPool,reproChildren)||combo&&reproState(r,reproPool,s.date,reproChildren).status==='Prenha');ask.implantBlock=s.ops.some(k=>['D0','Ressinc'].includes(k))?dgCheck(r,s):''
 if(ask.d0Blocked&&!ask.reproAlerted){ask.reproAlerted=true;signalAlert('repro')}
 const rumo=s.ops.some(k=>k==='D0'||k==='IATF')&&!dg?destinoAtual(resumoMatriz(r,reproPool,s.date,false,reproChildren)):null
 if(rumo?.destino==='Descarte')ask.alerts.push('Marcada para descarte em '+frDia(rumo.d))
 if(s.ops.includes('D0')&&!dg){const state=reproState(r,reproPool,s.date,reproChildren);if(!ask.d0Blocked&&state.status==='Aguardando DG')ask.alerts.push('Aguardando DG: confira antes de iniciar D0');if(state.conflict)ask.alerts.push('Histórico reprodutivo divergente: confira o diagnóstico')}
 if(rec)ask.alerts.push('Já passou neste manejo. Você está corrigindo.')
 if(j>=0&&!inGroup(r,s)&&!onlyLotDiffers(r,s))ask.alerts.push('Fora do grupo escolhido')
 if(r[1]==='MACHO'&&s.ops.some(x=>femaleOps.includes(x)))ask.alerts.push('Macho em manejo de fêmeas')
 if(r[6])ask.alerts.push('Aviso do cadastro: '+r[6])
 const parts={main:'',dg:'',implant:'',proto:'',extra:'',hidden:''},groups={}
 const sale=canSell(s),soldKeys=saleKeys,asks=names.filter(k=>mainAsks.includes(k)&&!(sale&&soldKeys.includes(k))),solo=!dg&&asks.length===1&&asks[0]==='Peso (kg)'
 names.forEach((k,n)=>{
 const fresh=fill?.values[k]===undefined
 let v=fresh?'':fill.values[k]
 if(k==='Brinco da cria'&&untagged(v))v=''
 if(fresh){
 if(groupOf[k]||['Destino','Destino da venda','Comprador'].includes(k))v=last?.values[k]||''
 if(s.ops.includes('D0')&&d0Keys.includes(k)&&!(combo&&k==='Ressincronização'))v=lotKeys.includes(k)?keepD0(s,rec,k):s.defaults?.[k]||''
 // ECC e CL encontrado são de cada matriz. Só o "Não avaliada" se repete.
 if(k==='Ciclicidade'&&s.ops.includes('D0')&&lastD0(s,rec)?.values[k]==='Não avaliada')v='Não avaliada'
 if(k==='Dia da ressinc')v=last?.values[k]||''
 if(!combo&&k==='Ordem IATF')v=suggestOrder(s,{id:r[8],rfid:r[4]},rec,reproPool)
 if(!combo&&k==='Ressincronização'&&!v){const h=nextOrder(s,{id:r[8],rfid:r[4]},reproPool);v=h.n&&ressincInterval(s,h.date)?'R'+ressincInterval(s,h.date):''}
 }
 // IATF: cio e GnRH já vêm como no animal anterior. A escolha do lote para o GnRH vale mais que uma exceção.
 if(fresh&&s.ops.includes('IATF')&&(k==='Cio'||k==='GnRH')){
  const way=k==='GnRH'?s.guia?.gnrh:''
  v=way==='SIM'?'SIM':way==='SEMCIO'?gnrhOf(last?.values.Cio):last?.values[k]||''
 }
 if(fresh&&k==='Último parto'){
 v=r[69]||''
 const latest=sessions.filter(x=>x.date<=s.date&&x.ops.includes('Parto')&&x.records.some(z=>key(nowOf(z).id)===key(r[8]))).map(x=>x.date).sort().at(-1)
 if(latest&&(!v||latest>String(v).split('/').reverse().join('-')))v=latest.split('-').reverse().join('/')
 }
 if(k==='Venda'){parts.sale=saleAsk(n,fill?v||'NÃO':s.guia?.venda==='TODOS'?'SIM':'NÃO');return}
 // A escolha da sessão vale mais que a exceção do animal anterior.
 if(sale&&soldKeys.includes(k)&&(fresh||!v))v=(k==='Comprador'?s.guia?.comprador:k==='Preço'?s.guia?.preco:s.guia?.destino)||v
 if(sale&&soldKeys.includes(k)){parts.hidden+='<input type="hidden" id="v'+n+'" value="'+esc(v)+'">';return}
 if(!sale&&fresh&&k==='Preço')v=s.guia?.preco||''
 const strip=Object.entries(stripFields).find(x=>x[1]===k)?.[0]
 if(strip){parts.hidden+='<input type="hidden" id="v'+n+'" value="'+esc(strip==='lote'?ask.lot:ask.strip[strip].v)+'">';return}
 if(k==='Resultado'){parts.hidden+='<input type="hidden" id="v'+n+'" value="'+esc(v)+'">';return}
 if(k==='Ciclicidade DG'||k==='Origem da prenhez'){parts.dg+=askField(s,n,k,v,r);return}
 if(groupOf[k]){
 const g=groups[groupOf[k]]??={html:'',text:[],missing:false}
 if(!v&&!['Partida','Dose da vacina','Dose do vermífugo'].includes(k))g.missing=true
 if(v)g.text.push(v)
 g.html+=k==='Touro'&&typeof bullPicker==='function'?bullPicker('v'+n,(fill||last)?.values||{}):'<label>'+k+'<input id="v'+n+'" value="'+esc(v)+'"></label>'
 return
 }
 if(mainAsks.includes(k)){const h=askField(s,n,k,v,r,solo);if(combo&&['ECC','Ciclicidade'].includes(k))parts.implant+=h;else parts.main+=h;return}
 if(s.ops.includes('D0')&&protoAsks.includes(k)){parts.proto+=protoField(n,k,v);return}
 const extra='<label>'+(k==='Preço'?'Preço, R$ por '+(fill?.values['Preço por']||s.guia?.precoPor||'kg'):k)+(lists[k]?'<select id="v'+n+'">'+option('','Selecione',v)+lists[k].map(x=>option(x,x,v)).join('')+'</select>':conceptInput(k,'v'+n,v))+'</label>'
 if(combo&&d0Keys.includes(k))parts.implant+=extra;else parts.extra+=extra
 })
 const z0={...(fill||{}),id:r[8],rfid:r[4]},links=cycleInputs(s,z0),unsure=/data-many="1"/.test(links)
 const cards=Object.entries(groups).map(([k,g])=>'<details class="brCard"'+(g.missing?' open':'')+'><summary><span><small>'+groupAsks[k]+'</small><b>'+esc(g.text.join(' · ')||'Preencher uma vez')+'</b></span><em>Trocar</em></summary><div class="grid">'+g.html+'</div></details>').join('')
 // No parto, as perguntas da cria vêm antes do histórico da matriz.
 const birth=s.ops.includes('Parto'),snap=/^F/.test(key(r[1]))&&s.ops.some(k=>femaleOps.includes(k))?reproSnapshot(r,cycles().filter(t=>t.envio!==s.envio),s.date,/parcial/i.test(historyStatus),rows.filter(x=>x[0]===r[0]&&key(x[28])===key(r[8])).map(x=>x[10])):''
 if($('gate'))$('gate').hidden=true
 $('result').innerHTML='<form id="capture" class="br brAnimal'+(solo?' solo':'')+(sale?' sale':'')+(birth?' parto':'')+(dg?' passos':'')+'" oninput="dirty=true" onchange="dirty=true;paintOk()" onsubmit="event.preventDefault();confirmRow()">'+
 '<div class="brMainCol">'+(dg?'<div class="dgHead">'+btn(icon('back')+'<span>Voltar</span>','dgStep(1)','brBack')+'<b class="num'+(String(ask.id||nameAt(r)).length>7?' long':'')+'">'+esc(ask.id||nameAt(r))+'</b><em>Vazia</em></div>':'')+'<div class="brTop"><div id="brLot"></div>'+btn('Não é este','notThis()','brNo')+'</div>'+
 '<div class="brWho"><h1 class="num" '+tagSize(ask.id||nameAt(r))+'>'+esc(ask.id||nameAt(r))+'</h1>'+chipLine(r[4])+(untagged(r[8])&&!ask.id?'<p class="brCalfTxt">'+esc(calfText(r,s.date))+'</p>':'')+(dgFree(s)?dgSituation(r,s,reproPool,reproChildren):'')+(dg?'<p id="dgPast" class="ok"></p>':'')+'<div id="brNotes"></div>'+(ask.id&&untagged(r[8])?'':calfLine(j))+'</div>'+
 '<div id="brPick" class="brPickBox"></div><div class="brBody"><div id="brStrip" class="brStrip"></div>'+(dg?dgPanel(s,fill)+parts.dg:'')+(combo?'<div id="implantReview" hidden>'+(ask.d0Blocked?reproReviewPanel():'')+'</div>':ask.d0Blocked?reproReviewPanel():'')+(ask.implantBlock?'<p class="gold">Implante bloqueado: '+esc(ask.implantBlock)+(dg?'. O DG pode ser registrado.':'')+'</p>':'')+
 (combo?'<div id="implantBody" hidden>'+protoCard('<p id="implantInterval"></p>'+parts.proto)+parts.implant+'</div>':dg?'<div id="implantBody" hidden></div>':'')+(dg?'<details class="dgLink"><summary>Vínculo da IA / monta natural / idade diferente</summary>'+links+gestPanel(fill?.values)+'</details>':unsure?links:'')+(!combo&&parts.proto?protoCard(parts.proto):'')+(birth?'':dg&&snap?'<div class="dgSnap">'+snap+'</div>':snap)+cards+(parts.main?'<div class="brAsks">'+parts.main+'</div>':'')+(birth?twinPanel(fill?.values)+snap:'')+'</div>'+
 '<div class="brFoot">'+(parts.sale||'')+'<button type="button" id="dgSave" class="brMain" onclick="confirmRow(true)">Confirmar</button>'+btn('Ver ficha completa','toggleMore(true)','brMore')+'</div></div>'+
 '<div class="brExtra" id="brExtra"><div class="brExTop"><div><h2 class="num idVisual">'+esc(ask.id||nameAt(r))+'</h2>'+chipLine(r[4])+'</div>'+(j<0?'':editButton(j))+'</div>'+animalFacts(s,r,j)+
 '<h3>Deste manejo</h3>'+(unsure||dg?'':links)+(dg?'<label>Etapa do DG no Concept Plus<select id="dgStage" onchange="refreshDG()">'+option('initial','DG inicial','')+option('final','DG final','')+'</select></label>':'')+'<div class="grid">'+parts.extra+'</div>'+btn('Voltar ao animal','toggleMore(false)','brMain ready brBackTo')+'</div>'+parts.hidden+'</form>'
 conditionalD0(s);cycleInfo(s,z0)
 if(dg&&$('gestBox'))$('gestBox').oninput=()=>{gestRefresh(s.date,fieldEl(s,'Resultado').value.startsWith('1'),$('iaRef').value);paintOk()}
 syncPicks();paintStrip();scaleToForm();paintScale();paintOk();paintProto(true)
 if(solo&&$('v'+names.indexOf('Peso (kg)'))?.focus)$('v'+names.indexOf('Peso (kg)')).focus({preventScroll:true})
 dirty=false;window.scrollTo(0,0)
}
function animalFacts(s,r,j){
 const dg=isDiagnosis(s.ops),a=[['Sexo',nice(r[1])],['Tipo',isMale(r)||lists.Categoria.includes(r[13])?'':nice(r[13])],['Idade',ageText(r[10])],['Chip',r[4]||'Sem chip'],['Mãe',r[28]],['Local',r[21]],['Lote reprodutivo',reproductiveLot(r)!==r[59]?reproductiveLot(r):''],['Último peso',r[51]?r[51]+' kg'+(r[50]?' em '+r[50]:''):''],['Último parto',r[69]],['Última IATF',r[61]],dg&&r[65]?['DG do cadastro',[r[65],r[67]].filter(Boolean).join(' · ')]:null]
 return '<h3>Deste animal</h3>'+a.filter(x=>x&&x[1]).map(x=>fact(x[0],x[1])).join('')+(j<0?'':pastBox(j))
}
function toggleMore(on){$('capture').classList?.toggle('more',on);window.scrollTo(0,0)}

// Nada bloqueia: o botão diz o que falta e salva assim mesmo. O que faltou vira pendência da sessão.
function lacking(){
 const s=sessions[0],names=fieldNames(s),v=k=>names.includes(k)?String($('v'+names.indexOf(k))?.value||'').trim():null,dg=isDiagnosis(s.ops),implant=implantOn(s)
 const miss=[],need=(k,t)=>{if(v(k)==='')miss.push(t)}
 if(dg)need('Resultado','resultado')
 if(dg&&!implant&&/^0/.test(v('Resultado'))&&$('destV')?.value!=='Descarte')need('Ciclicidade DG','ciclicidade')
 if(dg&&/^1/.test(v('Resultado'))&&['natural','unknown'].includes($('iaRef')?.value)){
 const a=gestRead();if(a[gestKeys[0]]&&!gestEstimate(s.date,a[gestKeys[0]],a[gestKeys[1]],a[gestKeys[2]]))miss.push('idade gestacional inválida')
 }
 // Origem é inferida do ciclo, nunca exigida como escolha da rodada.
 if(s.ops.includes('D0')&&(!dg||implant)){need('Ciclicidade','CL');need('ECC','ECC')}
 else if(s.ops.includes('ECC'))need('ECC','ECC')
 for(const [k,t] of [['Peso (kg)','peso'],['Dispositivo retirado','retirada'],['Dia da ressinc','dia da ressinc'],['Touro','touro'],['Inseminador','inseminador'],['Vacina','vacina'],['Vermífugo','vermífugo'],['Sexo da cria','sexo'],['Condição','condição'],['Causa da morte','causa'],['Destino da venda','destino']])if((k!=='Peso (kg)'||!s.ops.includes('Venda'))&&!(k==='Destino da venda'&&canSell(s)))need(k,t)
 if(s.ops.includes('Parto'))miss.push(...twinLacking())
 return miss
}
function paintOk(){
 const b=$('dgSave');if(!b||!ask)return
 paintProto()
 const wantsImplant=(!isDiagnosis(sessions[0].ops)||implantOn(sessions[0]))&&sessions[0].ops.some(k=>['D0','Ressinc'].includes(k));
 b.disabled=!!(wantsImplant&&ask.implantBlock);if(b.disabled){b.textContent='Implante bloqueado: '+ask.implantBlock;return}
 b.disabled=!!ask.d0Blocked&&(!isDiagnosis(sessions[0].ops)||wantsImplant)&&!reproReviewReady();if(b.disabled){b.textContent='Retifique a situação reprodutiva';return}
 const s=sessions[0],miss=lacking(),names=fieldNames(s),res=names.includes('Resultado')?$('v'+names.indexOf('Resultado')).value:'',implant=implantOn(s)
 if(isDiagnosis(s.ops)&&!gestCanSave(s.date,res,$('iaRef')?.value)){b.disabled=true;b.textContent='Confira a idade e a origem da gestação';return}
 const kg=oddWeight(s)
 b.className='brMain'+(miss.length||kg?' pend':' ready')+(ask.j<0||implant||miss.length||kg||/^0/.test(res)&&$('destV')?.value?' long':'')
 b.textContent=miss.length?(ask.j<0?'Cadastrar':'Confirmar')+' sem '+(miss.length>2?miss.slice(0,2).join(', ')+' e mais '+(miss.length-2):miss.join(' e ')):kg?'Confirmar com '+kg:ask.j<0?'Cadastrar e confirmar':isExit(s.ops)?'Confirmar '+s.ops[0].toLowerCase():names.includes('Venda')&&$('v'+names.indexOf('Venda')).value==='SIM'?'Confirmar venda':implant?'Confirmar DG e novo D0':/^0/.test(res)&&$('destV')?.value?'Confirmar '+({Descarte:'descarte','Monta natural':'para o touro'}[$('destV').value]||'no rebanho'):res==='Descarte'?'Confirmar descarte':'Confirmar'
 $('capture')?.classList?.toggle('tight',implant)
 paintSale()
 fitAnimal()
}
// Peso fora do normal quase sempre é dedo a mais ou a menos. Avisa no botão e segue.
function oddKg(k,n){
 if(k==='Peso ao nascer (kg)')return n<10||n>80?' ':''
 if(k!=='Peso (kg)')return ''
 return n<15||n>1300?' ':oddForAnimal(n)
}
// A mesma conta do servidor do WhatsApp. A folga é grande: só pega o que não existe, como um zero a mais.
function oddForAnimal(n){
 const r=active===null?null:rowAt(active),s=sessions[0]
 if(!r||!s||!ask||typeof dayStamp==='undefined')return ''
 return oddForAnimalAt(n,r,s.date,()=>ask.pesos=ask.pesos||historyFor(r,sessions.slice(1).flatMap(x=>x.records.filter(z=>key(z.id)===key(r[8])).map(z=>({s:x,z})))))
}
// Compartilhada com o formulário individual, sem depender da tela do brete.
function oddForAnimalAt(n,r,date,history){
 const day=864e5,at=dayStamp(date),born=dayStamp(r[10]),age=at===null||born===null||born>at?-1:(at-born)/day
 if(age>=0&&n>60+1.8*age||age>180&&n<(age>730?180:age>365?100:60))return ' aos '+(age<31?age+(age===1?' dia':' dias'):age<730?Math.floor(age/30.44)+(age<61?' mês':' meses'):Math.floor(age/365.25)+' anos')
 const last=history().filter(p=>!p.conflict&&p.d<at).pop()
 if(!last)return ''
 const d=(at-last.d)/day
 return n>last.kg+30+2.5*d||d<=180&&n<last.kg*.7?', antes '+last.kg.toLocaleString('pt-BR')+' kg':''
}
function oddWeight(s){
 for(const k of fieldNames(s)){const v=/\(kg\)$/.test(k)?String($('v'+fieldNames(s).indexOf(k))?.value||'').trim():'',n=Number(v.replace(',','.')),why=v&&n>0?oddKg(k,n):'';if(why)return n.toLocaleString('pt-BR')+' kg'+why.trimEnd()}
 return ''
}
// O número encolhe só o necessário para tudo caber sem rolar.
function fitAnimal(){
 const h=typeof document!=='undefined'&&document.querySelector?.('#capture .brWho h1')
 if(!h?.style||typeof innerWidth==='undefined'||typeof getComputedStyle!=='function')return
 h.style.fontSize=''
 const col=document.querySelector('.brMainCol'),over=innerWidth<900?document.documentElement.scrollHeight-innerHeight:col.scrollHeight-col.clientHeight
 if(over>0)h.style.fontSize=Math.max(innerHeight<660?54:68,parseFloat(getComputedStyle(h).fontSize)-over/.9)+'px'
}
// O toque no botão sempre salva. O Enter do teclado ou do bastão só salva com tudo preenchido.
function confirmRow(tap){
 if(ask&&chipInKg(sessions[0]))return
 if(!tap&&lacking().length){paintOk();document.activeElement?.blur?.();return}
 saveRow()
}
function commonType(r){const n={};for(const x of rows)if(x[13]&&key(x[1])===key(r[1]))n[x[13]]=(n[x[13]]||0)+1;return Object.entries(n).sort((a,b)=>b[1]-a[1])[0]?.[0]||null}
// Mudanças de identificação e de cadastro que entram junto com o manejo.
function askEvents(s,r,values){
 const list=[],add=(t,a,b,why,extra)=>list.push(newEvent(t,a,b,why,extra||{},list.length*5)),campos={}
 const cat=values.Categoria||ask.strip.cat.v,race=values['Raça']||ask.strip.raca.v,rep=s.ops.some(x=>femaleOps.includes(x))
 if(ask.j<0){
  const ficha=draftRow.slice();ficha[13]=writesCategory(ficha)?cat||null:commonType(ficha);ficha[14]=race||null
  if(key(ask.lot)!==key(ask.casa))for(const [k,[,v]] of Object.entries(lotFields(ficha,ask.k,ask.lot)))ficha[k]=v
  add('novo',null,{id:ficha[8],rfid:ficha[4]},'Cadastrado no manejo',{ficha});return list
 }
 let now={id:r[8],rfid:r[4]||null}
 if(ask.volta)add('dados',now,now,backWord,{campos:{}})
 if(ask.id&&key(ask.id)!==key(r[8])){add('numero',now,{id:key(ask.id),rfid:now.rfid},untagged(r[8])?tagWhy:numberReasons[0]);now={id:key(ask.id),rfid:now.rfid}}
 if(ask.chip&&chipKey(ask.chip)!==chipKey(r[4])){
  const why=ask.why||chipReasons[0]
  if(now.rfid&&why===wrongChip){add('retirar',now,{id:now.id,rfid:null},why);now={id:now.id,rfid:null}}
  add('chip',now,{id:now.id,rfid:ask.chip},now.rfid?why:'Chip colocado');now={id:now.id,rfid:ask.chip}
 }
 if(cat&&cat!==r[13]&&writesCategory(r)&&(ask.mudou.cat||!r[13]&&rep))campos[13]=[r[13]||null,cat]
 if(race&&race!==r[14]&&(ask.mudou.raca||!r[14]&&rep))campos[14]=[r[14]||null,race]
 if(ask.lot&&key(ask.lot)!==key(ask.casa))Object.assign(campos,lotFields(r,ask.k,ask.lot))
 if(Object.keys(campos).length)add('dados',now,now,'Alterado no manejo',{campos})
 return list
}
function rowAfter(r,events){
 const x=r.slice()
 for(const e of events){if(e.ficha)return e.ficha.slice();x[8]=e.depois.id;x[4]=e.depois.rfid;for(const [k,[,v]] of Object.entries(e.campos||{}))x[k]=v}
 return x
}
function saveRow(){
 if(page!=='work'||active===null||!sessions[0]||sessions[0].end)return;
 var before=JSON.stringify(sessions[0]),next=JSON.parse(JSON.stringify(sessions)),s=next[0],r=rowAt(active),z=active<0?undefined:previous(s,active),values={},issues=[]
 const dg=isDiagnosis(s.ops),combo=dg&&s.ops.includes('D0')
 const implant=combo&&fieldEl(s,'Resultado').value==='0 · Vazia'&&$('withD0')?.value==='1'
 const wantsImplant=(!dg||implant)&&s.ops.some(k=>['D0','Ressinc'].includes(k))
 if(dg&&dgMale(r)){maleAlert(active,{});return}
 if(wantsImplant&&dgCheck(r,s)){signalAlert('repro');return}
 const pool=cycles().filter(t=>t.envio!==s.envio),children=rows.filter(x=>x[0]===r[0]&&key(x[28])===key(r[8])).map(x=>x[10])
 const retifNeeded=!validReproReview(z?.values)&&(reproNeedsReview(s,r,pool,children)||implant&&reproState(r,pool,s.date,children).status==='Prenha')
 if(retifNeeded&&!reproReviewReady()){signalAlert('repro');return}
 if(dg&&!gestCanSave(s.date,fieldEl(s,'Resultado').value,$('iaRef')?.value)){signalAlert('repro');return}
 const stage=dg?($('dgStage')?.value||(s.ops.includes('DG final')?'final':'initial')):''
 const sale=canSell(s),out=sale&&$('v'+fieldNames(s).indexOf('Venda')).value==='SIM'
 fieldNames(s).forEach(function(k,n){if(combo&&!implant&&fields[0].includes(k))return;var v=$('v'+n).value.trim();if(sale&&!out&&(k==='Venda'||saleKeys.includes(k)))return;var num=Number(v.replace(',','.'));values[k]=v
 if(!v&&['Ciclicidade DG','Origem da prenhez','Protocolo de indução','Ressincronização','Último parto','Observação','Porteira','GnRH','Partida','Cio','Tipo de parto','Condição','Peso ao nascer (kg)','Brinco da cria','Comprador','Preço'].indexOf(k)<0&&!(k==='Peso (kg)'&&s.ops.includes('Venda')))issues.push(k)
 if(v&&(k==='ECC'||k.indexOf('(kg)')>=0)&&(!isFinite(num)||num<=0||oddKg(k,num)||k==='ECC'&&(num<1||num>5||!Number.isInteger(num*4))))issues.push('Conferir '+k)
 if(k==='Preço'&&v&&!brNum(v))issues.push('Conferir preço')
 if(k==='Resultado'&&!v)values[k]='SDG'
 if(k==='Resultado'&&v==='SDG')issues.push('DG pendente')
 })
 if(retifNeeded){Object.assign(values,reproReviewData(s));issues.push(reproReviewIssue)}else if(z&&validReproReview(z.values)){for(const k of reproReviewKeys)values[k]=z.values[k];if(z.values["Revisão da retificação"])values["Revisão da retificação"]=z.values["Revisão da retificação"];if(z.issues?.includes(reproReviewIssue))issues.push(reproReviewIssue)}
 if(out||s.ops.includes('Venda'))priceTag(values,guide(s),ask.repriced?null:z?.values)
 if(s.ops.includes('D0')&&(!combo||implant)){
 if(values['Indução']!=='SIM')values['Protocolo de indução']=''
 else if(!values['Protocolo de indução'])issues.push('Protocolo de indução')
 if(implant&&ask.ressincDays){
 values['Ressincronização']='R'+ask.ressincDays
 values['Dias reais da ressinc']=String(ask.ressincDays)
 values['Data IA anterior ressinc']=ask.ressincDate
 if(ask.ressincDays===30)values['DG imediato ressinc']='SIM'
 if(!values['Ordem IATF']||values['Ordem IATF']==='IATF1'){values['Ordem IATF']='';issues.push('Conferir ordem da IATF')}
 }else if(values['Ordem IATF']==='IATF1')values['Ressincronização']=''
 else if(!values['Ressincronização'])issues.push('Ressincronização')
 const n=ressincDays(values['Ressincronização'])
 if(n){values['Ressincronização']='R'+n;values['Dias reais da ressinc']=String(n);if(!ressincClassification(n,values['DG imediato ressinc']==='SIM'))issues.push('Ressinc fora da classificação Concept Plus')}
 else if(values['Ressincronização'])issues.push('Conferir dias reais da ressinc')
 if(values.Categoria&&['Primípara','Secundípara','Multípara'].includes(values.Categoria)&&!values['Último parto'])issues.push('Último parto')
 if(s.service&&['Estado','Município','Estação','Regional'].some(k=>!s.service[k]))issues.push('Dados do serviço D0')
 }
 if(s.ops.includes('Ressinc')){const n=ressincDays(values['Dia da ressinc']);if(n){values['Dia da ressinc']='R'+n;values['Dias reais da ressinc']=String(n);if(!ressincClassification(n))issues.push('Ressinc fora da classificação Concept Plus')}else issues.push('Conferir dias reais da ressinc')}
 if(s.ops.some(x=>x.startsWith('DG'))){
 if(implant)values['Ciclicidade DG']=({'Cíclica':'SIM','Anestro':'NÃO'})[values.Ciclicidade]||''
 if(!values.Resultado.startsWith('0'))values['Ciclicidade DG']=''
 else if(!values['Ciclicidade DG']&&(implant||$('destV')?.value!=='Descarte'))issues.push('Ciclicidade DG')
 if(stage!=='final')values['Origem da prenhez']=''
 else{
 if(!values.Resultado.startsWith('1'))values['Origem da prenhez']=''
 else if(!values['Origem da prenhez']&&!['natural','unknown'].includes($('iaRef')?.value)){values['Origem da prenhez']=linkedOrder(s,{id:r[8],rfid:r[4]},$('iaRef')?.value);if(!values['Origem da prenhez']&&!$('iaRef')?.value)issues.push('Origem da prenhez')}
 }}
 if(values.Touro&&typeof bullIdentity==='function'){
 const meta=bullIdentity('v'+fieldNames(s).indexOf('Touro'))
 if(!meta.bullReg||!meta.bullCode)issues.push('Conferir registro e código do touro')
 Object.assign(values,meta)
 }
 const events=askEvents(s,r,values),r2=rowAfter(r,events),was=active>=0&&inGroup(r,s)&&(!!z||alive(r)),is=inGroup(r2,s),lotOnly=!is&&onlyLotDiffers(r2,s)
 if(events.length)s.ident=(s.ident||[]).concat(events)
 if(!dgFree(s))s.expected+=(is?1:0)-(was?1:0)
 if(!is&&!lotOnly)issues.push('Fora do grupo')
 if(ask.fora||z&&z.issues.includes('Conferir saída do rebanho')&&goneOf(r))issues.push('Conferir saída do rebanho')
 if(r[1]==='MACHO'&&s.ops.some(x=>femaleOps.includes(x)))issues.push('Conferir sexo')
 else if(dgDirect(s.ops)&&dgCheck(r,s))issues.push('Conferir cadastro')
 if(!z){z={};s.records.push(z)}
 // O parto entrou depois da correção: o pedido de edição sai.
 if(s.pedidos)s.pedidos=s.pedidos.filter(p=>key(p.id)!==key(r2[8]))
 Object.assign(z,{id:r2[8],rfid:r2[4],local:r2[21],loteIA:values['Lote IATF']||r2[59],loteReprodutivo:reproductiveLot(r2),tipo:r2[13],categoria:isMale(r2)?'':ask.strip.cat.v,sexo:r2[1]})
 if(lotOnly)z.deFora=true;else delete z.deFora
 if(s.ops.includes('Parto')){
 const g=resumoMatriz(r,cycles().filter(t=>t.envio!==s.envio),s.date,/parcial/i.test(historyStatus),rows.filter(c=>c[28]&&key(c[28])===key(r[8])).map(c=>c[10]))
 if(g.estimada&&g.origem==='Monta natural'&&g.estado.startsWith('Prenha')&&!/parcial/i.test(historyStatus)){values['Origem da gestação']='Monta natural';values['Reprodutor natural']=g.reprodutor||'';values['Concepção estimada']=frDia(g.concepcao)}
 twinCapture(values,issues)
 issues.push(...calfEvents(s,r2,values))
 }
 if(s.ops.includes('IATF')||s.ops.includes('Retirada')){
 z.d0Ref=$('d0Ref')?.value||''
 if(!z.d0Ref)issues.push('Vincular D0')
 }
 if(s.ops.some(k=>k.startsWith('DG'))){
 z.dgStage=stage
 if(combo){
 z.newD0=implant
 values.Conduta=implant?'Novo D0':values.Resultado==='Descarte'?'Descarte':'Só DG'
 }
 z.iaRef=$('iaRef')?.value||''
 gestCapture(values,issues,s.date,z.iaRef)
 if(z.iaRef==='natural'&&/^1/.test(values.Resultado))values['Origem da prenhez']='Repasse'
 delete z.iaSnapshot
 if(z.iaRef.startsWith('ficha:')){
 const ia=cycles().find(t=>t.farm===s.farm&&t.envio===z.iaRef)
 const item=ia?.records.find(x=>cycleMatch(s,z,ia,x))
 if(item)z.iaSnapshot={date:ia.date,lot:item.loteIA,values:item.values}
 }
 if(z.values?.['Revisão de perda gestacional']&&z.values.Resultado===values.Resultado)values['Revisão de perda gestacional']=z.values['Revisão de perda gestacional']
 else if($('dgPast')?.dataset?.positive==='1'&&/^0/.test(values.Resultado))issues.push('Conferir possível perda gestacional')
 if(!z.iaRef)issues.push('Conferir histórico da IATF')
 destinoCapture(values,implant)
 }
 const now=new Date().toISOString(),lastEvent=events.at(-1)?.time||''
 z.matrizRaca=values['Raça']||ask.strip.raca.v||r2[14]||z.matrizRaca;z.values=values;z.issues=issues;if(scaleSaved(values))z.pesoDe='Balança';else delete z.pesoDe;z.time=now>lastEvent?now:new Date(Date.parse(lastEvent)+1).toISOString()
 if(ask.rule!=null&&ask.rule!=='')s.guia={...guide(s),regras:{...guide(s).regras,[key(ask.casa)||'+sem']:ask.rule}}
 const keep={before,z:JSON.parse(JSON.stringify(z)),j:active,draft:active<0?draftRow:null,sel:{lot:ask.lot,mudou:{...ask.mudou},strip:JSON.parse(JSON.stringify(ask.strip))},opt:{via:ask.via,chip:ask.chip,why:ask.why,id:ask.id,volta:ask.volta,fora:ask.fora,mae:true,conferir:true}}
 if(put(next)){
  if(events.length||s.ops.includes('Parto')||isExit(s.ops)||sale)rebuild()
  undoData={...keep,after:sessionMark(sessions[0])};linking='';renaming='';calfTag=false
  const calf=untagged(r2[8]),born=s.ops.includes('Parto')?[1,2].map(n=>(s.ident||[]).find(e=>e.uid===calfUid(s,r2,n))).filter(Boolean):[]
  signalAlert(issues.length?'pending':'ok');work('✓ '+nameAt(r2)+(isExit(s.ops)?', '+s.ops[0].toLowerCase()+' registrada':out?calf?' vendida':' vendido':calf?' salva':born.length>1?' salvo, 2 crias no rebanho':born.some(e=>untagged(e.depois.id))?' salvo, cria sem brinco no rebanho':' salvo'))
 }
}
function sessionMark(s){return JSON.stringify({...s,guia:0})}
function undoReady(){return !!undoData&&undoData.after===sessionMark(sessions[0])}
// Desfazer devolve o registro, o lote e o cadastro, e reabre o animal com as respostas.
function undoLast(){
 if(!undoReady())return work()
 const u=undoData,back=JSON.parse(u.before)
 back.guia={...back.guia,modo:guide(sessions[0]).modo}
 if(!put([back,...sessions.slice(1)]))return
 undoData=null;rebuild();draftRow=u.draft
 enter(u.j,{...u.opt,fill:u.z,sel:u.sel})
}
// Editar cadastro no meio do manejo não perde o que já foi respondido.
function refreshAnimal(){
 const s=sessions[0],values={},keep={d0Ref:$('d0Ref')?.value,iaRef:$('iaRef')?.value,dgStage:$('dgStage')?.value,newD0:$('withD0')?.value==='1'},more=$('capture')?.classList?.contains('more')
 fieldNames(s).forEach((k,n)=>values[k]=$('v'+n).value)
 if($('twOn'))twinCapture(values,[])
 if($('destV'))destinoCapture(values,false)
 if('Touro' in values&&typeof bullIdentity==='function')Object.assign(values,bullIdentity('v'+fieldNames(s).indexOf('Touro')))
 const r=rowAt(ask.j),casa=homeLot(r,ask.k),strip=ask.strip
 if(key(ask.lot)===key(ask.casa))ask.lot=casa
 ask.casa=casa
 if(!ask.mudou.cat&&r[13]&&writesCategory(r))strip.cat={v:r[13],o:'cad'}
 if(!ask.mudou.raca&&r[14])strip.raca={v:r[14],o:'cad'}
 ask.fill={values,...keep};ask.sel={strip};ask.redo=true
 form(ask.j);syncStrip();dirty=true
 if(more)toggleMore(true)
}

// O DG avulso não seleciona lote. Sessões antigas com filtros continuam no grupo original.
function dgExamined(s){return s.records.filter(z=>/^(0|1|SDG)/.test(z.values?.Resultado||'')).length}
function dgDirect(ops){return ops.length===1&&isDiagnosis(ops)}
function dgFree(s){return dgDirect(s.ops)&&!Object.values(s.filters||{}).some(Boolean)}
// Cadastro que não combina com DG. Avisa e fica para conferir, mas não impede: o cadastro também pode estar errado.
// A exceção é o macho, que nunca recebe diagnóstico: veja maleAlert.
// Morte e venda lançadas têm aviso próprio, igual ao dos outros manejos.
function dgCheck(r,s){
 if(frStamp(r[31])!=null&&frStamp(r[31])<=frStamp(s.date))return 'Animal vendido'
 if(/^(M|MACHO)$/.test(key(r[1])))return 'Macho'
 if(!/^(F|FÊMEA|FEMEA)$/.test(key(r[1])))return 'Confira o sexo do animal'
 const birth=frStamp(r[10]),at=frStamp(s.date)
 if(birth!=null&&birth>at)return 'Nascimento posterior à data do manejo'
 if(key(r[13])==='BEZERRA'||(birth!=null&&at-birth<365*864e5&&frStamp(r[19])==null))return 'Bezerra'
 return ''
}
function dgSituation(r,s,pool,children){
 const m=resumoMatriz(r,pool,s.date,/parcial/i.test(historyStatus),children)
 const state=reproState(r,pool,s.date,children,m),at=frStamp(s.date)
 const days=d=>Math.floor((at-d)/864e5)
 const lines=[]
 if(animalPurpose(r)==='Engorda')lines.push('Fêmea de engorda · conferir finalidade')
 if(state.conflict)lines.push('Histórico divergente · conferir')
 else if(state.status==='Prenha')lines.push('Reconfirmação · prenhez anterior')
 else if(state.status==='Aguardando DG'){
  const ia=m.ia&&state.coverage===m.ia.d
  lines.push(ia&&!state.pending?'IA recente · '+days(state.coverage)+' dias':'Aguardando DG')
 }else if(m.fim?.tipo==='Parto'&&!m.eventos.some(e=>e.d>m.fim.d&&e.tipo.startsWith('DG'))){
  lines.push('Pós-parto · '+days(m.fim.d)+' dias')
  const crias=rows.filter(c=>c[0]===r[0]&&c[28]&&key(c[28])===key(r[8])&&frStamp(c[10])===m.fim.d)
  if(crias.length)lines.push('Cria · '+crias.map(c=>[nameAt(c),c[4]].filter(Boolean).join(' · ')).join(', '))
 }else lines.push(state.status==='Vazia'?'Último estado · Vazia':'Histórico incompleto · avaliar')
 const rumo=destinoAtual(m)
 if(rumo)lines.push(destinoTexto(rumo)+' · '+frDia(rumo.d))
 if(m.origem==='Monta natural'||(r[60]&&frStamp(r[61])!=null&&state.coverage===frStamp(r[61])&&m.ia?.d!==state.coverage))lines.push(m.origem==='Monta natural'?'Monta natural':'Lote de monta · '+r[60])
 if(/parcial/i.test(historyStatus))lines.push('Histórico parcial')
 return '<div id="dgSituation" class="gold" role="status">'+lines.map(esc).join('<br>')+'</div>'
}
