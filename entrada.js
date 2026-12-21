function locationIsLocal(){return typeof location!=='undefined'&&!/^https?:$/.test(location.protocol)}
'use strict';
function $(id){return document.getElementById(id)}
function esc(v){return String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')}
function key(v){return String(v||'').trim().toUpperCase()}
function num(n){return n.toLocaleString('pt-BR')}
function icon(k){var paths={home:'M3 11l9-8 9 8v10h-6v-7H9v7H3z',go:'M9 5l7 7-7 7',find:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',clip:'M8 5H4v17h16V5h-4M8 3h8v4H8zM8 14l3 3 5-6',lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3',list:'M4 6h16M4 12h16M4 18h16',back:'M15 5l-7 7 7 7',farm:'M3 21V9.5L12 4l9 5.5V21M3 21h18M9 21v-6h6v6',up:'M12 16V4M7 9l5-5 5 5M4 20h16'};
return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'}
function btn(label,fn,cls){return '<button type="button" class="'+(cls||'')+'" onclick="'+fn+'">'+label+'</button>'}
var db=JSON.parse($('db').textContent),cols=db[0],rows=db[1],lookup=Object.create(null),storeKey='rp-modelo-sessoes-1',sessions=[],page='',current=null,selection=[],matches=[],limit=25,filters={},draft={},dirty=false,active=null;
var op=['D0','IATF','DG 30–60','DG final','Pesagem','ECC','Desmama','Parto','Ressinc','Aborto','Vacina','Vermífugo'];
var fields=[
 ['Protocolo','Uso do dispositivo','Ciclicidade'],
 ['Touro','Inseminador','Partida','Cio','GnRH'],
 ['Resultado'],['Resultado'],['Peso (kg)'],['ECC'],['Peso (kg)','Destino'],['Brinco da cria','Sexo da cria','Peso ao nascer (kg)','Condição','Tipo de parto'],['Dia da ressinc','Uso do dispositivo'],['Fase estimada'],['Vacina','Dose da vacina'],['Vermífugo','Dose do vermífugo']];
var lists={'Resultado':['1 · Prenhe','0 · Vazia','0D · Vazia para descarte','SDG'],'Cio':['CIO','NÃO CIO','NA'],'GnRH':['SIM','NÃO'],'Ciclicidade':['Cíclica','Anestro','Não avaliada'],'Dia da ressinc':['R14','R22','R23','R30'],'Sexo da cria':['Fêmea','Macho'],'Condição':['Viva','Natimorta'],'Tipo de parto':['Normal','Assistido','Cesárea']};
var catalog={42:'Lote reprodutivo',21:'Localidade atual',59:'Lote da estação de monta IA',1:'Sexo',65:'Último DG'},counts={},legacy=[];
try{sessions=JSON.parse(localStorage.getItem(storeKey)||'[]');legacy=JSON.parse(localStorage.getItem('rp-cp-20261218-local')||'[]')}catch(e){}
rows.forEach(function(r,j){lookup[key(r[8])]=j;if(r[4])lookup[key(r[4])]=j;Object.keys(catalog).forEach(function(k){var name=value(r,k),c=counts[k]||(counts[k]=Object.create(null));c[name]=(c[name]||0)+1})});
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
 btn('<span class="symbol">'+icon('clip')+'</span><div><b>'+(ongoing?'Continuar manejo':'Iniciar manejo')+'</b><p>'+(ongoing?esc(s.ops.join(' + '))+' · '+s.records.length+' registrados':'Escolha o grupo e as atividades do dia.')+'</p></div>'+icon('go'),ongoing?'work()':'setup()','card primary')+
 btn('<span class="symbol">'+icon('find')+'</span><div><b>Só consultar</b><p>Busque por brinco ou RFID e veja a ficha sem alterar dados.</p></div>'+icon('go'),'readOnly()','card read')+'</div>'+
 '<div class="panel">'+btn('<span>'+icon('list')+' &nbsp; Sessões e pendências</span>'+icon('go'),'historyPage()','item')+
 (ongoing?btn('Conferir ou encerrar sessão','summary(0)','item gold'):'')+
 (locationIsLocal()?'':btn('<span>Cadastro de lotes e animais<p>Ambiente de demonstração</p></span>'+icon('go'),"location.href='demo.html'","item"))+'</div><div class="foot">Os lançamentos ficam neste aparelho.<br>A base do MultBovinos permanece intacta.</div>')
}
function filterFields(ids){return ids.map(function(k){return '<label>'+catalog[k]+'<select id="f'+k+'" onchange="applyFilters()"><option value="">Todos</option>'+Object.keys(counts[k]).sort(function(a,b){return a.localeCompare(b,'pt-BR',{numeric:true})}).map(function(x){return option(x,x+' ('+num(counts[k][x])+')',filters[k])}).join('')+'</select></label>'}).join('')}
function inside(r,f){return Object.keys(f).every(function(k){return !f[k]||value(r,k)===f[k]})}
function applyFilters(){Object.keys(catalog).forEach(function(k){if($('f'+k))filters[k]=$('f'+k).value});if(page==='setup')preview();else search()}
function searchBox(){return '<div class="search">'+icon('find')+'<input id="q" placeholder="Brinco ou RFID" aria-label="Brinco ou RFID" autocomplete="off" autocapitalize="characters" oninput="search()" onkeydown="if(event.key===&quot;Enter&quot;){event.preventDefault();this.blur()}"><button aria-label="Limpar" onclick="clearQ()">×</button></div>'}
function clearQ(){if(!leave())return;$('q').value='';search();window.scrollTo(0,0);$('q').focus()}
function readOnly(){if(!leave())return;filters={};show('read','<div class="line mint">'+icon('lock')+'<b>Somente leitura</b></div><h2>Consultar rebanho</h2><p>' + esc(rows[0][0]) + ' · 72 campos por animal</p>'+searchBox()+'<details><summary>Filtrar rebanho</summary><div class="grid">'+filterFields([42,59,21,1,65])+'</div>'+btn('Limpar filtros','readOnly()','sp')+'</details><div id="result"></div>');search()}
function search(){
 if(page==='work'&&$('q').value)$('feedback').textContent='';var q=key($('q').value),j=lookup[q],s=page==='work'?sessions[0]:null;
 if(dirty){$('q').value=rows[active][8];return}
 active=null;limit=25;matches=[];
 if(j!==undefined&&(s||inside(rows[j],filters))){openRow(j,true);return}
 rows.forEach(function(r,i){if(!inside(r,s?s.filters:filters))return;if(!q||key(r[8]).indexOf(q)===0||key(r[4]).indexOf(q)===0)matches.push(i)});
 renderList()
}
function renderList(){var s=page==='work'?sessions[0]:null;
 $('result').innerHTML='<div class="panel"><b>'+num(matches.length)+' animais</b><p>'+(s?'Grupo selecionado · Busca exata em toda a fazenda':'Resultado com os filtros atuais')+'</p>'+matches.slice(0,limit).map(function(j){var r=rows[j];return btn('<div><b>'+esc(r[8])+(s&&previous(s,j)?' · ✓':'')+'</b><span class="dim">'+esc([r[1],r[14],lotLabel(r)].join(' · '))+'</span></div>'+icon('go'),'openRow('+j+')','item')}).join('')+(limit<matches.length?btn('Mostrar mais','limit+=25;renderList()','sp'):'')+'</div>'}
