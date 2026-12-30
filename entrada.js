function locationIsLocal(){return typeof location!=='undefined'&&!/^https?:$/.test(location.protocol)}
'use strict';
function $(id){return document.getElementById(id)}
function esc(v){return String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')}
function key(v){return String(v||'').trim().toUpperCase()}
function num(n){return n.toLocaleString('pt-BR')}
function icon(k){var paths={chat:'M4 5h16v11H10l-5 4v-4H4zM8 9h8M8 12h5',home:'M3 11l9-8 9 8v10h-6v-7H9v7H3z',go:'M9 5l7 7-7 7',find:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',clip:'M8 5H4v17h16V5h-4M8 3h8v4H8zM8 14l3 3 5-6',lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3',list:'M4 6h16M4 12h16M4 18h16',back:'M15 5l-7 7 7 7',farm:'M3 21V9.5L12 4l9 5.5V21M3 21h18M9 21v-6h6v6',edit:'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',scan:'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 9v6M12 9v6M16 9v6',up:'M12 16V4M7 9l5-5 5 5M4 20h16'};
return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'}
function btn(label,fn,cls){return '<button type="button" class="'+(cls||'')+'" onclick="'+fn+'">'+label+'</button>'}
const fixKinds=['Vincular IATF','Conferir histórico da IATF','Ciclicidade','Ciclicidade DG','Origem da prenhez','Conferir idade gestacional','Dados do serviço D0','Conferir possível perda gestacional','Retificação reprodutiva a revisar']
var db=JSON.parse($('db').textContent),cols=db[0],rows=db[1],lookup=Object.create(null),storeKey='rp-modelo-sessoes-1',sessions=[],page='',current=null,selection=[],matches=[],limit=25,filters={},draft={},dirty=false,active=null;
var op=['D0','IATF','DG 30–60','DG final','Pesagem','ECC','Desmama','Parto','Ressinc','Aborto','Vacina','Vermífugo','Retirada','Morte','Venda'];
var fields=[
 ['Protocolo','Uso do dispositivo','Ciclicidade','Fabricante','Categoria','Indução','Protocolo de indução','Último parto','Ordem IATF','Ressincronização','ECC','Raça','Lote IATF'],
 ['Touro','Inseminador','Partida','Cio','GnRH'],
 ['Resultado','Ciclicidade DG'],['Resultado','Ciclicidade DG','Origem da prenhez'],['Peso (kg)'],['ECC'],['Peso (kg)','Destino'],['Brinco da cria','Sexo da cria','Peso ao nascer (kg)','Condição','Tipo de parto'],['Dia da ressinc','Uso do dispositivo'],['Fase estimada'],['Vacina','Dose da vacina'],['Vermífugo','Dose do vermífugo'],['Dispositivo retirado'],['Causa da morte'],['Destino da venda','Comprador','Peso (kg)']];
var lists={'Uso do dispositivo':['Monodose','Novo','Usado1x','Usado2x','Usado3x'],'Categoria':['Nulípara Precoce','Nulípara','Primípara','Secundípara','Multípara','Solteira'],'Indução':['SIM','NÃO'],'Ordem IATF':['IATF1','IATF2','IATF3','IATF4','IATF5'],'Ciclicidade DG':['SIM','NÃO'],'Origem da prenhez':['IATF1','IATF2','IATF3','IATF4','IATF5','Repasse'],'Dispositivo retirado':['SIM','NÃO'],'Resultado':['1 · Prenhe','0 · Vazia','0D · Vazia para descarte','SDG','Descarte'],'Cio':['CIO','NÃO CIO','NA'],'GnRH':['SIM','NÃO'],'Ciclicidade':['Cíclica','Anestro','Não avaliada'],'Sexo da cria':['Fêmea','Macho'],'Condição':['Viva','Natimorta'],'Tipo de parto':['Normal','Assistido','Cesárea'],'Causa da morte':['Doença','Acidente','Parto','Cobra','Raio','Intoxicação','Outra','Não sei'],'Destino da venda':['Abate','Engorda','Reprodução','Leilão']};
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
function show(name,html){page=name;$('head').innerHTML=name==='home'?'<span class="pill">Simulação</span>':btn(icon('home')+' Início','home()');$('app').className=name==='read'?'ro':'';document.body?.classList?.toggle('brete',name==='work');$('app').innerHTML=html;window.scrollTo(0,0)}
function pageHeading(title,desc){return '<div class="top"><h1>'+esc(title)+'</h1><p>'+esc(desc)+'</p></div>'}
function fact(a,b){return '<div class="row fact"><span>'+esc(a)+'</span><b>'+esc(b==null||b===''?'—':b)+'</b></div>'}
function option(v,t,selected){return '<option value="'+esc(v)+'"'+(v===selected?' selected':'')+'>'+esc(t)+'</option>'}
function scene(){return '<svg viewBox="0 0 360 168" aria-hidden="true"><defs><linearGradient id="sun" x2="0" y2="1"><stop stop-color="#ffcc68"/><stop offset="1" stop-color="#f29c20"/></linearGradient></defs><circle cx="260" cy="91" r="54" fill="url(#sun)"/><path fill="#49534c" d="M0 168Q96 94 165 109T360 66V168Z"/><path fill="#333e39" d="M80 168Q210 80 360 107V168Z"/><path fill="#1a2424" d="M0 168Q200 151 360 98V168Z"/><g stroke="#10171a" fill="none" stroke-width="2"><path d="M134 143L360 94M134 152L360 112"/><path stroke-width="6" d="M177 128v34m44-45v39m51-50v42m62-61v49"/></g><path fill="#202921" d="M151 123l2-30-18-20 18 12 3-23 4 23 24-14-21 23 1 26z"/><path fill="#303b32" d="M109 73Q108 53 128 53Q139 26 166 43Q178 34 191 57Q223 82 177 80Q130 92 109 73"/></svg>'}
function home(){
 if(!leave())return;
 var s=sessions[0],ongoing=s&&!s.end;
 show('home','<div class="hero">'+scene()+'<div class="cap gold">Dados fictícios</div><h1>' + esc(rows[0][0]) + '</h1><div class="nums">'+[['Animais',rows.filter(alive).length],['Fêmeas',counts[1]['FÊMEA']||0],['Machos',counts[1].MACHO||0]].map(function(x){return '<div><b>'+num(x[1])+'</b><span>'+x[0]+'</span></div>'}).join('')+'</div></div><div id="consultaAviso">'+(window.consultationNotice?.()||'')+'</div><h2>O que você vai fazer?</h2><div class="cards">'+
 btn('<span class="symbol">'+icon('clip')+'</span><div><b>'+(ongoing?'Continuar manejo':'Iniciar manejo')+'</b><p>'+(ongoing?esc(operationName(s)+' de '+shortDay(s.date))+' · '+s.records.length+' registrados':'Escolha o grupo e as atividades do dia.')+'</p></div>'+icon('go'),ongoing?'work()':'setup()','card primary')+
 btn('<span class="symbol">'+icon('find')+'</span><div><b>Consultar animal</b><p>Veja a ficha completa e edite o cadastro.</p></div>'+icon('go'),'readOnly()','card read')+'</div>'+
 (!quickAllowed()?'':'<button class="item gold" id="quickOpen" onclick="quickMenu()">Lançamentos rápidos'+icon('go')+'</button>')+
 '<div class="panel">'+btn('<span>'+icon('list')+' &nbsp; Sessões e pendências</span>'+icon('go'),'historyPage()','item')+
 (ongoing?btn('Conferir ou encerrar sessão','summary(0)','item gold'):'')+
 (locationIsLocal()?'':btn('<span>Cadastro de lotes e animais<p>Ambiente de demonstração</p></span>'+icon('go'),"location.href='demo.html'","item"))+'</div>'+signalSettings()+'<div class="foot">Os lançamentos ficam neste aparelho.<br>A base do MultBovinos permanece intacta.</div>')
 if(typeof sendPending==='function')sendPending()
}
// Atalhos do Curral. A ficha de nascimento só cria a sessão ao salvar.
function quickAllowed(){
 // Um manejo válido permanece no índice zero. Não intercalar sessões incompletas.
 return sessions.every((s,i)=>s.end||(i===0&&s.start&&s.farm===rows[0][0]&&Array.isArray(s.records)))
}
function quickMenu(){
 if(!quickAllowed())return home()
 if(!leave())return
 const ids=[2,4,6,10,11,9,14,13,5]
 show('quick',pageHeading('Lançamentos rápidos',rows[0][0])+
 '<input type="search" placeholder="Buscar atividade" aria-label="Buscar atividade" oninput="quickFilter(this.value)">'+
 '<div id="quickList" class="sp"><button class="primary" id="quickBirth" data-alias="parto cria bezerro" onclick="quickBirth()">Nascimento</button>'+cadastroShortcut('quick')+'<div class="grid sp">'+
 ids.map(i=>btn(esc(i===2?'Diagnóstico de gestação':op[i]),'quickEvent('+i+')')).join('')+
 '</div></div><p>Escolha uma atividade para registrar um animal por vez.</p>')
}
function quickFilter(q){
 const plain=t=>key(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 for(const b of $('quickList').querySelectorAll('button'))b.style.display=plain(b.textContent+' '+(b.dataset.alias||'')).includes(plain(q))?'':'none'
}
function quickBirth(){
 if(!quickAllowed())return home()
 const stored=quickStored()
 if(!quickLocalOk(stored))return alert('Reabra a fazenda para atualizar os registros.')
 quickDraft={...quickScope(),stored,kind:'Parto'}
 show('quickBirth',pageHeading('Nascimento',rows[0][0])+
 '<label>Matriz · brinco ou chip<input id="qbMother" autocomplete="off" autocapitalize="characters" oninput="quickMatches()" onkeydown="if(event.key===&quot;Enter&quot;)quickSelect()"></label>'+
 '<div id="qbMatches"></div><div id="qbForm"></div>')
 $('qbMother').focus()
}
function quickMatches(){
 const q=key($('qbMother').value)
 $('qbMatches').innerHTML=q?rows.map((r,j)=>[r,j]).filter(([r])=>alive(r)&&!isMale(r)&&!untagged(r[8])&&(key(r[8]).includes(q)||key(r[4]).endsWith(q))).slice(0,6).map(([r,j])=>btn(animalIdentity(r[8],r[4])+'<span class="dim">'+esc(r[21]||r[59]||'Sem lote')+'</span>','quickSelect('+j+')','item')).join('')||'<p>Confira o brinco ou o chip.</p>':''
}
function quickSelect(j=find($('qbMother').value)){
 const r=rows[j]
 if(!r||!alive(r)||isMale(r)||untagged(r[8]))return quickMatches()
 $('qbMother').value=r[8];$('qbMother').disabled=true
 $('qbMatches').innerHTML=btn('Trocar matriz','if(leave())quickBirth()','item gold')
 $('qbForm').innerHTML='<div class="panel">'+animalIdentity(r[8],r[4])+fact('Lote',r[59]||r[21]||'Não informado')+fact('Raça da matriz',r[14]||'Não informada')+
 '<label>Data do parto<input type="date" id="qbDate" max="'+localDay()+'" value="'+localDay()+'" onchange="quickOrigin()"></label><div id="qbOrigin"></div></div>'+
 quickCalf(1)+'<button type="button" id="qbTwin" class="item gold" aria-expanded="false" onclick="quickTwin()">'+twinLabel(false)+'</button><div id="qbSecond" hidden>'+quickCalf(2)+'</div>'+
 '<div class="panel"><label>Observação<input id="qbNote" maxlength="500"></label></div>'+
 '<div class="stick"><div role="alert" id="qbWarn" class="gold"></div><button class="primary" id="qbSave" onclick="quickSave()">Salvar nascimento</button></div>'
 $('qbForm').dataset.index=j
 $('qbForm').oninput=()=>{dirty=true}
 quickOrigin()
 $('qbTag').focus()
}
// Uma ficha por cria. A segunda só aparece no parto de gêmeos.
function quickCalf(n){
 const s=n>1?n:''
 return '<div class="panel" id="qbCalf'+n+'"><div class="cap gold">'+(n>1?'2ª cria':'Cria')+'</div><label>Brinco<input id="qbTag'+s+'" maxlength="20" autocomplete="off" autocapitalize="characters" placeholder="Se já tiver"></label>'+
 '<label>Sexo</label><div class="grid">'+lists['Sexo da cria'].map((x,i)=>'<button class="choice" aria-pressed="false" onclick="quickSex('+i+','+n+')">'+x+'</button>').join('')+'</div>'+
 '<label>Peso ao nascer (kg) · opcional<input id="qbKg'+s+'" inputmode="decimal" placeholder="Não pesado"></label>'+
 '<label>Raça ou cruzamento da cria<input id="qbBreed'+s+'" maxlength="80" placeholder="Se conhecido"></label>'+
 '<label>Condição<select id="qbState'+s+'">'+lists['Condição'].map(x=>option(x,x,'Viva')).join('')+'</select></label></div>'
}
function quickTwin(){
 const on=$('qbSecond').hidden
 $('qbSecond').hidden=!on;$('qbTwin').textContent=twinLabel(on);$('qbTwin').setAttribute('aria-expanded',String(on));dirty=true
 if(on)$('qbTag2').focus()
}
function quickSex(i,n=1){
 dirty=true
 $('qbCalf'+n).querySelectorAll('.choice').forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)))
}
function quickOrigin(){
 if(!quickScopeOk())return warn('A fazenda ou os registros mudaram. Reabra a ficha.')
 const r=rows[+$('qbForm').dataset.index],date=$('qbDate').value
 if(!date)return
 const m=resumoMatriz(r,cycles(),date,/parcial/i.test(historyStatus),rows.filter(c=>c[28]&&key(c[28])===key(r[8])).map(c=>c[10]))
 const ia=m.vinculo&&m.ia?.touro?m.ia:null
 const natural=m.estimada&&!/parcial/i.test(historyStatus)&&m.origem==='Monta natural'&&m.estado.startsWith('Prenha')
 $('qbOrigin').innerHTML=natural?fact('Monta natural',m.reprodutor||'Reprodutor não informado')+fact('Concepção estimada',frDia(m.concepcao)):fact('Touro da IA',ia?ia.touro+' · '+frDia(ia.d):'Sem vínculo confirmado')
 return natural?{natural:true,reprodutor:m.reprodutor,concepcao:m.concepcao}:ia
}
function quickSave(){
 if(page!=='quickBirth'||!quickAllowed()||$('qbSave').disabled)return
 const warn=t=>{$('qbWarn').textContent=t}
 if(!quickScopeOk())return warn('A fazenda ou os registros mudaram. Reabra a ficha.')
 const r=rows[+$('qbForm').dataset.index],date=$('qbDate').value,twins=!$('qbSecond').hidden
 const calves=(twins?['','2']:['']).map((k,i)=>({k:criaKeys[i],nome:i?' da 2ª cria':twins?' da 1ª cria':'',id:key($('qbTag'+k).value),kg:$('qbKg'+k).value.trim().replace(',','.'),breed:$('qbBreed'+k).value.trim(),state:$('qbState'+k).value,sex:$('qbCalf'+(i+1)).querySelector('[aria-pressed=true]')?.textContent||''}))
 if(!r||key(r[8])!==key($('qbMother').value)||!alive(r)||isMale(r))return warn('Confira a matriz.')
 if(frStamp(date)==null||date>localDay())return warn('Confira a data do parto.')
 for(const c of calves){
  if(c.id&&tagProblem(c.id,-1))return warn(tagProblem(c.id,-1))
  if(c.kg&&(!/^\d+(\.\d{1,2})?$/.test(c.kg)||+c.kg<=0))return warn('Confira o peso'+c.nome+' em kg.')
 }
 if(twins&&calves[0].id&&calves[0].id===calves[1].id)return warn('As duas crias estão com o mesmo brinco.')
 const now=new Date().toISOString(),s={envio:crypto.randomUUID(),base:typeof activeBase==='undefined'?'':activeBase,start:now,end:now,date,team:lastTeam()||'Não informado',farm:r[0],ops:['Parto'],filters:{},expected:1,records:[]}
 const block=earlyBirth(r,s)
 if(block)return warn(block.head+' · '+block.sub)
 const twin=cycles().some(t=>t.farm===s.farm&&t.ops.includes('Parto')&&Math.abs(frStamp(t.date)-frStamp(date))<=3*864e5&&t.records.some(z=>key(z.id)===key(r[8])))
 if(twin&&!confirm('Já existe parto próximo desta data. '+(twins?'Registrar mais 2 crias no mesmo parto?':'Confirmar outra cria do mesmo parto?')))return
 const ia=quickOrigin(),values=twins?{[twinKey]:'2'}:{},issues=[]
 for(const c of calves)Object.assign(values,{[c.k.id]:c.id,[c.k.sexo]:c.sex,[c.k.kg]:c.kg,[c.k.estado]:c.state,[c.k.raca]:c.breed})
 Object.assign(values,{'Touro da IA':ia?.touro||'','Observação':$('qbNote').value.trim()})
 if(ia?.natural){values['Origem da gestação']='Monta natural';values['Reprodutor natural']=ia.reprodutor||'';values['Concepção estimada']=frDia(ia.concepcao)}
 for(const c of calves){
  if(!c.sex)issues.push(c.k.sexo)
  if(c.kg&&(+c.kg<10||+c.kg>80))issues.push('Conferir peso ao nascer'+c.nome)
 }
 const problem=calfEvents(s,r,values)
 if(problem.length)return warn(problem.join(' · '))
 s.records.push({id:r[8],rfid:r[4],local:r[21],loteIA:r[59],loteReprodutivo:reproductiveLot(r),tipo:r[13],sexo:r[1],matrizRaca:r[14],iaRef:ia?.ref||'',values,issues,time:now})
 $('qbSave').disabled=true
 const saved=quickStoreClosed(s)
 if(saved<0){$('qbSave').disabled=false;return warn('Não foi salvo. Confira o acesso e o espaço no aparelho.')}
 dirty=false;rebuild()
 show('quickDone',pageHeading('Nascimento salvo','Matriz · '+r[8]+' · '+birthWords(birthCount(s)))+animalIdentity(r[8],r[4])+
 '<div class="panel"><p>Registrado no aparelho.</p>'+criasDoParto(values).map((c,i)=>fact(twins?(i+1)+'ª cria':'Cria',criaTexto(c))).join('')+issues.map(x=>fact('Pendência',x)).join('')+'</div>'+
 btn('Próximo nascimento','quickBirth()','primary')+btn('Conferir sessão','summary('+saved+')','item')+btn('Sessões e pendências','historyPage()','item'))
 if(typeof sendPending==='function')sendPending()
}

