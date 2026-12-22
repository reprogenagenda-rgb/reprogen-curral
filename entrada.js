function locationIsLocal(){return typeof location!=='undefined'&&!/^https?:$/.test(location.protocol)}
'use strict';
function $(id){return document.getElementById(id)}
function esc(v){return String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')}
function key(v){return String(v||'').trim().toUpperCase()}
function num(n){return n.toLocaleString('pt-BR')}
function icon(k){var paths={home:'M3 11l9-8 9 8v10h-6v-7H9v7H3z',go:'M9 5l7 7-7 7',find:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',clip:'M8 5H4v17h16V5h-4M8 3h8v4H8zM8 14l3 3 5-6',lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3',list:'M4 6h16M4 12h16M4 18h16',back:'M15 5l-7 7 7 7',farm:'M3 21V9.5L12 4l9 5.5V21M3 21h18M9 21v-6h6v6',tag:'M3 12V3h9l9 9-9 9zM7.5 7.5h.01',up:'M12 16V4M7 9l5-5 5 5M4 20h16'};
return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'}
function btn(label,fn,cls){return '<button type="button" class="'+(cls||'')+'" onclick="'+fn+'">'+label+'</button>'}
var db=JSON.parse($('db').textContent),cols=db[0],rows=db[1],lookup=Object.create(null),storeKey='rp-modelo-sessoes-1',sessions=[],page='',current=null,selection=[],matches=[],limit=25,filters={},draft={},dirty=false,active=null;
var op=['D0','IATF','DG 30–60','DG final','Pesagem','ECC','Desmama','Parto','Ressinc','Aborto','Vacina','Vermífugo','Retirada','Brinco e chip'],identOp='Brinco e chip';
var fields=[
 ['Protocolo','Uso do dispositivo','Ciclicidade','Fabricante','Categoria','Indução','Protocolo de indução','Último parto','Ordem IATF','Ressincronização','ECC','Raça','Lote IATF'],
 ['Touro','Inseminador','Partida','Cio','GnRH'],
 ['Resultado','Ciclicidade DG'],['Resultado','Ciclicidade DG','Origem da prenhez'],['Peso (kg)'],['ECC'],['Peso (kg)','Destino'],['Brinco da cria','Sexo da cria','Peso ao nascer (kg)','Condição','Tipo de parto'],['Dia da ressinc','Uso do dispositivo'],['Fase estimada'],['Vacina','Dose da vacina'],['Vermífugo','Dose do vermífugo'],['Dispositivo retirado'],[]];
var lists={'Uso do dispositivo':['Monodose','Novo','Usado1x','Usado2x','Usado3x'],'Categoria':['Nulípara Precoce','Nulípara','Primípara','Secundípara','Multípara','Solteira'],'Indução':['SIM','NÃO'],'Ordem IATF':['IATF1','IATF2','IATF3','IATF4','IATF5'],'Ressincronização':['R14','R22','R23','R30'],'Ciclicidade DG':['SIM','NÃO'],'Origem da prenhez':['IATF1','IATF2','IATF3','IATF4','IATF5','Repasse'],'Dispositivo retirado':['SIM','NÃO'],'Resultado':['1 · Prenhe','0 · Vazia','0D · Vazia para descarte','SDG','Descarte'],'Cio':['CIO','NÃO CIO','NA'],'GnRH':['SIM','NÃO'],'Ciclicidade':['Cíclica','Anestro','Não avaliada'],'Dia da ressinc':['R14','R22','R23','R30'],'Sexo da cria':['Fêmea','Macho'],'Condição':['Viva','Natimorta'],'Tipo de parto':['Normal','Assistido','Cesárea']};
var catalog={42:'Lote reprodutivo',21:'Localidade atual',59:'Lote da estação de monta IA',1:'Sexo',65:'Último DG do cadastro'},counts={},legacy=[];
try{sessions=JSON.parse(localStorage.getItem(storeKey)||'[]');legacy=JSON.parse(localStorage.getItem('rp-cp-20261218-local')||'[]')}catch(e){}
function reproductiveLot(r){
 var raw=String(r[42]||'').trim(),parts=raw.split(' • '),lot=parts[parts.length-1]
 if(parts.length>1&&(String(r[59]||'').endsWith(' • '+lot)||/^FUNDO DE (BOI|MATERNIDADE)$/.test(lot)))return lot
 return raw
}
function lotLabel(r){return [reproductiveLot(r)||r[59],r[21]].filter(Boolean).join(' · ')||'Sem lote informado'}
function value(r,k){if(+k===42)return reproductiveLot(r)||'Sem lote reprodutivo';return r[k]||({21:'Sem localidade',59:'Sem lote de IA',65:'Sem DG informado'}[k]||'Não informado')}
function put(data){try{localStorage.setItem(storeKey,JSON.stringify(data));sessions=data;return true}catch(e){alert('Não foi possível salvar no aparelho. Verifique o espaço disponível.');return false}}
function leave(){if(dirty&&!confirm('Descartar as alterações desta ficha?'))return false;dirty=false;return true}
function show(name,html){page=name;$('head').innerHTML=name==='home'?'<span class="pill">Simulação</span>':btn(icon('home')+' Início','home()');$('app').className=name==='read'?'ro':'';$('app').innerHTML=html;window.scrollTo(0,0)}
function pageHeading(title,desc){return '<div class="top"><h1>'+esc(title)+'</h1><p>'+esc(desc)+'</p></div>'}
function fact(a,b){return '<div class="row fact"><span>'+esc(a)+'</span><b>'+esc(b==null||b===''?'—':b)+'</b></div>'}
function option(v,t,selected){return '<option value="'+esc(v)+'"'+(v===selected?' selected':'')+'>'+esc(t)+'</option>'}
function scene(){return '<svg viewBox="0 0 360 168" aria-hidden="true"><defs><linearGradient id="sun" x2="0" y2="1"><stop stop-color="#ffcc68"/><stop offset="1" stop-color="#f29c20"/></linearGradient></defs><circle cx="260" cy="91" r="54" fill="url(#sun)"/><path fill="#49534c" d="M0 168Q96 94 165 109T360 66V168Z"/><path fill="#333e39" d="M80 168Q210 80 360 107V168Z"/><path fill="#1a2424" d="M0 168Q200 151 360 98V168Z"/><g stroke="#10171a" fill="none" stroke-width="2"><path d="M134 143L360 94M134 152L360 112"/><path stroke-width="6" d="M177 128v34m44-45v39m51-50v42m62-61v49"/></g><path fill="#202921" d="M151 123l2-30-18-20 18 12 3-23 4 23 24-14-21 23 1 26z"/><path fill="#303b32" d="M109 73Q108 53 128 53Q139 26 166 43Q178 34 191 57Q223 82 177 80Q130 92 109 73"/></svg>'}
function home(){
 if(!leave())return;
 var s=sessions[0],ongoing=s&&!s.end;
 show('home','<div class="hero">'+scene()+'<div class="cap gold">Dados fictícios</div><h1>' + esc(rows[0][0]) + '</h1><div class="nums">'+[['Animais',rows.length],['Fêmeas',counts[1]['FÊMEA']],['Machos',counts[1].MACHO]].map(function(x){return '<div><b>'+num(x[1])+'</b><span>'+x[0]+'</span></div>'}).join('')+'</div></div><h2>O que você vai fazer?</h2><div class="cards">'+
 btn('<span class="symbol">'+icon('clip')+'</span><div><b>'+(ongoing?'Continuar manejo':'Iniciar manejo')+'</b><p>'+(ongoing?esc(operationName(s))+' · '+s.records.length+' registrados':'Escolha o grupo e as atividades do dia.')+'</p></div>'+icon('go'),ongoing?'work()':'setup()','card primary')+
 btn('<span class="symbol">'+icon('find')+'</span><div><b>Só consultar</b><p>Busque por brinco ou RFID e veja a ficha sem alterar dados.</p></div>'+icon('go'),'readOnly()','card read')+(ongoing?'':btn('<span class="symbol">'+icon('tag')+'</span><div><b>Brinco e chip</b><p>Ligue o chip ao brinco visual, troque o que caiu ou mude o número.</p></div>'+icon('go'),'identStart()','card'))+'</div>'+
 '<div class="panel">'+btn('<span>'+icon('list')+' &nbsp; Sessões e pendências</span>'+icon('go'),'historyPage()','item')+
 (ongoing?btn('Conferir ou encerrar sessão','summary(0)','item gold'):'')+
 (locationIsLocal()?'':btn('<span>Cadastro de lotes e animais<p>Ambiente de demonstração</p></span>'+icon('go'),"location.href='demo.html'","item"))+'</div><div class="foot">Os lançamentos ficam neste aparelho.<br>A base do MultBovinos permanece intacta.</div>')
}
function filterFields(ids){return ids.map(function(k){return '<label>'+catalog[k]+'<select id="f'+k+'" onchange="applyFilters()"><option value="">Todos</option>'+Object.keys(counts[k]).sort(function(a,b){return a.localeCompare(b,'pt-BR',{numeric:true})}).map(function(x){return option(x,x+' ('+num(counts[k][x])+')',filters[k])}).join('')+'</select></label>'}).join('')}
function inside(r,f){return Object.keys(f).every(function(k){return !f[k]||value(r,k)===f[k]})}
function applyFilters(){Object.keys(catalog).forEach(function(k){if($('f'+k))filters[k]=$('f'+k).value});if(page==='setup')preview();else search()}
function searchBox(){return '<div class="search">'+icon('find')+'<input id="q" placeholder="Brinco ou RFID" aria-label="Brinco ou RFID" autocomplete="off" autocapitalize="characters" oninput="search()" onkeydown="if(event.key===&quot;Enter&quot;){event.preventDefault();readEnter(this)}"><button aria-label="Limpar" onclick="clearQ()">×</button></div>'}
function clearQ(){if(!leave())return;$('q').value='';search();window.scrollTo(0,0);$('q').focus()}
function readOnly(){if(!leave())return;filters={};show('read','<div class="line mint">'+icon('lock')+'<b>Somente leitura</b></div><h2>Consultar rebanho</h2><p>' + esc(rows[0][0]) + ' · 72 campos por animal</p>'+searchBox()+'<details><summary>Filtrar rebanho</summary><div class="grid">'+filterFields([42,59,21,1,65])+'</div>'+btn('Limpar filtros','readOnly()','sp')+'</details><div id="result"></div>');search()}
function search(){
 if(page==='work'&&$('q').value)$('feedback').textContent='';var q=key($('q').value),j=find(q),s=page==='work'?sessions[0]:null;
 if(dirty){$('q').value=rows[active][8];return}
 active=null;limit=25;matches=[];
 if(j!==undefined&&(s||inside(rows[j],filters))){openRow(j,true);return}
 rows.forEach(function(r,i){if(!inside(r,s?s.filters:filters))return;if(!q||key(r[8]).indexOf(q)===0||key(r[4]).indexOf(q)===0||q.length>3&&chipKey(r[4]).indexOf(q)>=0)matches.push(i)});
 renderList()
}
function renderList(){var s=page==='work'?sessions[0]:null,typed=$('q').value.trim();
 if(!matches.length&&typed){$('result').innerHTML=unknownBox(typed);return}
 $('result').innerHTML='<div class="panel"><b>'+num(matches.length)+' animais</b><p>'+(s?'Grupo selecionado · Busca exata em toda a fazenda':'Resultado com os filtros atuais')+'</p>'+matches.slice(0,limit).map(function(j){var r=rows[j];return btn('<div><b>'+esc(r[8])+(s&&previous(s,j)?' · ✓':'')+'</b><span class="dim">'+esc([r[1],r[14],lotLabel(r)].filter(Boolean).join(' · '))+'</span>'+(r[4]?'':'<span class="gold noChip">Sem chip</span>')+'</div>'+icon('go'),'openRow('+j+')','item')}).join('')+(limit<matches.length?btn('Mostrar mais','limit+=25;renderList()','sp'):'')+'</div>'}
function isDiagnosis(ops){return ops.some(k=>k==='DG 30–60'||k==='DG final')}
function animalCard(j){
 var r=rows[j],title='<div class="panel"><small class="gold">'+esc(lotLabel(r))+'</small><h2>'+esc(r[8])+'</h2><p>'+esc([r[1],r[14],r[13]].filter(Boolean).join(' · '))+'</p>'+(page==='work'&&identSession(sessions[0])?'':'<p class="'+(r[4]?'mint':'')+'">'+esc(r[4]?'Chip '+r[4]:'Sem chip eletrônico')+'</p>');
 const diagnosis=page==='work'&&isDiagnosis(sessions[0].ops)
 const previousDG=diagnosis&&r[65]?['DG do cadastro',r[65],r[67]].filter(Boolean).join(' · '):''
 const history=page==='read'||diagnosis?[4,10,28,42,59,61,65,67,69,51]:[4,10,28,42,59,61,69,51]
 return title+(page==='work'?'<p>'+esc([r[59],previousDG,r[51]?r[51]+' kg':''].filter(Boolean).join(' · '))+'</p>':'')+'<details><summary>Identificação e histórico</summary>'+history.filter(function(k){return r[k]!=null}).map(function(k){return fact(cols[k],r[k])}).join('')+trailFacts(plan,j)+'</details></div>';
}
function openRow(j,typed){
 var r=rows[j];active=j;identMode='';if(!typed){$('q').value=r[8];window.scrollTo(0,0)}
 var card='<div id="cardBox">'+animalCard(j)+'</div>';
 if(page==='read'){
 $('result').innerHTML=card+[['Cadastro e genealogia',0,48],['Pesagens e medições',48,55],['Sanidade',55,59],['Reprodução',59,72]].map(function(g){return '<details><summary>'+g[0]+'</summary>'+cols.slice(g[1],g[2]).map(function(c,k){return fact(c,r[k+g[1]])}).join('')+'</details>'}).join('')+btn('Consultar outro animal','clearQ()')
 }else if(page==='work'&&identSession(sessions[0])){
 $('result').innerHTML=(inside(r,sessions[0].filters)?'':'<div class="notice">Animal fora do grupo selecionado. Confira o lote.</div>')+identBox(j)+card+btn('Outro animal','clearQ()')
 if(!typed)focusIdent()
 }else if(page==='work')form(j,card+identBox(j))
}
function localDay(){
 var d=new Date();return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)
}
// Uma passagem pode encerrar uma avaliação e abrir outro ciclo.
var farmHistory=[],historyStatus=''
function cycles(){
 const local=new Set(sessions.map(t=>t.envio))
 return sessions.map(t=>followAnimals(t,plan)).concat(farmPast.filter(t=>!local.has(t.envio)))
}
function hasD0(t,z){return t.ops.includes('D0')&&(!isDiagnosis(t.ops)||z.newD0===true||z.newD0==null&&/^0\s/.test(z.values.Resultado)&&!!z.values.Protocolo)}
function finalExam(t,z){return z.dgStage?z.dgStage==='final':t.ops.includes('DG final')}
function operationName(s){return isDiagnosis(s.ops)&&s.ops.includes('D0')?'DG + Ressincronização':s.ops.map(k=>k==='DG 30–60'?'Diagnóstico de gestação':k).join(' + ')}
function dgCombo(){
 for(const j of [...selection])toggle(j)
 toggle(2);toggle(0)
}
function dgTotals(s){
 const rows=s.records
 const a=[rows.length,rows.filter(z=>/^1/.test(z.values.Resultado)).length,rows.filter(z=>/^0/.test(z.values.Resultado)).length,rows.filter(z=>hasD0(s,z)).length]
 return '<div class="dgTotals">'+['Avaliadas','Prenhas','Vazias','Novos D0'].map((k,i)=>'<span><b>'+a[i]+'</b>'+k+'</span>').join('')+'</div>'
}
function fieldEl(s,k){return $('v'+fieldNames(s).indexOf(k))}
function dgPanel(s,z){
 return '<div id="dgPast" class="gold"></div><h2>Resultado do diagnóstico</h2><div class="grid" id="dgButtons">'+
 ['Prenha','Vazia','Reavaliar','Descarte'].map((k,j)=>btn(k,'chooseDG('+j+')','dgPick')).join('')+
 '</div><p id="dgAlert"></p><div id="dgAction" hidden><div class="grid">'+btn('Iniciar D0','implantMode(true)')+btn('Só DG','implantMode(false)')+'</div></div>'+
 '<input type="hidden" id="withD0" value="'+(z&&hasD0(s,z)?'1':'0')+'">'+
 '<details><summary id="dgStageLabel">Etapa do DG</summary><label>Destino no Concept Plus<select id="dgStage" onchange="refreshDG()">'+option('initial','DG inicial','')+option('final','DG final','')+'</select></label></details>'
}
function chooseDG(i){
 const s=sessions[0],e=fieldEl(s,'Resultado')
 e.value=['1 · Prenhe','0 · Vazia','SDG','Descarte'][i]
 e.dispatchEvent(new Event('change',{bubbles:true}))
}
function implantMode(on){
 $('withD0').value=on?'1':'0';dirty=true;refreshDG()
}
function refreshDG(){
 const s=sessions[0],v=fieldEl(s,'Resultado').value,empty=v==='0 · Vazia',prior=$('dgPast').dataset.positive==='1'
 const show=s.ops.includes('D0')&&empty,implant=show&&$('withD0').value==='1'
 $('dgAction').hidden=!show
 $('dgAction').querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(implant===(j===0))))
 $('dgButtons').querySelectorAll('button').forEach((b,j)=>{
 if(!j)b.textContent=prior?'Permanece prenha':'Prenha'
 b.setAttribute('aria-pressed',String(v===['1 · Prenhe','0 · Vazia','SDG','Descarte'][j]))
 })
 $('dgAlert').textContent=prior&&empty?'DG anterior positivo. Confira a possível perda e a conduta.':v==='Descarte'?'Descarte sem atribuir diagnóstico.':v==='SDG'?'Reavaliação pendente.':''
 const final=$('dgStage').value==='final'
 $('dgStageLabel').textContent=(final?'DG final':'DG inicial')+' · alterar etapa'
 const orig=fieldEl(s,'Origem da prenhez')
 if(orig)orig.closest('label').hidden=!final||!v.startsWith('1')
 fieldEl(s,'Ciclicidade DG').closest('label').hidden=implant||!v.startsWith('0')
 $('implantBody').hidden=!implant
 $('dgSave').textContent=implant?'Salvar DG + novo D0':v==='Descarte'?'Registrar descarte':'Salvar e próximo'
}
function updateExam(s,r,t,z){
 const ref=$('iaRef').value,all=cycles()
 const previous=ref&&ref!=='natural'?all.filter(u=>u.envio!==s.envio&&u.end&&u.date<=s.date&&isDiagnosis(u.ops)).flatMap(u=>u.records.filter(x=>x.iaRef===ref&&cycleMatch(s,r,u,x)&&/^[01]/.test(x.values.Resultado)).map(x=>({date:u.date,result:x.values.Resultado}))).sort((a,b)=>b.date.localeCompare(a.date))[0]:null
 const old=previous?.result??z?.importDG??''
 const positive=/^(1\b|prenhe|positivo)/i.test(old)
 $('dgPast').dataset.positive=positive?'1':'0'
 const day=d=>d.split('-').reverse().join('/')
 const days=t?Math.round((Date.parse(s.date)-Date.parse(t.date))/86400000):0
 $('dgPast').textContent=[t?days+' dias desde a IATF de '+day(t.date):'',old?'DG anterior · '+old+(previous?' · '+day(previous.date):' · ficha importada'):''].filter(Boolean).join(' • ')
 $('dgStage').value=r.dgStage||(s.ops.includes('DG final')||previous||/^(1\b|0\b|prenhe|vazia|positivo|negativo)/i.test(old)?'final':'initial')
 const source=(z?.d0Ref||undefined)&&all.find(u=>u.envio===z.d0Ref&&u.farm===s.farm)
 const start=source&&source.records.find(x=>cycleMatch(s,r,source,x)&&hasD0(source,x))
 const n=Number(start?.values['Ordem IATF']?.match(/\d+/)?.[0])
 const order=fieldEl(s,'Ordem IATF')
 if(order&&(!r.values||!hasD0(s,r)))order.value=n&&n<5?'IATF'+(n+1):s.defaults?.['Ordem IATF']||''
 if(order)order.dispatchEvent(new Event('change'))
 const result=fieldEl(s,'Resultado')
 result.onchange=()=>implantMode(result.value==='0 · Vazia'&&!positive)
 if(!r.values)$('withD0').value='0'
 refreshDG()
}