function openRow(j,typed){
 var r=rows[j];active=j;if(!typed){$('q').value=r[8];window.scrollTo(0,0)}
 var title='<div class="panel"><small class="gold">'+esc(lotLabel(r))+'</small><h2>'+esc(r[8])+'</h2><p>'+esc([r[1],r[14],r[13]].filter(Boolean).join(' · '))+'</p>';
 var card=title+(page==='work'?'<p>'+esc([r[59],r[65],r[51]?r[51]+' kg':''].filter(Boolean).join(' · '))+'</p>':'')+'<details><summary>Identificação e histórico</summary>'+[4,10,28,42,59,61,65,67,69,51].filter(function(k){return r[k]!=null}).map(function(k){return fact(cols[k],r[k])}).join('')+'</details></div>';
 if(page==='read'){
 $('result').innerHTML=card+[['Cadastro e genealogia',0,48],['Pesagens e medições',48,55],['Sanidade',55,59],['Reprodução',59,72]].map(function(g){return '<details><summary>'+g[0]+'</summary>'+cols.slice(g[1],g[2]).map(function(c,k){return fact(c,r[k+g[1]])}).join('')+'</details>'}).join('')+btn('Consultar outro animal','clearQ()')
 }else if(page==='work'){form(j,card)}
}
function localDay(){
 var d=new Date();return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)
}
function setup(){
 if(sessions.length&&!sessions[0].end)return work();
 filters={};selection=[];
 show('setup',pageHeading('Novo manejo','' + rows[0][0] + ' · Escolha uma ou mais atividades.')+'<div class="grid">'+op.map(function(x,j){return '<button class="choice" id="c'+j+'" aria-pressed="false" onclick="toggle('+j+')"><span></span>'+x+'</button>'}).join('')+'</div><details open><summary>Grupo de animais</summary><div class="grid">'+filterFields([42,59,21,1,65])+'</div></details><p id="expected" class="sp"></p><details open><summary>Data e equipe</summary><div class="grid"><label>Data<input type="date" id="date" value="'+localDay()+'"></label><label>Equipe ou responsável<input id="team" placeholder="Nome"></label></div></details><div class="notice" id="warning"></div><div class="stick"><button id="start" class="primary" onclick="start()">Iniciar sessão</button></div>');preview()
}
function toggle(j){var idx=selection.indexOf(j);
 if(idx<0&&(j===2||j===3)&&selection.indexOf(5-j)>=0)toggle(5-j);
 if(idx>=0)selection.splice(idx,1);else selection.push(j);var b=$('c'+j);b.setAttribute('aria-pressed',idx<0?'true':'false');b.firstChild.textContent=idx<0?'✓':'';preview()}