function filterFields(ids){return ids.map(function(k){return '<label>'+catalog[k]+'<select id="f'+k+'" onchange="applyFilters()"><option value="">Todos</option>'+Object.keys(counts[k]).sort(function(a,b){return a.localeCompare(b,'pt-BR',{numeric:true})}).map(function(x){return option(x,x+' ('+num(counts[k][x])+')',filters[k])}).join('')+'</select></label>'}).join('')}
function inside(r,f){return Object.keys(f).every(function(k){return !f[k]||value(r,k)===f[k]})}
function applyFilters(){Object.keys(catalog).forEach(function(k){if($('f'+k))filters[k]=$('f'+k).value});if(page==='setup')preview();else search()}
function searchBox(){return '<div class="search">'+icon('find')+'<input id="q" placeholder="Brinco ou RFID" aria-label="Brinco ou RFID" autocomplete="off" autocapitalize="characters" oninput="search()" onkeydown="if(event.key===&quot;Enter&quot;){event.preventDefault();readEnter(this)}"><button aria-label="Limpar" onclick="clearQ()">×</button></div>'}
function clearQ(){if(!leave())return;$('q').value='';search();window.scrollTo(0,0);$('q').focus()}
function readOnly(){if(!leave())return;filters={};show('read','<h2>Consultar animal</h2><p>' + esc(rows[0][0]) + ' · 72 campos por animal</p>'+searchBox()+'<details><summary>Filtrar rebanho</summary><div class="grid">'+filterFields([42,59,21,1])+'<label>Situação reprodutiva<select id="readRepro" onchange="search()">'+option('','Todas')+reproOptions().map(x=>option(x,x)).join('')+'</select></label><label>Finalidade<select id="readPurpose" onchange="search()">'+option('','Todas')+['Reprodução','Recria','Engorda'].map(x=>option(x,x)).join('')+'</select></label><label>Destino da matriz<select id="readDestino" onchange="search()">'+option('','Todos')+destinos.map(x=>option(x,x)).join('')+'</select></label><label>Chip<select id="readChipFilter" onchange="search()">'+option('','Todos')+option('sim','Com chip')+option('nao','Sem chip')+'</select></label>'+'</div>'+btn('Limpar filtros','readOnly()','sp')+'</details><div id="result"></div>');search()}
function search(){
 if(page==='work')return readNumber($('q').value)
 var q=key($('q').value),j=find(q)
 active=null;limit=25;matches=[];
 const rf=$('readRepro')?.value,pf=$('readPurpose')?.value,cf=$('readChipFilter')?.value,df=$('readDestino')?.value,rumo=df?new Set(destinoLista(rows,cycles(),localDay()).filter(x=>x.destino===df).map(x=>x.r)):null,idx=rf?reproIndex(rows,cycles(),localDay()):null,eligible=r=>inside(r,filters)&&(!rumo||rumo.has(r))&&(!rf||reproFilter(idx.get(r),rf))&&(!pf||animalPurpose(r)===pf)&&(!cf||(cf==='sim')===!!r[4]);
 if(j!==undefined&&eligible(rows[j])){openRow(j,true);return}
 rows.forEach(function(r,i){if(!eligible(r))return;var at=seekId(r).indexOf(q);if(!q||at===0||at>0&&q.length>1||key(r[4]).indexOf(q)===0||q.length>3&&chipKey(r[4]).indexOf(q)>=0)matches.push(i)});
 // Quem começa ou termina com o que foi digitado vem primeiro.
 if(q){var edge=[],mid=[];matches.forEach(function(i){var id=seekId(rows[i]);(id.indexOf(q)===0||id.slice(-q.length)===q?edge:mid).push(i)});matches=edge.concat(mid)}
 renderList()
}
function renderList(){var typed=$('q').value.trim();
 if(!matches.length&&typed){$('result').innerHTML=find(typed)!==undefined?'<p>Animal encontrado fora dos filtros. Limpe os filtros para consultar.</p>':unknownBox(typed);return}
 $('result').innerHTML='<div class="panel"><b>'+num(matches.length)+' animais</b><p>'+'Resultado com os filtros atuais'+'</p>'+matches.slice(0,limit).map(function(j){var r=rows[j];return btn('<div>'+animalIdentity(r[8],r[4])+'<span class="dim">'+esc([r[1],r[14],lotLabel(r)].filter(Boolean).join(' · '))+'</span>'+(goneOf(r)?'<span class="gold noChip">'+esc(goneText(goneOf(r)))+'</span>':'')+'</div>'+icon('go'),'openRow('+j+')','item')}).join('')+(limit<matches.length?btn('Mostrar mais','limit+=25;renderList()','sp'):'')+'</div>'}