function cycleMatch(s,r,t,z){
 return s.farm===t.farm&&!!s.base===!!t.base&&key(r.id)===key(z.id)&&(!r.rfid||!z.rfid||chipKey(r.rfid)===chipKey(z.rfid))
}
function cyclePick(s,r,op,ref){
 const list=[],pool=cycles()
 for(const t of pool){
  if(!t.envio||t.envio===s.envio||!t.end||!t.ops.includes(op)||t.date>s.date||t.farm!==s.farm)continue
  const z=t.records.find(z=>cycleMatch(s,r,t,z))
  if(!z||op==='D0'&&!hasD0(t,z))continue
  const used=op==='D0'&&pool.some(u=>u.envio!==s.envio&&u.ops.includes(s.ops.includes('IATF')?'IATF':'Retirada')&&u.records.some(x=>x[ref]===t.envio&&cycleMatch(s,r,u,x)))
  if(op==='D0'&&used&&t.envio!==r[ref])continue
  const v=z.values
  const desc=op==='D0'?[v['Ordem IATF'],v.Protocolo&&'Protocolo '+v.Protocolo,v.ECC&&'ECC '+v.ECC]:[v.Touro,v.Inseminador]
  list.push([t.envio,[op,t.date.split('-').reverse().join('/'),z.loteIA||z.loteReprodutivo,...desc].filter(Boolean).join(' · ')])
 }
 list.sort((a,b)=>pool.find(t=>t.envio===b[0]).date.localeCompare(pool.find(t=>t.envio===a[0]).date))
 const chosen=r[ref]??(list.length===1?list[0][0]:'')
 return '<section class="panel"><label>Vincular ao '+op+' desta matriz<select id="'+ref+'">'+option('',list.length?'Sem vínculo · conferir':'Sem registro anterior neste aparelho',chosen)+(ref==='iaRef'?option('natural','Sem IATF · monta natural',chosen):'')+list.map(([k,v])=>option(k,v,chosen)).join('')+'</select></label><p id="'+ref+'Txt"></p></section>'
}
function cycleInputs(s,r){
 let html=''
 if(s.ops.includes('IATF')||s.ops.includes('Retirada'))html+=cyclePick(s,r,'D0','d0Ref')
 if(s.ops.some(x=>x.startsWith('DG')))html+=cyclePick(s,r,'IATF','iaRef')
 return html
}
function cycleInfo(s,r){
 for(const ref of ['d0Ref','iaRef']){
 const el=$(ref)
 if(!el||!el.options)continue
 el.onchange=()=>{
 const t=el.value&&el.value!=='natural'?cycles().find(x=>x.envio===el.value&&x.farm===s.farm):null
 const z=t?.records.find(z=>cycleMatch(s,r,t,z))
 const v=z?.values
 const details=!z?'Sem vínculo. Confira a data e o brinco.':[...Object.entries(v).filter(([k,v])=>v&&!['bullUrl','Porteira'].includes(k)).map(([k,v])=>k+' · '+v)]
 if(ref==='iaRef'){
 if($('dgPast').dataset.bound==='1'){
 fieldEl(s,'Resultado').value=''
 $('withD0').value='0'
 fieldEl(s,'Ciclicidade DG').value=''
 fieldEl(s,'Origem da prenhez').value=''
 fieldEl(s,'Resultado').dispatchEvent(new Event('change'))
 }
 $('dgPast').dataset.bound='1'
 updateExam(s,r,t,z)
 }
 $(ref+'Txt').textContent=el.value==='natural'?'Diagnóstico sem inseminação vinculada':z?details.join('  •  '):details
 }
 el.onchange()
 }
}
const d0Keys=['Lote IATF','Protocolo','Fabricante','Uso do dispositivo','Categoria','Raça','Indução','Protocolo de indução','Ordem IATF','Ressincronização']
function lotControls(s){
 const data=s.defaults||{'Lote IATF':s.service?.['Lote IATF']||s.filters[59]||'','Ordem IATF':isDiagnosis(s.ops)?'':'IATF1'}
 return '<details id="lotSettings" '+(s.defaults?'':'open')+'><summary>02 · Lote e protocolo · '+esc(data['Lote IATF']||'Definir')+'</summary><p>Estes dados se repetem. Ajustes na matriz valem só para ela.</p><div class="grid">'+d0Keys.map((k,i)=>{
 const v=data[k]||''
 return '<label>'+k+(lists[k]?'<select id="lot'+i+'">'+option('','Selecione',v)+lists[k].map(x=>option(x,x,v)).join('')+'</select>':'<input id="lot'+i+'" value="'+esc(v)+'">')+'</label>'
 }).join('')+'</div>'+btn('Usar neste lote e recolher','applyLot()','primary')+'</details>'
}
function applyLot(){
 if(!leave())return
 const next=JSON.parse(JSON.stringify(sessions))
 next[0].defaults=Object.fromEntries(d0Keys.map((k,i)=>[k,$('lot'+i).value.trim()]))
 if(put(next))work('Lote atualizado · leia o brinco')
}
function chipD0(n,label,value){
 return btn(label,'setD0('+n+',&quot;'+value+'&quot;)')
}
function setD0(n,value){
 $('v'+n).value=value;dirty=true
}
function confirmLot(useOther){
 const s=sessions[0],r=rows[active],lot=r[59]||reproductiveLot(r)
 const el=$('v'+fieldNames(s).indexOf('Lote IATF'))
 if(useOther){
  if(!leave())return
  const next=JSON.parse(JSON.stringify(sessions))
  next[0].defaults={'Lote IATF':lot,'Ordem IATF':isDiagnosis(s.ops)?'':'IATF1'}
  if(put(next)){work('Confira o protocolo do novo lote antes de continuar.');$('lotSettings').open=true;$('lotSettings').scrollIntoView()}
  return
 }
 el.value=s.defaults?.['Lote IATF']||s.service?.['Lote IATF']||lot
 $('lotWarning').remove()
 dirty=true
}
function lotWarning(s,r,rec){
 const from=r[59]||reproductiveLot(r),to=s.defaults?.['Lote IATF']??s.service?.['Lote IATF']
 if(!s.ops.includes('D0')||rec||!from||!to||key(from)===key(to))return ''
 return '<div id="lotWarning" class="panel"><b>Cadastro · '+esc(from)+'<br>Lote ativo · '+esc(to)+'</b>'+btn('Trocar de lote e revisar protocolo','confirmLot(true)')+btn('Usar lote ativo só nesta ficha','confirmLot(false)')+'</div>'
}
function conditionalD0(s){
 const names=fieldNames(s)
 function bind(trigger,target,show){
 const a=$('v'+names.indexOf(trigger)),b=$('v'+names.indexOf(target))
 if(!a?.addEventListener||!b?.closest)return
 const refresh=()=>{b.closest('label').hidden=!show(a.value)}
 a.addEventListener('change',refresh);refresh()
 }
 bind('Indução','Protocolo de indução',v=>v==='SIM')
 bind('Ordem IATF','Ressincronização',v=>!!v&&v!=='IATF1')
 bind('Resultado','Ciclicidade DG',v=>v.startsWith('0'))
 bind('Resultado','Origem da prenhez',v=>v.startsWith('1'))
}
function serviceFields(){
 const last=sessions.find(s=>s.service)?.service||{}
 return '<details hidden id="d0Service" open><summary>01 · Serviço e fazenda · D0</summary><div class="grid">'+['Estação','Estado','Município','Regional'].map((k,i)=>'<label>'+k+'<input id="svc'+i+'" value="'+esc(i===0?localDay().slice(0,4):i===4?'':last[k])+'"></label>').join('')+'</div></details>'
}
function setup(){
 if(sessions.length&&!sessions[0].end)return work();
 filters={};selection=[];
 show('setup',pageHeading('Novo manejo','' + rows[0][0] + ' · Escolha uma ou mais atividades.') +btn('DG + Ressincronização','dgCombo()','primary')+'<p>'+esc(historyStatus)+'</p><div class="grid">'+op.map(function(x,j){return '<button class="choice" id="c'+j+'" aria-pressed="false" onclick="toggle('+j+')"><span></span>'+(j===2?'Diagnóstico de gestação':x)+'</button>'}).join('')+'</div><details open><summary>Grupo de animais</summary><div class="grid">'+filterFields([42,59,21,1])+'<div id="dgFilter" hidden></div></div></details><p id="expected" class="sp"></p><details open><summary>Data e equipe</summary><div class="grid"><label>Data<input type="date" id="date" value="'+localDay()+'"></label><label>Equipe ou responsável<input id="team" placeholder="Nome"></label></div></details>'+serviceFields()+'<div class="notice" id="warning"></div><div class="stick"><button id="start" class="primary" onclick="start()">Iniciar sessão</button></div>');preview()
}
function toggle(j){var idx=selection.indexOf(j);
 if(idx<0&&(j===2||j===3)&&selection.indexOf(5-j)>=0)toggle(5-j);
 if(idx>=0)selection.splice(idx,1);else selection.push(j);var b=$('c'+j);b.setAttribute('aria-pressed',idx<0?'true':'false');b.firstChild.textContent=idx<0?'✓':'';preview()}
