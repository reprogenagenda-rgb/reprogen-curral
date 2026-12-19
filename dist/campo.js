const tagKey=value=>String(value??'').trim().normalize('NFC').toLocaleUpperCase('pt-BR')
const validTag=id=>id.length<=14&&/^[\p{L}0-9]+(?:-[\p{L}0-9]+)*$/u.test(id)
function toggleKeys(){
 const input=$('tag'),numeric=input.inputMode!=='numeric',pos=input.selectionStart,end=input.selectionEnd
 input.blur()
 input.inputMode=numeric?'numeric':'text'
 $('keys').textContent=numeric?'ABC':'123'
 $('keys').setAttribute('aria-label',numeric?'Usar teclado com letras':'Usar teclado numérico')
 input.focus()
 input.setSelectionRange(pos,end)
}
function quickAdd(){
 const id=tagKey($('tag').value)
 if(!validTag(id)||all().some(a=>a.id===id))return
 lotForm(activeIndex())
 $('ids').value=id
 review()
}
const $=id=>document.getElementById(id), icons={
x:'M6 6l12 12M6 18L18 6',list:'M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1',ok:'M4 12l5 5L20 6',arrow:'M4 12h16m-7-7 7 7-7 7',down:'M6 9l6 6 6-6',next:'M9 6l6 6-6 6',edit:'M4 16L16 4l4 4L8 20H4zM14 6l4 4',d0:'M5 5h14v16H5zM9 3v4m6-4v4M5 10h14M9 15h6',ia:'M3 21l5-5m-3-2 5 5m-4-6 9-9 5 5-9 9M13 3l8 8M17 6l4-4m-2-1 4 4M10 10l2 2',dg:'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0M7 12l3 3 6-6',kg:'M9 8a3 3 0 1 1 6 0H9M6 8h12l3 13H3Z',more:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'}
const i=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[k]+'"/></svg>',esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const base=['0248','0251','0260','0273','0285','0314','0320','0328','0346','0351','0364','0392'].map((id,j)=>({id,breed:j%3===1?'Angus × Nelore':'Nelore',cat:j>=10?(j===10?'Macho':'Fêmea'):j%4===1?'Novilha':'Multípara',ecc:['3,25','3,0','3,5'][j%3],ord:j%3===2?'2ª':'1ª',group:j<8?'Matrizes 01':j<10?'Matrizes 02':'Cria 01',calf:j>=10,mother:j===10?'0248':'0260',birth:j===10?'12/04/2026':'24/04/2026'}))
const seed={bull:'Powerball',tech:'Rafael',batch:'A27',proto:'5',date:'2026-12-18',lot:'Matrizes 01',logs:[],added:[]}
let data=JSON.parse(localStorage.getItem('campo-estudo1')||'null')||structuredClone(seed),mode='IATF',tab=0,answer={},timer
const all=()=>base.concat(data.added),animals=()=>all().filter(a=>a.group===data.lot),done=a=>data.logs.find(r=>r.id===a.id&&r.mode===mode&&r.date===data.date),current=()=>animals().find(a=>a.id===tagKey($('tag').value)),pending=()=>animals().filter(a=>!done(a)),date=s=>s.split('-').reverse().join('/'),persist=()=>localStorage.setItem('campo-estudo1',JSON.stringify(data))
const field=(key,label,v='',type='text')=>'<label>'+label+'<input id="'+key+'" type="'+type+'" value="'+esc(v)+'" maxlength="50" '+(key==='baby'?'autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="Ex. B012"':'')+'  '+(type==='number'?'min="0.1" step="any" inputmode="decimal"':'')+'></label>',pair=(a,b)=>'<div class="grid">'+a+b+'</div>',btn=(label,click,cls='')=>'<button type="button" class="'+cls+'" onclick="'+click+'">'+label+'</button>'
function seg(key,label,opts=['Sim','Não']){return '<div><label>'+label+'</label><div class="seg">'+opts.map(o=>btn(o,"pick(this,'"+key+"','"+o+"')")).join('')+'</div></div>'}
function pick(el,key,value){let yes=answer[key]!==value;answer[key]=yes?value:'';for(let b of el.parentNode.children){b.classList.toggle('on',yes&&b===el);b.setAttribute('aria-pressed',yes&&b===el)}}
function draw(id){
 $('metrics').innerHTML=['Lote','Feitos','Faltam'].map((x,j)=>'<div class="metric"><small>'+x+'</small><b class="'+['','mint','gold'][j]+'">'+[animals().length,animals().length-pending().length,pending().length][j]+'</b></div>').join('')
 $('context').innerHTML='<div><strong>Fazenda Horizonte</strong><span>'+esc(data.lot)+' &nbsp;·&nbsp; '+date(data.date)+' &nbsp;·&nbsp; '+mode+'</span></div>'+i('edit')
 $('title').textContent=mode+'  /  Nº do animal'
 $('clear').innerHTML=i('x');$('list').innerHTML=i('list')
 $('nav').innerHTML=['D0','IATF','DG','Pesagem','Lotes','Mais'].map((m,j)=>btn(i(['d0','ia','dg','kg','list','more'][j])+m,j===4?'lots()':j===5?'more()':"change('"+m+"')",m===mode||j===5&&['Desmama','Parto'].includes(mode)?'here':'')).join('')
 $('tag').value=id||'';identify()
}
function change(m){$('modal').close();mode=m;tab=0;if(!allowed(data.lot))data.lot=m==='Desmama'?'Cria 01':'Matrizes 01';persist();draw(pending()[0]?.id);window.scrollTo(0,0)}
function choose(id){$('modal').close();$('tag').value=id;identify();if(!id)$('tag').focus();window.scrollTo(0,0)}
function identify(){
 let a=current(),id=tagKey($('tag').value),r=a&&done(a),other=all().find(x=>x.id===id)
 $('tag').classList.toggle('long',id.length>6)
 answer={};$('msg').textContent='';$('clear').hidden=!id
 $('badge').innerHTML=a?'<span class="pill">'+i('ok')+(r?'Já lançado':'No lote')+'</span>':''
 let hist=a&&data.logs.filter(x=>x.id===id),last=k=>hist?.find(x=>x.mode===k)
 let info=a?(a.calf?'Cria · '+a.breed+(a.mother?' · Mãe '+a.mother:''):a.breed+' · '+a.cat+(a.ord?' · '+a.ord+' IATF':'')):''
 let detail=a?.fresh&&!(mode==='IATF'?last('D0'):mode==='DG'?last('IATF'):false)?'Lote '+esc(data.lot):a?.calf?'Nascimento '+a.birth:mode==='DG'?(last('IATF')?'IA '+date(last('IATF').date)+' · '+esc(last('IATF').bull):'IA 14/11/2026 · Powerball'):mode==='IATF'?'D0 '+(last('D0')?date(last('D0').date):'08/12')+' · Protocolo '+esc(last('D0')?.proto||'5')+' · ECC '+esc(last('D0')?.ecc||a?.ecc):'Lote '+esc(data.lot)
 $('profile').innerHTML=a?'<b>'+esc(info)+'</b><div class="dim">'+detail+'</div>':other?'Animal do lote '+esc(other.group)+' · Confira o lote.':'<span class="dim">'+(id?(validTag(id)?'Brinco fora da lista.':'Use até 14 caracteres com letras, números ou hífen entre eles.'):'Próximos do lote')+'</span><div class="choices">'+pending().filter(x=>x.id.startsWith(id)).slice(0,4).map(x=>btn(x.id,"choose('"+x.id+"')")).join('')+'</div>'
 if(!a&&!other&&validTag(id))$('profile').innerHTML+=btn('+ Cadastrar '+id+' neste lote','quickAdd()','add')
 let html=''
 if(mode==='IATF')html='<div class="box"><div class="row"><small>Fixos do lote</small><button style="width:auto;min-height:30px;padding:2px 8px;font-size:13px" onclick="fixed()">Partida '+esc(data.batch)+' '+i('edit')+'</button></div><div style="height:8px"></div>'+pair('<label>Touro<select id="bull" onchange="bullChange(this.value)">'+[...new Set([data.bull,'Powerball','Veneto','Fabuloso'])].map(x=>'<option>'+esc(x)+'</option>').join('')+'</select></label>','<label>Inseminador<select onchange="data.tech=this.value;persist()">'+[...new Set([data.tech,'Rafael','Tomaz'])].map(x=>'<option>'+esc(x)+'</option>').join('')+'</select></label>')+'</div>'
 const body={IATF:()=>pair(seg('cio','Cio identificado'),seg('gnrh','GnRH na IATF')),DG:()=>seg('dg','Resultado do DG',['Prenha','Vazia','Rever']),D0:()=>pair(field('proto','Protocolo',data.proto),field('ecc','ECC individual','','number'))+'<br>'+pair(seg('cycle','Cíclica'),seg('ind','Indução')),Pesagem:()=>field('kg','Peso (kg)','','number'),Desmama:()=>pair(field('kg','Peso à desmama (kg)','','number'),field('dest','Lote de destino','Recria 01')),Parto:()=>pair(field('baby','Brinco da cria'),field('kg','Peso ao nascer (kg)','','number'))+'<br>'+seg('sex','Sexo',['Fêmea','Macho'])}
 $('record').innerHTML=r?'<div class="box">Lançamento já registrado · '+esc(r.summary)+'</div>':html+'<div class="box">'+body[mode]()+'<details class="more"><summary>'+(mode==='IATF'?'Folículo e observação':'Observação')+i('down')+'</summary>'+(mode==='IATF'?field('fol','Diâmetro folicular (mm)','','number'):'')+field('obs','Observação')+'</details></div>'
 $('save').disabled=!a||!!r;$('save').innerHTML='Salvar e próximo '+i('arrow');renderList()
}
function bullChange(v){data.bull=v;data.batch='';fixed()}
function popup(title,content,callback){let m=$('modal');m.innerHTML='<form><div class="row"><h2>'+title+'</h2>'+btn(i('x'),"document.querySelector('dialog').close()",'icon')+'</div>'+content+(callback?'<button class="cta">Confirmar</button>':'')+'</form>';m.firstChild.onsubmit=e=>{e.preventDefault();if(callback)callback()};if(!m.open)m.showModal();m.scrollTop=0}
function fixed(){popup('Touro e sêmen',field('b','Touro',data.bull)+field('t','Inseminador',data.tech)+field('p','Partida',data.batch),()=>{if(!['b','t','p'].every(k=>$(k).value.trim()))return;data.bull=$('b').value.trim();data.tech=$('t').value.trim();data.batch=$('p').value.trim();persist();$('modal').close();let saved=answer,values=['fol','obs'].map(k=>$(k)?.value);identify();for(let [key,val] of Object.entries(saved))if(val)for(let b of document.querySelectorAll('.seg button'))if(b.getAttribute('onclick').includes("'"+key+"','"+val+"'"))b.click();['fol','obs'].forEach((k,j)=>{if($(k))$(k).value=values[j]||''})});$('modal').querySelectorAll('input').forEach(x=>x.required=true);$('modal').onclose=()=>{if(!data.batch){let old=JSON.parse(localStorage.getItem('campo-estudo1'))||seed;data.bull=old.bull;data.batch=old.batch;identify()}$('modal').onclose=null}}
function setup(){popup('Serviço do lote','<b>Fazenda Horizonte · Demonstração</b><label>Lote<select id="lot">'+groups().map(g=>g.name).filter(allowed).map(x=>'<option '+(data.lot===x?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label>'+btn('+ Cadastrar lote','lotForm()','gold')+field('day','Data do serviço',data.date,'date'),()=>{if(!$('day').value)return;data.date=$('day').value;data.lot=$('lot').value;persist();change(mode)})}
function more(){popup('Outros manejos',btn('Parto e cadastro da cria',"change('Parto')")+btn('Desmama e peso',"change('Desmama')")+btn('Animais do lote','roster()')+btn('Reiniciar demonstração','resetDemo()'))}
function resetDemo(){popup('Reiniciar demonstração','Apagar os lançamentos fictícios deste navegador?',()=>{data=structuredClone(seed);data.groups=[];persist();change('IATF')})}
function listHTML(){
 let arr=animals().filter(a=>tab?done(a):!done(a))
 return '<div class="row"><h2>'+esc(data.lot)+'</h2><span class="dim">'+mode+'</span></div><div class="track"><div style="width:'+(animals().length?100*(1-pending().length/animals().length):0)+'%"></div></div><div class="tabs">'+['Faltam','Feitos'].map((v,j)=>btn(v+' · '+(j?animals().length-pending().length:pending().length),'tab='+j+';renderList()',tab===j?'active':'')).join('')+'</div>'+arr.map(a=>btn('<div><b>'+a.id+'</b><span>'+esc(done(a)?.summary||a.breed+' · '+a.cat)+'</span></div>'+(current()===a?'<small class="gold">Na ficha</small>':i('next')),"choose('"+a.id+"')",'row item '+(current()===a?'selected':''))).join('')+(arr.length?'':'<p>'+(!animals().length?btn('+ Adicionar animais','lotForm(activeIndex())','gold'):tab?'Nenhum lançamento neste manejo.':'Lote concluído.')+'</p>')
}
function renderList(){$('side').innerHTML=listHTML();if($('sheet'))$('sheet').innerHTML=listHTML()}
function roster(){popup('Animais do lote','<div id="sheet">'+listHTML()+'</div>')}
function save(){
 let a=current();if(!a||done(a))return
 let v=k=>k==='baby'?tagKey($(k)?.value):$(k)?.value.trim(),fail=s=>$('msg').textContent=s
 if(mode==='DG'&&!answer.dg)return fail('Escolha o resultado do DG.')
 if(['Desmama','Pesagem','Parto'].includes(mode)&&!(+v('kg')>0))return fail('Informe o peso em kg.')
 if(mode==='Desmama'&&!v('dest'))return fail('Informe o lote de destino.')
 if(mode==='D0'&&(!v('proto')||!(+v('ecc')>=1&&+v('ecc')<=5)))return fail('Preencha o protocolo e o ECC de 1 a 5.')
 if(mode==='Parto'){
  if(!answer.sex)return fail('Indique o sexo da cria.')
  if(!validTag(v('baby')))return fail('Informe o brinco com até 14 caracteres. Ex. B012 ou 012-A.')
  const existing=all().find(x=>x.id===v('baby'))
  if(existing)return fail('O brinco '+existing.id+' já pertence ao lote '+existing.group+'.')
 }
 if(mode==='IATF'&&!data.batch)return fixed()
 if(mode==='D0')data.proto=v('proto')
 let r={mode,id:a.id,date:data.date,...answer,bull:data.bull,tech:data.tech,batch:data.batch,proto:data.proto};for(let k of ['ecc','kg','obs','fol','baby','dest'])if($(k))r[k]=v(k)
 r.summary={IATF:r.bull+' · '+r.tech,DG:r.dg,Parto:'Cria '+r.baby,D0:'ECC '+r.ecc,Pesagem:r.kg+' kg',Desmama:r.kg+' kg · '+r.dest}[mode]
 if(r.baby)data.added.push({id:r.baby,calf:true,cat:r.sex,breed:'Cria',group:'Cria 01',mother:a.id,birth:date(r.date)})
 data.logs.unshift(r);persist();tab=0;draw('');$('tag').focus();window.scrollTo(0,0)
 $('toast').innerHTML='✓ '+r.id+' salvo · '+pending().length+' faltam '+btn('Desfazer','undo()');$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,4200)
}
function undo(){if(!data.logs.length)return;let r=data.logs.shift();if(r.baby)data.added=data.added.filter(a=>a.id!==r.baby);data.date=r.date;data.lot=all().find(a=>a.id===r.id).group;mode=r.mode;persist();$('toast').hidden=true;draw(r.id)}
$('tag').onkeydown=e=>{if(e.key==='Enter'){$('tag').blur();if(!current()&&!$('tag').value.trim())roster()}}
data.groups??=[];if(isCalf(data.lot))mode='Desmama'
draw(pending()[0]?.id)

function groups(){
 return [{name:'Matrizes 01'},{name:'Matrizes 02'},{name:'Cria 01',calf:true},...data.groups]
}
function activeIndex(){return groups().findIndex(g=>g.name===data.lot)}
function isCalf(name){return !!groups().find(g=>g.name===name)?.calf}
function allowed(name){return mode==='Pesagem'||(mode==='Desmama')===isCalf(name)}
function openGroup(idx){
 data.lot=groups()[idx].name
 change(allowed(data.lot)?mode:isCalf(data.lot)?'Desmama':'D0')
}
function lots(){
 popup('Lotes','<small>Fazenda Horizonte</small>'+btn('+ Novo lote','lotForm()','cta')+groups().map((g,j)=>{
 let n=all().filter(a=>a.group===g.name).length
 return '<div class="group">'+btn('<div><b>'+esc(g.name)+'</b><span>'+(g.calf?'Cria':'Matrizes')+' · '+n+(n===1?' animal':' animais')+'</span></div>'+(j===activeIndex()?'<small class="gold">Em uso</small>':i('next')),'openGroup('+j+')','row item')+btn('+ Adicionar animais','lotForm('+j+')','add')+'</div>'
 }).join(''))
}
function lotForm(idx=-1){
 const g=groups()[idx]
 popup(g?'Adicionar animais':'Novo lote','<small>Fazenda Horizonte</small>'+
 (g?'<b>'+esc(g.name)+'</b>':field('groupName','Nome do lote / retiro')+'<label>Tipo de lote<select id="type" onchange="categories()"><option>Matrizes</option><option>Cria</option></select></label>')+
 pair(field('breed','Raça',g?.breed||'Nelore'),'<label>Categoria<select id="cat"></select></label>')+
 '<label>Brincos '+(g?'':'(opcional)')+'<textarea rows="4" id="ids" autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="A001&#10;0102B&#10;RP-03" oninput="review()"></textarea></label><div class="dim">Cole uma coluna da planilha ou separe os brincos por espaço, vírgula ou ponto e vírgula.</div><div id="review" role="status" class="mint"></div><div id="err" role="alert" class="gold"></div>'+btn('Voltar aos lotes','lots()'),()=>submitGroup(idx))
 categories(g);review()
 $('modal').querySelector('.cta').textContent=g?'Adicionar e abrir lote':'Salvar e abrir lote'
 if(!g)$('groupName').placeholder='Ex. Retiro Norte'
}
function categories(g){
 let calf=g?g.calf:$('type').value==='Cria'
 $('cat').innerHTML=(calf?['Bezerro','Bezerra','Não informada']:['Multípara','Primípara','Novilha','Não informada']).map(c=>'<option>'+c+'</option>').join('')
 if(g?.cat)$('cat').value=g.cat
}
function review(){
 const ids=$('ids').value.split(/[\s,;]+/).filter(Boolean).map(tagKey),seen=new Set(),taken=new Map(all().map(a=>[a.id,a.group]))
 let error=''
 for(const id of ids){
  if(!validTag(id)){error='Use até 14 caracteres com letras, números ou hífen entre eles. Confira '+id.slice(0,20);break}
  if(seen.has(id)){error='Brinco repetido na lista · '+id;break}
  if(taken.has(id)){error='O brinco '+id+' já pertence ao lote '+taken.get(id)+'.';break}
  seen.add(id)
 }
 $('review').textContent=error?'':ids.length===1?'1 animal':ids.length+' animais'
 $('err').textContent=error
 return error?null:ids
}
function submitGroup(idx){
 const ids=review(),fail=t=>$('err').textContent=t
 if(!ids)return
 const old=groups()[idx],name=old?.name||$('groupName').value.trim().replace(/\s+/g,' '),breed=$('breed').value.trim(),cat=$('cat').value
 if(!name)return fail('Informe o nome do lote ou retiro.')
 if(!old&&groups().some(g=>g.name.localeCompare(name,'pt-BR',{sensitivity:'base'})===0))return fail('Esse lote já existe. Use Adicionar animais.')
 if(old&&!ids.length)return fail('Informe ao menos um brinco.')
 if(ids.length&&!breed)return fail('Informe a raça dos animais.')
 const calf=old?!!old.calf:$('type').value==='Cria'
 const next=structuredClone(data)
 if(!old)next.groups.push({name,calf,breed,cat})
 next.added=next.added.concat(ids.map(id=>({id,breed,cat,calf,group:name,fresh:true})))
 next.lot=name
 try{localStorage.setItem('campo-estudo1',JSON.stringify(next))}catch{return fail('Sem espaço no navegador. Nenhum cadastro foi salvo.')}
 data=next
 openGroup(activeIndex())
 if(ids.length)choose(ids[0])
 else lots()
}