// Morte e venda tiram o animal do rebanho. Vão sempre sozinhas na sessão.
function isExit(ops){return ops.some(k=>k==='Morte'||k==='Venda')}
function isDiagnosis(ops){return ops.some(k=>k==='DG 30–60'||k==='DG final')}
function animalCard(j){
 var r=rows[j]
 return '<div class="panel"><div class="fTop"><div><small class="gold">'+esc(page==='read'?r[0]:lotLabel(r))+'</small><h2 class="idVisual">'+esc(nameAt(r))+'</h2>'+chipLine(r[4])+'<p>'+esc([r[1],r[14],page==='read'?ageText(r[10]):r[13]].filter(Boolean).join(' · '))+'</p></div>'+editButton(j)+'</div>'+(untagged(r[8])?fact('Identificação automática',r[8]):'')+flash()+goneBox(j)+(page==='read'?resumoConsulta(r):'')+glance(j)+pastBox(j)+'</div>'
}
function openRow(j,typed){
 if(page==='work')return enter(j)
 var r=rows[j];active=j;if(!typed){$('q').value=r[8];window.scrollTo(0,0)}
 var card='<div id="cardBox">'+animalCard(j)+'</div>';
 if(page==='read'){
 $('result').innerHTML=card+[['Cadastro e genealogia',0,48],['Pesagens e medições',48,55],['Sanidade',55,59],['Dados reprodutivos importados',59,72]].map(function(g){return '<details><summary>'+g[0]+'</summary>'+cols.slice(g[1],g[2]).map(function(c,k){return fact(c,r[k+g[1]])}).join('')+'</details>'}).join('')+btn('Consultar outro animal','clearQ()')
 }
}
function localDay(){
 var d=new Date();return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)
}
// Uma passagem pode encerrar uma avaliação e abrir outro ciclo.
var farmHistory=[],historyStatus=''
function cycles(){
 const local=new Set(sessions.map(t=>t.envio))
 return applyCorrections(sessions.map(t=>followAnimals(t,plan)).concat(farmPast.filter(t=>!local.has(t.envio))))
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
 if(dgFree(s))return '<div class="dgTotals">'+['Examinadas','Prenhas','Vazias','SDG'].map((k,i)=>'<span><b>'+(i===0?dgExamined(s):i===3?rows.filter(z=>z.values.Resultado==='SDG').length:a[i])+'</b>'+k+'</span>').join('')+'</div>'+destinoFacts(s)
 return '<div class="dgTotals">'+['Avaliadas','Prenhas','Vazias','Novos D0'].map((k,i)=>'<span><b>'+a[i]+'</b>'+k+'</span>').join('')+'</div>'+destinoFacts(s)
}
function fieldEl(s,k){return $('v'+fieldNames(s).indexOf(k))}
function dgPanel(s,z){
 return '<div class="brAsk" data-k="Resultado"><div class="brPicks c2" id="dgButtons">'+
 ['Prenha','Vazia',dgFree(s)?'SDG · Reavaliar':'Reavaliar','Descarte sem DG'].map((k,j)=>btn(k,'chooseDG('+j+')','dgPick')).join('')+
 '</div><p id="dgAlert"></p>'+'<div id="dgAction" hidden><div class="brPicks c2">'+btn('Ressinc · Novo protocolo','implantMode(true)')+btn('Só DG','implantMode(false)')+'</div></div></div>'+destinoPick(z?.values)+
 '<input type="hidden" id="withD0" value="'+(z&&hasD0(s,z)?'1':'0')+'">'
}
function chooseDG(i){
 const s=sessions[0],e=fieldEl(s,'Resultado')
 e.value=['1 · Prenhe','0 · Vazia','SDG','Descarte'][i]
 e.dispatchEvent(new Event('change',{bubbles:true}))
 dgStep(i===1?2:1)
}
// Vazia abre a segunda tela, só com a conduta. O número da vaca continua à vista, e Voltar não perde nada.
function dgStep(n){
 const c=$('capture');if(!c?.classList)return
 c.classList.toggle('passo2',n===2);paintOk();window.scrollTo(0,0)
}
// Dias corridos reais, sem aproximar para uma categoria Concept Plus.
function ressincDays(value){
 const m=String(value??'').trim().match(/^R?([0-9]+)$/i)
 return m&&Number.isSafeInteger(+m[1])&&+m[1]>0?+m[1]:null
}
function ressincInterval(s,iaDate){
 const d=iaDate?Math.round((Date.parse(s.date+'T00:00:00Z')-Date.parse(iaDate+'T00:00:00Z'))/86400000):0
 return Number.isSafeInteger(d)&&d>0?d:null
}
function ressincClassification(n,immediateDG=false){
 return [14,22,23].includes(n)||n===30&&immediateDG?'R'+n:''
}
function implantMode(on){
 $('withD0').value=on?'1':'0';dirty=true;refreshDG()
}
var examLine={ia:'',dg:'',due:''}
function refreshDG(){
 const s=sessions[0],v=fieldEl(s,'Resultado').value,empty=v==='0 · Vazia',prior=$('dgPast').dataset.positive==='1'
 const show=s.ops.includes('D0')&&empty,implant=show&&$('withD0').value==='1'
 if($('implantReview'))$('implantReview').hidden=!implant||!ask?.d0Blocked
 if($('implantInterval'))$('implantInterval').textContent=ask?.ressincDays?'Intervalo real: '+ask.ressincDays+' dias (R'+ask.ressincDays+')':'Intervalo real: informe os dias se a IA anterior não estiver disponível.'
 $('dgAction').hidden=!show
 $('dgAction').querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(implant===(j===0))))
 $('dgButtons').querySelectorAll('button').forEach((b,j)=>{
 if(!j){b.textContent=prior?'Permanece prenha':'Prenha';b.classList?.toggle('two',prior)}
 b.setAttribute('aria-pressed',String(v===['1 · Prenhe','0 · Vazia','SDG','Descarte'][j]))
 })
 $('dgAlert').textContent=prior&&empty?'DG anterior positivo. Confira a possível perda e a conduta.':v==='Descarte'?'Descarte sem atribuir diagnóstico.':v==='SDG'?'Reavaliação pendente.':''
 const born=examLine.due&&(v?v.startsWith('1'):prior)?'Parto em '+examLine.due:''
 $('dgPast').innerHTML=[examLine.ia,[examLine.dg,born].filter(Boolean).join(' · ')].filter(Boolean).map(x=>'<span>'+esc(x)+'</span>').join('')
 const final=$('dgStage').value==='final'
 const orig=fieldEl(s,'Origem da prenhez')
 if(orig){const order=linkedOrder(s,{id:rowAt(ask?.j??-1)?.[8],rfid:rowAt(ask?.j??-1)?.[4]},$('iaRef')?.value);if(final&&v.startsWith('1')&&order)orig.value=order;wrapOf(orig).hidden=true}
 gestRefresh(s.date,v.startsWith('1'),$('iaRef')?.value)
 wrapOf(fieldEl(s,'Ciclicidade DG')).hidden=implant||!v.startsWith('0')
 $('implantBody').hidden=!implant
 if($('destBox')){$('destBox').hidden=implant||!v.startsWith('0');$('capture').classList?.toggle('vazia',!$('destBox').hidden)}
 syncPicks();paintStrip();paintOk()
}
function updateExam(s,r,t,z){
 const ref=$('iaRef').value,all=cycles()
 const previous=ref?all.filter(u=>u.envio!==s.envio&&u.end&&u.date<=s.date&&isDiagnosis(u.ops)).flatMap(u=>u.records.filter(x=>x.iaRef===ref&&cycleMatch(s,r,u,x)&&/^[01]/.test(x.values.Resultado)).map(x=>({date:u.date,result:x.values.Resultado}))).sort((a,b)=>b.date.localeCompare(a.date))[0]:null
 const old=previous?.result??z?.importDG??''
 const positive=/^(1\b|prenhe|positivo)/i.test(old)
 $('dgPast').dataset.positive=positive?'1':'0'
 const day=d=>d.split('-').reverse().join('/')
 const days=t?Math.round((Date.parse(s.date)-Date.parse(t.date))/86400000):0
 if(ask){ask.ressincDays=t&&z?ressincInterval(s,t.date):null;ask.ressincDate=ask.ressincDays?t.date:''}
 const interval=fieldEl(s,'Ressincronização');if(interval&&!r.values)interval.value=ask?.ressincDays?'R'+ask.ressincDays:''
 const said=positive?'prenhe':/^(0\b|vazia|negativo)/i.test(old)?'vazia':old
 // Gestação bovina de 290 dias, a mesma da Central. Búfala tem gestação mais longa: sem previsão aqui.
 const due=t&&!/B[UÚ]FAL|BUBAL|MURRAH|JAFARABADI|MEDITERR|CARABAO/.test(key(r[14]||r.matrizRaca||rowAt(ask?.j??-1)?.[14]||''))?day(new Date(Date.parse(t.date)+290*864e5).toISOString().slice(0,10)):''
 examLine={ia:t?days+' dias da IATF de '+day(t.date).slice(0,5)+(z?.values?.Touro?' · '+z.values.Touro:''):'',dg:old?'DG '+(previous?'de '+day(previous.date).slice(0,5):'do cadastro')+': '+said:'',due}
 $('dgStage').value=r.dgStage||(s.ops.includes('DG final')||previous||/^(1\b|0\b|prenhe|vazia|positivo|negativo)/i.test(old)?'final':'initial')
 const order=fieldEl(s,'Ordem IATF')
 if(order&&(!r.values||!hasD0(s,r)))order.value=suggestOrder(s,r,ownRecord(s),all.filter(u=>u.envio!==s.envio),ref)
 if(order)order.dispatchEvent(new Event('change'))
 const result=fieldEl(s,'Resultado')
 result.onchange=()=>implantMode(result.value==='0 · Vazia'&&!positive&&!ask?.d0Blocked&&!ask?.implantBlock)
 if(!r.values)$('withD0').value='0'
 refreshDG()
}