function preview(){
 const dg=isDiagnosis(selection.map(i=>op[i])),slot=$('dgFilter')
 if(!dg)delete filters[65]
 if(slot){
  slot.hidden=!dg
  if(!dg)slot.innerHTML=''
  else if(!$('f65'))slot.innerHTML=filterFields([65])
 }
 if($('d0Service'))$('d0Service').hidden=!selection.includes(0);var n=rows.filter(function(r){return inside(r,filters)}).length;$('expected').textContent=num(n)+' animais no grupo';$('start').disabled=!n||!selection.length;$('start').textContent=selection.length?'Iniciar · '+selection.map(function(j){return j===2?'DG':op[j]}).join(' + '):'Selecione uma atividade'}
function start(){
 if(page!=='setup'||$('start').disabled)return;
 if(!$('date').value||!$('team').value.trim()){$('warning').textContent='Preencha a data e o responsável pela sessão.';return}
 var s={date:$('date').value,team:$('team').value.trim(),farm:rows[0][0],ops:selection.map(function(j){return op[j]}),filters:filters,start:new Date().toISOString(),expected:rows.filter(function(r){return inside(r,filters)}).length,records:[]}
 if(s.ops.includes(identOp)&&s.ops.length>1){$('warning').textContent='Abra Brinco e chip sozinho. Nos outros manejos, use a opção Brinco e chip dentro da ficha.';return}
 if(isDiagnosis(s.ops)&&s.ops.includes('D0')&&s.ops.length>2){$('warning').textContent='Use DG + D0 sem outras atividades nesta sessão.';return}
 if(s.ops.filter(k=>['D0','Retirada','IATF'].includes(k)).length>1||s.ops.includes('IATF')&&s.ops.some(k=>k.startsWith('DG'))){$('warning').textContent='Registre as etapas em sessões separadas para preservar cada data.';return}
 if(s.ops.includes('D0'))s.service=Object.fromEntries(['Estação','Estado','Município','Regional'].map((k,i)=>[k,$('svc'+i)?.value.trim()||'']))
 if(put([s].concat(sessions)))work()
}
function previous(s,j){return s.records.filter(function(z){return key(nowOf(z).id)===key(rows[j][8])})[0]}
function work(msg){
 var s=sessions[0];if(!s||s.end)return home();
 dirty=false;active=null;show('work','<div class="row"><small class="gold">Sessão aberta</small>'+btn('Resumo','summary(0)','back')+'</div>'+'<details><summary>'+esc(operationName(s))+' · '+s.records.length+' registrados</summary>'+fact('Fazenda',s.farm)+fact('Equipe',s.team)+fact('Data',s.date.split('-').reverse().join('/'))+Object.keys(s.filters).map(function(k){return fact(catalog[k],s.filters[k])}).join('')+(s.service?Object.entries(s.service).filter(([k])=>k!=='Lote IATF').map(([k,v])=>fact(k,v)).join(''):'')+'</details>'+(s.ops.includes('D0')?lotControls(s):'')+(isDiagnosis(s.ops)?dgTotals(s):'')+'<div id="feedback" class="notice ok">'+esc(msg||'')+'</div>'+searchBox()+'<div id="result"></div>');search();if(msg){$('q').value='';$('q').focus()}
}
function fieldNames(s){var names=[];s.ops.forEach(function(x){fields[op.indexOf(x)].forEach(function(k){if(names.indexOf(k)<0)names.push(k)})});if(isDiagnosis(s.ops)&&!names.includes('Origem da prenhez'))names.push('Origem da prenhez');return names.concat(['Porteira','Observação'])}
function form(j,card){
 var s=sessions[0],r=rows[j],rec=previous(s,j),alerts=[],outside=!inside(r,s.filters)
 if(rec)alerts.push('Já passou nesta sessão. Confira o registro antes de editar.')
 if(outside)alerts.push('Animal fora do grupo selecionado. Confira a localidade.')
 if(r[1]==='MACHO'&&s.ops.some(function(x){return ['IATF','D0','DG final','DG 30–60','Parto','Ressinc','Aborto'].indexOf(x)>=0}))alerts.push('Macho identificado em manejo reprodutivo de fêmeas.')
 if(r[6])alerts.push('Advertência do cadastro · '+r[6])
 var last=s.records[s.records.length-1]
 const dg=isDiagnosis(s.ops),combo=dg&&s.ops.includes('D0')
 var groups=[[],[],[],[],[],[]],missing=false,labels=[]
 fieldNames(s).forEach(function(k,n){
 var fixed=['Fabricante','Categoria','Indução','Protocolo de indução','Ordem IATF','Ressincronização','Uso do dispositivo','Touro','Inseminador','Partida','Protocolo','Vacina','Vermífugo','Dose da vacina','Dose do vermífugo'].indexOf(k)>=0;
 var v=rec?rec.values[k]||'':fixed&&last?last.values[k]||'':'',id='id="v'+n+'"',numeric=k.indexOf('(kg)')>=0||k==='ECC'
 if((!rec||combo&&!hasD0(s,rec))&&s.ops.includes('D0')&&d0Keys.includes(k))v=s.defaults?.[k]||''
 if(!rec&&k==='Raça')v=r[14]||v
 if(!rec&&k==='Categoria'&&lists.Categoria.includes(r[13]))v=r[13]
 if(!rec&&k==='Lote IATF')v=(s.defaults?.['Lote IATF']??s.service?.['Lote IATF']??s.filters[59])||r[59]||reproductiveLot(r)
 if(!rec&&k==='Último parto')v=r[69]||''
 if(!rec&&k==='Ordem IATF'&&!v&&!combo)v='IATF1'
 if(!rec&&k==='Último parto'){
 const latest=sessions.filter(x=>x.date<=s.date&&x.ops.includes('Parto')&&x.records.some(z=>key(nowOf(z).id)===key(r[8]))).map(x=>x.date).sort().at(-1)
 if(latest&&(!v||latest>String(v).split('/').reverse().join('-')))v=latest.split('-').reverse().join('/')
 }
 if(s.ops.includes('D0')&&['Categoria','Uso do dispositivo','Ordem IATF','Ressincronização'].includes(k))fixed=false
 var group=fixed?0:['Porteira','Observação'].indexOf(k)>=0?2:1
 if(dg&&['Resultado','Ciclicidade DG','Origem da prenhez'].includes(k))group=3
 if(combo&&['ECC','Ciclicidade','Uso do dispositivo'].includes(k))group=4
 if(combo&&['Ordem IATF','Ressincronização'].includes(k))group=5
 if(k==='Touro'&&typeof bullPicker==='function'){
  if(!v)missing=true
  else labels.push(k+' · '+v)
  groups[group].push(bullPicker('v'+n,(rec||last)?.values||{}))
  return
 }
 if(fixed&&!v&&!['Ressincronização','Protocolo de indução'].includes(k))missing=true
 if(k==='Protocolo de indução'&&!v&&s.defaults?.['Indução']==='SIM')missing=true
 if(fixed&&v)labels.push(k+' · '+v)
 groups[group].push('<label '+(k==='Resultado'&&dg?'hidden ':'')+'class="'+(k==='Observação'?'wide':'')+'">'+k+(lists[k]?'<select '+id+'>'+option('','Selecione',v)+lists[k].map(function(x){return option(x,x,v)}).join('')+'</select>':'<input '+id+' value="'+esc(v)+'" '+(numeric?'inputmode="decimal"':'') +'>')+'</label>')
 if(s.ops.includes('D0')&&k==='ECC')groups[group].push('<div class="wide grid">'+['2.50','2.75','3.00','3.25','3.50','3.75','4.00'].map(x=>chipD0(n,x.replace('.',','),x)).join('')+'</div>')
 if(k==='Ciclicidade'&&!combo)groups[group].push('<div class="wide grid">'+chipD0(n,'Com CL','Cíclica')+chipD0(n,'Sem CL','Anestro')+'</div>')
 })
 function block(i,label,opened){return groups[i].length?'<details '+(opened?'open':'')+'><summary>'+esc(label)+'</summary><div class="grid">'+groups[i].join('')+'</div></details>':''}
 $('result').innerHTML=(alerts.length?'<div class="notice">'+alerts.map(esc).join('<br>')+'</div>':'')+card+(combo?'':lotWarning(s,r,rec))+'<form id="capture" oninput="dirty=true" onchange="dirty=true" onsubmit="event.preventDefault();saveRow()">'+cycleInputs(s,{...(rec||{}),id:r[8],rfid:r[4]})+(dg?dgPanel(s,rec)+'<div class="grid">'+groups[3].join('')+'</div>':'')+
 (combo?'<section id="implantBody" hidden><h2>Novo D0 · '+esc(s.date.split('-').reverse().join('/'))+'</h2>'+lotWarning(s,r,rec)+'<div class="grid">'+groups[4].join('')+groups[5].join('')+'</div>':'')+
 block(0,labels.length?labels.join(' • '):'Dados do grupo',missing||!!rec)+block(1,combo?'Conferir dados da matriz':s.ops.includes('D0')?'03 · Matriz e implante':'Lançamento do animal',!combo)+(combo?'</section>':dg?'<div id="implantBody" hidden></div>':'')+block(2,'Porteira e observação',!!(rec&&(rec.values.Porteira||rec.values.Observação)))+'<p>Campos essenciais em branco vão para pendências.</p><div class="stick"><button id="dgSave" class="primary">'+(rec?'Atualizar registro':'Salvar e próximo')+'</button></div></form>'+btn('Ignorar leitura','clearQ()')
 conditionalD0(s)
 cycleInfo(s,{...(rec||{}),id:r[8],rfid:r[4]})
}
function saveRow(){
 if(page!=='work'||active===null||!sessions[0]||sessions[0].end)return;
 var next=JSON.parse(JSON.stringify(sessions)),s=next[0],r=rows[active],z=previous(s,active),values={},issues=[]
 const dg=isDiagnosis(s.ops),combo=dg&&s.ops.includes('D0')
 const implant=combo&&fieldEl(s,'Resultado').value==='0 · Vazia'&&$('withD0')?.value==='1'
 const stage=dg?($('dgStage')?.value||(s.ops.includes('DG final')?'final':'initial')):''
 if(combo&&!fieldEl(s,'Resultado').value){alert('Selecione o resultado do DG.');return}
 fieldNames(s).forEach(function(k,n){if(combo&&!implant&&fields[0].includes(k))return;var v=$('v'+n).value.trim(),num=Number(v.replace(',','.'));values[k]=v
 if(!v&&['Ciclicidade DG','Origem da prenhez','Protocolo de indução','Ressincronização','Último parto','Observação','Porteira','GnRH','Partida','Cio','Tipo de parto','Condição','Peso ao nascer (kg)'].indexOf(k)<0)issues.push(k)
 if(v&&(k==='ECC'||k.indexOf('(kg)')>=0)&&(!isFinite(num)||num<=0||k==='ECC'&&(num<1||num>5)))issues.push('Conferir '+k)
 if(k==='Resultado'&&!v)values[k]='SDG'
 if(k==='Resultado'&&v==='SDG')issues.push('DG pendente')
 })
 if(s.ops.includes('D0')&&(!combo||implant)){
 if($('lotWarning')?.scrollIntoView){$('lotWarning').scrollIntoView();alert('Escolha o lote da matriz antes de salvar.');return}
 if(!values.Ciclicidade||!values.ECC||!(Number(values.ECC.replace(',','.'))>=1&&Number(values.ECC.replace(',','.'))<=5&&Number.isInteger(Number(values.ECC.replace(',','.'))*4))){alert('Confira o ECC de 1 a 5 em passos de 0,25 e a ciclicidade.');return}
 if(values['Indução']!=='SIM')values['Protocolo de indução']=''
 else if(!values['Protocolo de indução'])issues.push('Protocolo de indução')
 if(values['Ordem IATF']==='IATF1')values['Ressincronização']=''
 else if(!values['Ressincronização'])issues.push('Ressincronização')
 if(values.ECC&&Number(values.ECC.replace(',','.'))*4%1)issues.push('ECC em intervalos de 0,25')
 if(values.Categoria&&['Primípara','Secundípara','Multípara'].includes(values.Categoria)&&!values['Último parto'])issues.push('Último parto')
 if(s.service&&['Estado','Município','Estação','Regional'].some(k=>!s.service[k]))issues.push('Dados do serviço D0')
 }
 if(s.ops.some(x=>x.startsWith('DG'))){
 if(implant)values['Ciclicidade DG']=({'Cíclica':'SIM','Anestro':'NÃO'})[values.Ciclicidade]||''
 if(!values.Resultado.startsWith('0'))values['Ciclicidade DG']=''
 else if(!values['Ciclicidade DG'])issues.push('Ciclicidade DG')
 if(stage!=='final')values['Origem da prenhez']=''
 else{
 if(!values.Resultado.startsWith('1'))values['Origem da prenhez']=''
 else if(!values['Origem da prenhez'])issues.push('Origem da prenhez')
 }}
 if(values.Touro&&typeof bullIdentity==='function'){
 const meta=bullIdentity('v'+fieldNames(s).indexOf('Touro'))
 if(!meta.bullReg||!meta.bullCode)issues.push('Conferir registro e código do touro')
 Object.assign(values,meta)
 }
 if(!inside(r,s.filters))issues.push('Fora do grupo')
 if(r[1]==='MACHO'&&s.ops.some(function(x){return ['IATF','D0','DG final','DG 30–60','Parto','Ressinc','Aborto'].indexOf(x)>=0}))issues.push('Conferir sexo')
 if(!z){z={id:r[8],rfid:r[4],local:r[21],loteIA:r[59],loteReprodutivo:reproductiveLot(r),tipo:r[13]};s.records.push(z)}
 z.id=r[8];z.rfid=r[4]
 if(s.ops.includes('Parto')){const m=calfEvent(s,r,values);if(m)issues.push(m)}
 if(s.ops.includes('IATF')||s.ops.includes('Retirada')){
 z.d0Ref=$('d0Ref')?.value||''
 if(!z.d0Ref)issues.push('Vincular D0')
 }
 if(s.ops.some(k=>k.startsWith('DG'))){
 z.dgStage=stage
 if(combo){
 z.newD0=implant
 z.loteIA=r[59]
 values.Conduta=implant?'Novo D0':values.Resultado==='Descarte'?'Descarte':'Só DG'
 }
 z.iaRef=$('iaRef')?.value||''
 delete z.iaSnapshot
 if(z.iaRef.startsWith('ficha:')){
 const ia=cycles().find(t=>t.farm===s.farm&&t.envio===z.iaRef)
 const item=ia?.records.find(x=>cycleMatch(s,z,ia,x))
 if(item)z.iaSnapshot={date:ia.date,lot:item.loteIA,values:item.values}
 }
 if($('dgPast')?.dataset?.positive==='1'&&/^0/.test(values.Resultado))issues.push('Conferir possível perda gestacional')
 if(!z.iaRef)issues.push('Vincular IATF')
 }
 if(values['Lote IATF'])z.loteIA=values['Lote IATF']
 z.matrizRaca=r[14]||z.matrizRaca;z.values=values;z.issues=issues;z.time=new Date().toISOString()
 if(put(next)){if(s.ops.includes('Parto'))rebuild();work('✓ '+r[8]+' salvo'+(issues.length?' · Conferir '+issues.join(', '):''))}
}
function pending(s){return s.records.filter(function(r){return r.issues.length})}
function historyPage(){
 if(!leave())return;
 show('history',pageHeading('Sessões e pendências','Somente neste aparelho · ' + rows[0][0] + '')+'<div class="panel">'+(sessions.map(function(s,i){return btn('<div><b>'+esc(operationName(s))+'</b><span class="dim">'+(s.end?'Encerrada':'Em andamento')+' · '+esc(s.team)+' · '+esc(s.date.split('-').reverse().join('/'))+'</span><span class="gold">'+s.records.length+' registros · '+pending(s).length+' com pendências</span></div>'+icon('go'),'summary('+i+')','item')}).join('')||'<p>Nenhuma sessão iniciada.</p>')+'</div>'+(legacy.length?'<details><summary>Testes anteriores · '+legacy.length+'</summary>'+legacy.map(function(x){return fact(x.id+' · '+x.mode,Object.keys(x.fields).map(function(k){return x.fields[k]}).join(' · '))}).join('')+'</details>':''))
}
function summary(i){
 if(!leave())return;
 var s=sessions[i],p=pending(s),done=s.records.filter(function(z){return z.issues.indexOf('Fora do grupo')<0}).length
 show('summary',pageHeading('Resumo da sessão',operationName(s))+(isDiagnosis(s.ops)?dgTotals(s):'')+'<div class="panel">'+fact('Equipe',s.team)+fact('Data',s.date.split('-').reverse().join('/'))+fact('Grupo',Object.keys(s.filters).map(function(k){return s.filters[k]}).filter(Boolean).join(' · ')||'Toda a fazenda')+fact('Previstos',num(s.expected))+fact('Registrados',s.records.length)+fact('Faltam no grupo',s.expected-done)+fact('Com pendências',p.length)+'</div>'+
 (s.end&&s.holdBull&&s.records.some(needsBull)?'<p class="gold">Sessão salva neste aparelho. Complete os touros pendentes.</p>':'')+(!s.end?btn('Continuar manejo','work()','primary'):'<span class="pill">Sessão encerrada</span>')+
 '<div class="grid sp">'+btn('Baixar malote JSON','backup('+i+')','smallbtn')+(!s.end?btn('Encerrar sessão','finish()','danger smallbtn'):btn('Ver sessões','historyPage()','smallbtn'))+'</div>'+
 (isDiagnosis(s.ops)&&typeof exportConcept==='function'?btn('Excel · IATFs vinculadas ao DG','exportConcept('+i+',false,true)'):'')+
 ((s.ops.includes('IATF')||s.records.some(z=>hasD0(s,z)))&&typeof exportConcept==='function'?btn(isDiagnosis(s.ops)?'Excel · novos D0':'Exportar Concept Plus · Excel','exportConcept('+i+')','primary'):'')+
 (typeof bullTasks==='function'?bullTasks(i):'')+identSummary(s)+'<h2>Pendências</h2>'+(p.map(function(z){return s.end?fact(nowOf(z).id,z.issues.join(', ')):btn(esc(nowOf(z).id+' · '+z.issues.join(', ')),'work();openRow('+lookup[key(nowOf(z).id)]+')','item')}).join('')||'<p>Nenhuma pendência.</p>')+'<details><summary>Registros · '+s.records.length+'</summary>'+s.records.map(function(z){return fact(nowOf(z).id,Object.keys(z.values).filter(function(k){return z.values[k]}).map(function(k){return k+' '+z.values[k]}).join(' · '))}).join('')+'</details>')
}
function identSummary(s){return s.ident?.length?'<h2>Brincos e chips · '+s.ident.length+'</h2><div class="panel">'+s.ident.map(e=>fact(e.motivo,identText(e))).join('')+'</div>':''}
function finish(){if(!sessions[0].end&&confirm('Encerrar esta sessão? Os lançamentos ficarão disponíveis no histórico deste aparelho.')){var next=JSON.parse(JSON.stringify(sessions));if(typeof needsBull==='function'&&next[0].records.some(needsBull)){
 if(!confirm('Existem touros pendentes. Encerrar e guardar a sessão neste aparelho até completar os touros?'))return
 next[0].holdBull=true
 }
 next[0].end=new Date().toISOString();if(put(next))summary(0)}}
function backup(i){var s=sessions[i],a=document.createElement('a');a.download='Reprogen_Curral_'+s.date+'_'+s.start.replace(/\D/g,'')+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(s,null,2)],{type:'application/json'}));a.click();setTimeout(function(){URL.revokeObjectURL(a.href)},30000)}
window.onbeforeunload=function(e){if(dirty){e.preventDefault();e.returnValue=''}}
IDENTIDADE
if(typeof location!=='undefined'&&location.hash==='#consulta')readOnly()
else home()