function preview(){var n=rows.filter(function(r){return inside(r,filters)}).length;$('expected').textContent=num(n)+' animais no grupo';$('start').disabled=!n||!selection.length;$('start').textContent=selection.length?'Iniciar · '+selection.map(function(j){return op[j]}).join(' + '):'Selecione uma atividade'}
function start(){
 if(page!=='setup'||$('start').disabled)return;
 if(!$('date').value||!$('team').value.trim()){$('warning').textContent='Preencha a data e o responsável pela sessão.';return}
 var s={date:$('date').value,team:$('team').value.trim(),farm:rows[0][0],ops:selection.map(function(j){return op[j]}),filters:filters,start:new Date().toISOString(),expected:rows.filter(function(r){return inside(r,filters)}).length,records:[]}
 if(put([s].concat(sessions)))work()
}
function previous(s,j){return s.records.filter(function(z){return z.id===rows[j][8]})[0]}
function work(msg){
 var s=sessions[0];if(!s||s.end)return home();
 dirty=false;active=null;show('work','<div class="row"><small class="gold">Sessão aberta</small>'+btn('Resumo','summary(0)','back')+'</div>'+'<details><summary>'+esc(s.ops.join(' + '))+' · '+s.records.length+' registrados</summary>'+fact('Fazenda',s.farm)+fact('Equipe',s.team)+fact('Data',s.date.split('-').reverse().join('/'))+Object.keys(s.filters).map(function(k){return fact(catalog[k],s.filters[k])}).join('')+'</details>'+'<div id="feedback" class="notice ok">'+esc(msg||'')+'</div>'+searchBox()+'<div id="result"></div>');search();if(msg)$('q').focus()
}
function fieldNames(s){var names=[];s.ops.forEach(function(x){fields[op.indexOf(x)].forEach(function(k){if(names.indexOf(k)<0)names.push(k)})});return names.concat(['Porteira','Observação'])}
function form(j,card){
 var s=sessions[0],r=rows[j],rec=previous(s,j),alerts=[],outside=!inside(r,s.filters)
 if(rec)alerts.push('Já passou nesta sessão. Confira o registro antes de editar.')
 if(outside)alerts.push('Animal fora do grupo selecionado. Confira a localidade.')
 if(r[1]==='MACHO'&&s.ops.some(function(x){return ['IATF','D0','DG final','DG 30–60','Parto','Ressinc','Aborto'].indexOf(x)>=0}))alerts.push('Macho identificado em manejo reprodutivo de fêmeas.')
 if(r[6])alerts.push('Advertência do cadastro · '+r[6])
 var last=s.records[s.records.length-1]
 var groups=[[],[],[]],missing=false,labels=[]
 fieldNames(s).forEach(function(k,n){
 var fixed=['Touro','Inseminador','Partida','Protocolo','Vacina','Vermífugo','Dose da vacina','Dose do vermífugo'].indexOf(k)>=0;
 var v=rec?rec.values[k]||'':fixed&&last?last.values[k]||'':'',id='id="v'+n+'"',numeric=k.indexOf('(kg)')>=0||k==='ECC'
 var group=fixed?0:['Porteira','Observação'].indexOf(k)>=0?2:1
 if(k==='Touro'&&typeof bullPicker==='function'){
  if(!v)missing=true
  else labels.push(k+' · '+v)
  groups[group].push(bullPicker('v'+n,(rec||last)?.values||{}))
  return
 }
 if(fixed&&!v)missing=true
 if(fixed&&v)labels.push(k+' · '+v)
 groups[group].push('<label class="'+(k==='Observação'?'wide':'')+'">'+k+(lists[k]?'<select '+id+'>'+option('','Selecione',v)+lists[k].map(function(x){return option(x,x,v)}).join('')+'</select>':'<input '+id+' value="'+esc(v)+'" '+(numeric?'inputmode="decimal"':'')+'>')+'</label>')

 })
 function block(i,label,opened){return groups[i].length?'<details '+(opened?'open':'')+'><summary>'+esc(label)+'</summary><div class="grid">'+groups[i].join('')+'</div></details>':''}
 $('result').innerHTML=(alerts.length?'<div class="notice">'+alerts.map(esc).join('<br>')+'</div>':'')+card+'<form id="capture" oninput="dirty=true" onchange="dirty=true" onsubmit="event.preventDefault();saveRow()">'+block(0,labels.length?labels.join(' • '):'Dados do grupo',missing||!!rec)+block(1,'Lançamento do animal',true)+block(2,'Porteira e observação',!!(rec&&(rec.values.Porteira||rec.values.Observação)))+'<p>Campos essenciais em branco vão para pendências.</p><div class="stick"><button class="primary">'+(rec?'Atualizar registro':'Salvar e próximo')+'</button></div></form>'+btn('Ignorar leitura','clearQ()')
}
function saveRow(){
 if(page!=='work'||active===null||!sessions[0]||sessions[0].end)return;
 var next=JSON.parse(JSON.stringify(sessions)),s=next[0],r=rows[active],z=previous(s,active),values={},issues=[]
 fieldNames(s).forEach(function(k,n){var v=$('v'+n).value.trim(),num=Number(v.replace(',','.'));values[k]=v
 if(!v&&['Observação','Porteira','GnRH','Partida','Cio','Tipo de parto','Condição','Peso ao nascer (kg)'].indexOf(k)<0)issues.push(k)
 if(v&&(k==='ECC'||k.indexOf('(kg)')>=0)&&(!isFinite(num)||num<=0||k==='ECC'&&(num<1||num>5)))issues.push('Conferir '+k)
 if(k==='Resultado'&&!v)values[k]='SDG'
 if(k==='Resultado'&&v==='SDG')issues.push('DG pendente')
 })
 if(values.Touro&&typeof bullIdentity==='function'){
 const meta=bullIdentity('v'+fieldNames(s).indexOf('Touro'))
 if(!meta.bullReg||!meta.bullCode)issues.push('Conferir registro e código do touro')
 Object.assign(values,meta)
 }
 if(!inside(r,s.filters))issues.push('Fora do grupo')
 if(r[1]==='MACHO'&&s.ops.some(function(x){return ['IATF','D0','DG final','DG 30–60','Parto','Ressinc','Aborto'].indexOf(x)>=0}))issues.push('Conferir sexo')
 if(!z){z={id:r[8],rfid:r[4],local:r[21],loteIA:r[59],loteReprodutivo:reproductiveLot(r),tipo:r[13]};s.records.push(z)}
 z.matrizRaca=r[14]||z.matrizRaca;z.values=values;z.issues=issues;z.time=new Date().toISOString()
 if(put(next))work('✓ '+r[8]+' salvo'+(issues.length?' · Conferir '+issues.join(', '):''))
}
function pending(s){return s.records.filter(function(r){return r.issues.length})}
function historyPage(){
 if(!leave())return;
 show('history',pageHeading('Sessões e pendências','Somente neste aparelho · ' + rows[0][0] + '')+'<div class="panel">'+(sessions.map(function(s,i){return btn('<div><b>'+esc(s.ops.join(' + '))+'</b><span class="dim">'+(s.end?'Encerrada':'Em andamento')+' · '+esc(s.team)+' · '+esc(s.date.split('-').reverse().join('/'))+'</span><span class="gold">'+s.records.length+' registros · '+pending(s).length+' com pendências</span></div>'+icon('go'),'summary('+i+')','item')}).join('')||'<p>Nenhuma sessão iniciada.</p>')+'</div>'+(legacy.length?'<details><summary>Testes anteriores · '+legacy.length+'</summary>'+legacy.map(function(x){return fact(x.id+' · '+x.mode,Object.keys(x.fields).map(function(k){return x.fields[k]}).join(' · '))}).join('')+'</details>':''))
}
function summary(i){
 if(!leave())return;
 var s=sessions[i],p=pending(s),done=s.records.filter(function(z){return z.issues.indexOf('Fora do grupo')<0}).length
 show('summary',pageHeading('Resumo da sessão',s.ops.join(' + '))+'<div class="panel">'+fact('Equipe',s.team)+fact('Data',s.date.split('-').reverse().join('/'))+fact('Grupo',Object.keys(s.filters).map(function(k){return s.filters[k]}).filter(Boolean).join(' · ')||'Toda a fazenda')+fact('Previstos',num(s.expected))+fact('Registrados',s.records.length)+fact('Faltam no grupo',s.expected-done)+fact('Com pendências',p.length)+'</div>'+
 (s.end&&s.holdBull&&s.records.some(needsBull)?'<p class="gold">Sessão salva neste aparelho. Complete os touros pendentes.</p>':'')+(!s.end?btn('Continuar manejo','work()','primary'):'<span class="pill">Sessão encerrada</span>')+
 '<div class="grid sp">'+btn('Baixar malote JSON','backup('+i+')','smallbtn')+(!s.end?btn('Encerrar sessão','finish()','danger smallbtn'):btn('Ver sessões','historyPage()','smallbtn'))+'</div>'+
 (s.ops.includes('IATF')&&typeof exportConcept==='function'?btn('Exportar Concept Plus · Excel','exportConcept('+i+')','primary'):'')+
 (typeof bullTasks==='function'?bullTasks(i):'')+'<h2>Pendências</h2>'+(p.map(function(z){return s.end?fact(z.id,z.issues.join(', ')):btn(esc(z.id+' · '+z.issues.join(', ')),'work();openRow('+lookup[key(z.id)]+')','item')}).join('')||'<p>Nenhuma pendência.</p>')+'<details><summary>Registros · '+s.records.length+'</summary>'+s.records.map(function(z){return fact(z.id,Object.keys(z.values).filter(function(k){return z.values[k]}).map(function(k){return k+' '+z.values[k]}).join(' · '))}).join('')+'</details>')
}
function finish(){if(!sessions[0].end&&confirm('Encerrar esta sessão? Os lançamentos ficarão disponíveis no histórico deste aparelho.')){var next=JSON.parse(JSON.stringify(sessions));if(typeof needsBull==='function'&&next[0].records.some(needsBull)){
 if(!confirm('Existem touros pendentes. Encerrar e guardar a sessão neste aparelho até completar os touros?'))return
 next[0].holdBull=true
 }
 next[0].end=new Date().toISOString();if(put(next))summary(0)}}
function backup(i){var s=sessions[i],a=document.createElement('a');a.download='Reprogen_Curral_'+s.date+'_'+s.start.replace(/\D/g,'')+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(s,null,2)],{type:'application/json'}));a.click();setTimeout(function(){URL.revokeObjectURL(a.href)},30000)}
window.onbeforeunload=function(e){if(dirty){e.preventDefault();e.returnValue=''}}
if(typeof location!=='undefined'&&location.hash==='#consulta')readOnly()
else home()