function cycleMatch(s,r,t,z){
 return s.farm===t.farm&&!!s.base===!!t.base&&key(r.id)===key(z.id)&&(!r.rfid||!z.rfid||chipKey(r.rfid)===chipKey(z.rfid))
}
// Resolve a IA apenas por evidência do ciclo: nunca pela escolha de uma lista.
function autoIa(s,r,pool=cycles()){
 const same=(t,z)=>cycleMatch(s,r,t,z),valid=t=>t.envio&&t.envio!==s.envio&&t.end&&t.date<=s.date&&t.farm===s.farm
 const all=pool.filter(valid),matches=all.flatMap(t=>(t.records||[]).filter(z=>same(t,z)).map(z=>({t,z})))
 const cutoff=matches.filter(e=>e.t.ops.some(k=>['Parto','Aborto'].includes(k))||validReproReview(e.z.values)).map(e=>e.t.date).sort().at(-1)||''
 if(all.some(t=>t.date>=cutoff&&t.duplicadas?.some(id=>key(id)===key(r.id))))return {ref:'',why:'Fichas duplicadas: conferir histórico'}
 const resets=matches.filter(e=>e.t.date===cutoff&&(validReproReview(e.z.values)||e.t.ops.some(k=>['Parto','Aborto'].includes(k))))
 const cand=matches.filter(({t,z})=>t.ops.includes('IATF')&&(t.date>cutoff||t.date===cutoff&&resets.every(e=>validReproReview(e.z.values)&&(e.z===z||Date.parse(z.time)>Date.parse(e.z.time))))&&Date.parse(s.date)-Date.parse(t.date)<=290*864e5)
 const exams=matches.filter(({t,z})=>isDiagnosis(t.ops)&&t.date>cutoff&&/^[01]/.test(z.values?.Resultado||'')).sort((a,b)=>b.t.date.localeCompare(a.t.date))
 const last=exams[0]
 if(last&&exams.some(e=>e!==last&&e.t.date===last.t.date&&e.z.iaRef!==last.z.iaRef))return {ref:'',why:'Diagnósticos divergentes'}
 if(r.iaRef&&['natural','unknown'].includes(r.iaRef))return {ref:r.iaRef,why:'Origem registrada'}
 if(r.iaRef&&cand.filter(e=>e.t.envio===r.iaRef).length===1)return {ref:r.iaRef,why:'Vínculo já registrado'}
 if(r.iaRef)return {ref:'',why:'Vínculo anterior não localizado'}
 if(last&&/^1/.test(last.z.values.Resultado)){
  if(cand.some(e=>e.t.date>last.t.date))return {ref:'',why:'Há nova IA após DG positivo: conferir ciclo'}
  if(['natural','unknown'].includes(last.z.iaRef))return {ref:last.z.iaRef,why:'Gestação anterior confirmada'}
  if(cand.filter(e=>e.t.envio===last.z.iaRef).length===1)return {ref:last.z.iaRef,why:'DG anterior positivo'}
 }
 const importedPositive=cand.filter(({t,z})=>/^(1\b|PRENH|POSITIV)/i.test(z.importDG||'')&&!exams.some(e=>e.z.iaRef===t.envio&&/^0/.test(e.z.values.Resultado)))
 if(importedPositive.length&&cand.some(e=>e.t.date>importedPositive[0].t.date))return {ref:'',why:'IA posterior a prenhez histórica: conferir ciclo'}
 const eligible=cand.filter(({t,z})=>!/^0|^VAZIA|^NEGATIV/i.test(z.importDG||'')&&!exams.some(e=>e.z.iaRef===t.envio&&/^0/.test(e.z.values.Resultado)))
 const lot=key(s.filters?.[59]||s.service?.['Lote IATF']||'')
 const current=lot?eligible.filter(({z})=>key(z.loteIA)===lot):[]
 const choices=current.length===1?current:eligible
 if(choices.length===1)return {ref:choices[0].t.envio,why:'IATF identificada automaticamente'}
 return {ref:'',why:choices.length?'Mais de um ciclo possível: conferir histórico':'Sem IATF correspondente no histórico'}
}
function linkedOrder(s,r,ref,pool=cycles()){
 if(!ref||['natural','unknown'].includes(ref))return ''
 const ia=pool.find(t=>t.farm===s.farm&&t.envio===ref&&t.ops?.includes('IATF')),z=ia?.records?.find(z=>cycleMatch(s,r,ia,z))
 const d0=z?.d0Ref?pool.find(t=>t.farm===s.farm&&t.envio===z.d0Ref&&t.ops?.includes('D0')):null
 const v=z?.values?.['Ordem IATF']||d0?.records?.find(x=>cycleMatch(s,r,d0,x))?.values?.['Ordem IATF']
 return /^IATF[1-5]$/.test(v||'')?v:''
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
 if(ref==='iaRef'){
  const a=autoIa(s,r,pool),match=list.find(([k])=>k===a.ref),auto=match?.[0]||''
  return '<section class="panel"><p class="gold">'+esc(a.why)+'</p><label>Origem da gestação<select id="iaRef">'+option(auto,match?'IA correspondente · '+match[1]:'IA sem vínculo confirmado',a.ref)+option('natural','Monta natural / idade diferente',a.ref)+option('unknown','Origem desconhecida',a.ref)+'</select></label><p id="iaRefTxt"></p></section>'
 }
 const chosen=r[ref]??(list.length===1?list[0][0]:'')
 return '<section class="panel" data-many="'+(list.length>1&&!chosen?1:0)+'"><label>Vincular ao '+op+' desta matriz<select id="'+ref+'">'+option('',list.length?'Sem vínculo · conferir':'Sem registro anterior neste aparelho',chosen)+(ref==='iaRef'?option('natural','Monta natural / repasse',chosen)+option('unknown','Origem desconhecida',chosen):'')+list.map(([k,v])=>option(k,v,chosen)).join('')+'</select></label><p id="'+ref+'Txt"></p></section>'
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
function conditionalD0(s){
 const names=fieldNames(s)
 function bind(trigger,target,show){
 const a=$('v'+names.indexOf(trigger)),b=$('v'+names.indexOf(target))
 if(!a?.addEventListener||!b?.closest)return
 const refresh=()=>{wrapOf(b).hidden=!show(a.value)}
 a.addEventListener('change',refresh);refresh()
 }
 bind('Indução','Protocolo de indução',v=>v==='SIM')
 bind('Ordem IATF','Ressincronização',v=>!!v&&v!=='IATF1')
 bind('Resultado','Ciclicidade DG',v=>v.startsWith('0'))
 bind('Resultado','Origem da prenhez',v=>v.startsWith('1'))
}
function serviceFields(){
 const farm=rows[0]?.[0],last=sessions.find(s=>s.service&&s.farm===farm)?.service||{}
 return '<details hidden id="d0Service" open><summary>01 · Serviço e fazenda · D0</summary><div class="grid">'+['Estação','Estado','Município','Regional'].map((k,i)=>'<label>'+k+'<input id="svc'+i+'" value="'+esc(i===0?(last[k]||localDay().slice(0,4)):last[k]||'')+'"></label>').join('')+'</div></details>'
}
function setup(){
 if(sessions.length&&!sessions[0].end)return work();
 filters={};selection=[];
 show('setup',pageHeading('Novo manejo','' + rows[0][0] + ' · Escolha uma ou mais atividades.') +cadastroShortcut('batch')+btn('DG + Ressincronização','dgCombo()','primary')+'<p>'+esc(historyStatus)+'</p><div class="grid">'+op.map(function(x,j){if(x==='Ressinc')return '';return '<button class="choice" id="c'+j+'" aria-pressed="false" onclick="toggle('+ (x==='Ressinc'?0:j) +')"><span></span>'+(j===2?'Diagnóstico de gestação':x==='D0'?'Implante / Ressinc · Novo protocolo':x)+'</button>'}).join('')+'</div><details open id="groupBox"><summary>Grupo de animais</summary><div class="grid">'+filterFields([42,59,21,1])+'<div id="dgFilter" hidden></div></div></details><p id="expected" class="sp"></p><details open><summary>Data e equipe</summary><div class="grid"><label>Data<input type="date" id="date" value="'+localDay()+'"></label><label>Equipe ou responsável<input id="team" placeholder="Nome" value="'+esc(lastTeam())+'"></label></div></details>'+serviceFields()+'<div class="notice" id="warning"></div><div class="stick"><button id="start" class="primary" onclick="start()">Iniciar sessão</button></div>');preview()
}
function toggle(j){var idx=selection.indexOf(j);
 if(idx<0&&(j===2||j===3)&&selection.indexOf(5-j)>=0)toggle(5-j);
 if(idx<0)selection.slice().forEach(function(k){if(isExit([op[j]])||isExit([op[k]]))toggle(k)});
 if(idx>=0)selection.splice(idx,1);else selection.push(j);var b=$('c'+j);b.setAttribute('aria-pressed',idx<0?'true':'false');b.firstChild.textContent=idx<0?'✓':'';preview()}
function preview(){
 const direct=dgDirect(selection.map(i=>op[i])),dg=!direct&&isDiagnosis(selection.map(i=>op[i])),slot=$('dgFilter')
 if(!dg)delete filters[65]
 if(slot){
  slot.hidden=!dg
  if(!dg)slot.innerHTML=''
  else if(!$('f65'))slot.innerHTML=filterFields([65])
 }
 if($('d0Service'))$('d0Service').hidden=!selection.includes(0);var exit=isExit(selection.map(i=>op[i])),n=rows.filter(function(r){return (direct||exit||inside(r,filters))&&alive(r)}).length;if($('groupBox'))$('groupBox').hidden=exit||direct;$('expected').textContent=direct?'Identifique cada animal pelo brinco ou chip.':exit?'O animal sai do rebanho e continua na consulta, com o histórico.':num(n)+' animais no grupo';$('start').disabled=!n||!selection.length;$('start').textContent=selection.length?'Iniciar · '+selection.map(function(j){return j===2?'DG':op[j]}).join(' + '):'Selecione uma atividade'}
// O responsável repete o do último manejo deste aparelho.
function lastTeam(){var s=sessions.find(function(x){return !isRegistry(x)&&x.team&&x.team!=='Não informado'});return s?s.team:''}
function start(){
 if(page!=='setup'||$('start').disabled)return;
 var s={date:$('date').value||localDay(),team:$('team').value.trim()||'Não informado',farm:rows[0][0],ops:selection.map(function(j){return op[j]}),filters:isExit(selection.map(i=>op[i]))?{}:filters,start:new Date().toISOString(),expected:rows.filter(function(r){return inside(r,filters)&&alive(r)}).length,records:[]}
 if(dgDirect(s.ops)){s.filters={};s.expected=0}
 if(isDiagnosis(s.ops)&&s.ops.includes('D0')&&s.ops.length>2){$('warning').textContent='Use DG + D0 sem outras atividades nesta sessão.';return}
 if(s.ops.filter(k=>['D0','Retirada','IATF'].includes(k)).length>1||s.ops.includes('IATF')&&s.ops.some(k=>k.startsWith('DG'))){$('warning').textContent='Registre as etapas em sessões separadas para preservar cada data.';return}
 if(s.ops.includes('D0'))s.service=Object.fromEntries(['Estação','Estado','Município','Regional'].map((k,i)=>[k,$('svc'+i)?.value.trim()||'']))
 if(put([s].concat(sessions)))work()
}
function previous(s,j){return s.records.filter(function(z){return key(nowOf(z).id)===key(rows[j][8])})[0]}
function fieldNames(s){var names=[];s.ops.forEach(function(x){fields[op.indexOf(x)].forEach(function(k){if(names.indexOf(k)<0)names.push(k)})});if(canSell(s))names.push('Venda','Destino da venda','Comprador','Preço');else if(s.ops.includes('Venda'))names.push('Preço');if(isDiagnosis(s.ops)&&!names.includes('Origem da prenhez'))names.push('Origem da prenhez');return names.concat(['Porteira','Observação'])}
function pending(s){return s.records.filter(function(r){return r.issues.length})}
function historyPage(){
 if(!leave())return;
 show('history',pageHeading('Sessões e pendências','Somente neste aparelho · ' + rows[0][0] + '')+'<div id="refusedHistory">'+(window.refusedHistory?.()||'')+'</div><div class="panel">'+(sessions.map(function(s,i){return isRegistry(s)?'':btn('<div><b>'+esc(operationName(s))+'</b><span class="dim">'+(s.end?'Encerrada':'Em andamento')+' · '+esc(s.team)+' · '+esc(s.date.split('-').reverse().join('/'))+'</span><span class="gold">'+s.records.length+' registros · '+pending(cycles().find(t=>t.envio===s.envio)||s).length+' com pendências</span></div>'+icon('go'),'summary('+i+')','item')}).join('')||'<p>Nenhuma sessão iniciada.</p>')+'</div>'+registryLog()+(legacy.length?'<details><summary>Testes anteriores · '+legacy.length+'</summary>'+legacy.map(function(x){return fact(x.id+' · '+x.mode,Object.keys(x.fields).map(function(k){return x.fields[k]}).join(' · '))}).join('')+'</details>':''))
}
function shortDay(d){return d.split('-').reverse().slice(0,2).join('/')}
// Sessão ainda aberta só existe neste aparelho: a data pode ser corrigida e o teste, apagado.
function openTools(s){return s.end?'':'<details><summary>Corrigir a data ou apagar a sessão</summary><label>Data do manejo<input id="sDate" type="date" value="'+esc(s.date)+'"></label>'+'<div style="display:grid;gap:22px;margin-top:12px">'+btn('Salvar a data','saveDate()')+btn('Apagar esta sessão','dropSession()','danger')+'</div></details>'}
function saveDate(){
 var d=$('sDate').value,old=sessions[0].date;if(!d||d===old||sessions[0].end)return
 var next=JSON.parse(JSON.stringify(sessions));next[0].date=d;(next[0].ident||[]).forEach(function(e){if(e.date===old)e.date=d})
 if(put(next)){undoData=null;rebuild();summary(0)}
}
function dropSession(){
 var s=sessions[0],n=s.records.length;if(s.end)return
 if(!confirm('Apagar esta sessão? '+(n?num(n)+(n>1?' animais registrados':' animal registrado')+' nela e as mudanças de cadastro feitas nela saem deste aparelho. ':'')+'Não dá para desfazer.'))return
 if(put(sessions.slice(1))){dirty=false;undoData=null;rebuild();home()}
}
function summary(i){
 if(!leave())return;
 var s=cycles().find(t=>t.envio===sessions[i].envio)||sessions[i],p=pending(s),done=s.records.filter(function(z){return !z.deFora&&z.issues.indexOf('Fora do grupo')<0}).length
 show('summary',pageHeading('Resumo da sessão',operationName(s))+(isDiagnosis(s.ops)?dgTotals(s):'')+'<div class="panel">'+fact('Equipe',s.team)+fact('Data',s.date.split('-').reverse().join('/'))+(dgFree(s)?'':fact('Grupo',Object.keys(s.filters).map(function(k){return s.filters[k]}).filter(Boolean).join(' · ')||'Toda a fazenda'))+(dgFree(s)||isExit(s.ops)?'':fact('Previstos',num(s.expected)))+fact('Registrados',s.records.length)+birthFacts(s)+gnrhFacts(s)+saleFacts(s)+(dgFree(s)||isExit(s.ops)?'':fact('Faltam no grupo',Math.max(0,s.expected-done)))+(s.records.length>done?fact('De outro lote',s.records.length-done):'')+fact('Com pendências',p.length)+'</div>'+
 (s.end&&s.holdBull&&s.records.some(needsBull)?'<p class="gold">Sessão salva neste aparelho. Complete os touros pendentes.</p>':'')+(!s.end?btn('Continuar manejo','work()','primary'):'<span class="pill">Sessão encerrada</span>')+
 '<div class="grid sp">'+btn('Baixar malote JSON','backup('+i+')','smallbtn')+(!s.end?btn('Encerrar sessão','finish()','danger smallbtn'):btn('Ver sessões','historyPage()','smallbtn'))+'</div>'+
 (isDiagnosis(s.ops)&&typeof exportConcept==='function'?btn('Excel · IATFs vinculadas ao DG','exportConcept('+i+',false,true)'):'')+
 ((s.ops.includes('IATF')||s.records.some(z=>hasD0(s,z)))&&typeof exportConcept==='function'?btn(isDiagnosis(s.ops)?'Excel · novos D0':'Exportar Concept Plus · Excel','exportConcept('+i+')','primary')+btn('Excel 2027 · conferir classificação','exportConcept2027('+i+')'):'')+
 (s.correction?'<h2>Correção registrada</h2>'+fact('Animal',s.correction.id)+fact('Pendência',s.correction.kind)+fact('Responsável',s.team):'')+pendingBox(s)+(typeof bullTasks==='function'?bullTasks(i):'')+identSummary(s)+missingList(s)+openTools(s)+'<details><summary>Registros · '+s.records.length+'</summary>'+s.records.map(function(z){return '<div class="recordIdentity">'+recordIdentity(z)+fact('Registro',Object.keys(z.values).filter(function(k){return z.values[k]}).map(function(k){return k+' '+z.values[k]}).join(' · '))+'</div>'}).join('')+'</details>')
}
// Quem ainda não passou no manejo aberto.
function missingList(s){
 if(s.end||isRegistry(s)||isExit(s.ops))return ''
 const past=new Set(s.records.map(z=>key(nowOf(z).id))),list=rows.flatMap((r,j)=>inGroup(r,s)&&alive(r)&&!past.has(key(r[8]))?[j]:[])
 return list.length?'<details><summary>Ainda não passaram · '+num(list.length)+'</summary>'+list.slice(0,60).map(j=>btn('<div>'+animalIdentity(rows[j][8],rows[j][4])+'<span class="dim">'+esc(lotLabel(rows[j]))+'</span></div>'+icon('go'),'work();openRow('+j+')','item')).join('')+(list.length>60?'<p>Mostrando os primeiros 60.</p>':'')+'</details>':''
}
function registryLog(){const a=sessions.filter(isRegistry).flatMap(s=>s.ident).reverse();return a.length?'<details><summary>Atualizações de cadastro · '+a.length+'</summary>'+a.map(e=>fact(e.date.split('-').reverse().join('/')+' · '+e.motivo,identText(e))).join('')+'</details>':''}
function identSummary(s){return s.ident?.length?'<h2>Atualizações de cadastro · '+s.ident.length+'</h2><div class="panel">'+s.ident.map(e=>fact(e.motivo,identText(e))).join('')+'</div>':''}
function finish(){var left=pending(sessions[0]).length;if(!sessions[0].end&&confirm('Encerrar esta sessão? '+(left?num(left)+(left>1?' animais ficam':' animal fica')+' com informação pendente. Dá para completar antes ou encerrar assim mesmo. ':'')+'Os lançamentos ficarão disponíveis no histórico deste aparelho.')){var next=JSON.parse(JSON.stringify(sessions));if(typeof needsBull==='function'&&next[0].records.some(needsBull)){
 if(!confirm('Existem touros pendentes. Encerrar e guardar a sessão neste aparelho até completar os touros?'))return
 next[0].holdBull=true
 }
 next[0].end=new Date().toISOString();if(put(next))summary(0)}}
function backup(i){var s=sessions[i],a=document.createElement('a');a.download='Reprogen_Curral_'+s.date+'_'+s.start.replace(/\D/g,'')+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(s,null,2)],{type:'application/json'}));a.click();setTimeout(function(){URL.revokeObjectURL(a.href)},30000)}
window.onbeforeunload=function(e){if(dirty){e.preventDefault();e.returnValue=''}}
IDENTIDADE
if(typeof location!=='undefined'&&location.hash==='#consulta')readOnly()
else home()
