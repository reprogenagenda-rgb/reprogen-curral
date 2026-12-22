// Identificação · o brinco visual é a identidade e o chip se liga a ele.
// Cada troca vira um evento na sessão (s.ident). A base importada nunca é alterada.
var baseRows=rows,plan=null,farmPast=[]
var numberReasons=['Brinco visual caiu','Número ilegível','Renumeração da fazenda','Erro de digitação'],chipReasons=['Caiu ou perdido','Não lê mais','Danificado']
function chipKey(v){const t=key(v),d=t.replace(/[\s.\-]/g,'');return /^\d{15}$/.test(d)?d:t}
function isChip(v){return /^\d{15}$/.test(chipKey(v))}
function stateKey(a){return key(a.id)+'|'+chipKey(a.rfid)}
function identityPlan(base,events){
 const seen=new Set(),list=events.filter(e=>e&&e.uid&&!seen.has(e.uid)&&seen.add(e.uid)).sort((a,b)=>a.time.localeCompare(b.time)||a.uid.localeCompare(b.uid))
 const out=base.slice(),exact=new Map(),ids=new Map(),chips=new Map(),chains=[],status=new Map(),former=new Map(),moves=new Map(),trail=new Map()
 base.forEach((r,j)=>{exact.set(stateKey({id:r[8],rfid:r[4]}),j);ids.set(key(r[8]),j);if(r[4])chips.set(chipKey(r[4]),j)})
 for(const e of list){
  let c=e.tipo==='novo'?null:chains.find(c=>stateKey(c.states.at(-1))===stateKey(e.antes))
  if(!c)chains.push(c={states:e.tipo==='novo'?[]:[e.antes],events:[],row:-1,start:-1})
  c.states.push(e.depois);c.events.push(e);e._c=c
 }
 function setRow(j,a){
  const r=out[j]=out[j].slice()
  if(ids.get(key(r[8]))===j)ids.delete(key(r[8]))
  if(r[4]&&chips.get(chipKey(r[4]))===j)chips.delete(chipKey(r[4]))
  r[8]=a.id;r[4]=a.rfid||null
  ids.set(key(a.id),j);if(a.rfid)chips.set(chipKey(a.rfid),j)
 }
 const free=(a,j)=>[undefined,j].includes(ids.get(key(a.id)))&&(!a.rfid||[undefined,j].includes(chips.get(chipKey(a.rfid))))
 // Uma base reimportada pode já conter parte das trocas.
 for(const c of chains){
  for(let k=c.states.length-1;k>=0&&c.row<0;k--)if(exact.has(stateKey(c.states[k]))){c.row=exact.get(stateKey(c.states[k]));c.start=k}
  for(let k=c.states.length-1;k>=0&&c.row<0;k--){
   const j=ids.get(key(c.states[k].id));if(j===undefined||out[j][4]&&c.states[k].rfid)continue
   c.row=j;c.start=k
   if(c.states[k].rfid&&free(c.states[k],j))setRow(j,c.states[k])
  }
  const shift=c.events[0].tipo==='novo'?0:1
  c.events.forEach((e,n)=>{if(c.row>=0&&n+shift<=c.start)status.set(e.uid,'base')})
 }
 for(const e of list){
  const c=e._c;delete e._c
  if(status.get(e.uid)!=='base'){
   // A troca só vale se o animal ainda estiver como o aparelho o viu.
   const r=out[c.row],keep=e.tipo==='numero'&&!e.antes.rfid,to=keep&&r?{id:e.depois.id,rfid:r[4]}:e.depois
   const same=e.tipo==='novo'?c.row<0:r&&key(r[8])===key(e.antes.id)&&(keep||chipKey(r[4])===chipKey(e.antes.rfid))
   if(c.broken||!same||!free(to,c.row)){c.broken=true;status.set(e.uid,'conflito');continue}
   if(e.tipo==='novo'){c.row=out.length;out.push(e.ficha.slice());ids.set(key(e.depois.id),c.row);if(e.depois.rfid)chips.set(chipKey(e.depois.rfid),c.row)}
   else setRow(c.row,to)
   status.set(e.uid,'novo')
  }
  if(!trail.has(c.row))trail.set(c.row,[])
  trail.get(c.row).push(e)
  if(e.tipo==='novo')continue
  if(!moves.has(key(e.antes.id)))moves.set(key(e.antes.id),[])
  moves.get(key(e.antes.id)).push(e)
  if(key(e.antes.id)!==key(e.depois.id))former.set(key(e.antes.id),{j:c.row,e,what:'número'})
  if(e.antes.rfid&&chipKey(e.antes.rfid)!==chipKey(e.depois.rfid)&&e.tipo!=='retirar')former.set(chipKey(e.antes.rfid),{j:c.row,e,what:'chip'})
 }
 // Um conflito se encerra quando o animal recebe uma troca posterior válida.
 for(const e of list)if(status.get(e.uid)==='conflito'&&e.antes){
  const j=ids.get(key(e.antes.id))
  if((trail.get(j)||[]).some(x=>x.time>e.time))status.set(e.uid,'resolvido')
 }
 return {rows:out,events:list,status,former,moves,trail}
}
// Leva um lançamento antigo até a identificação atual do mesmo animal.
function currentIdentity(p,id,rfid,time){
 let a={id,rfid:rfid||null}
 while(p){
  const e=(p.moves.get(key(a.id))||[]).find(e=>e.time>time&&(!a.rfid||!e.antes.rfid||chipKey(a.rfid)===chipKey(e.antes.rfid)))
  if(!e)break
  a=e.depois;time=e.time
 }
 return a
}
function followAnimals(t,p){
 if(!p||!p.moves.size||!t.records)return t
 let changed=false
 const records=t.records.map(z=>{
  const a=currentIdentity(p,z.id,z.rfid,z.time||t.date||'')
  if(key(a.id)===key(z.id)&&chipKey(a.rfid)===chipKey(z.rfid))return z
  changed=true;return {...z,id:a.id,rfid:a.rfid,idAnterior:z.id}
 })
 return changed?{...t,records}:t
}
function rebuild(){
 plan=identityPlan(baseRows,sessions.concat(farmHistory||[]).flatMap(t=>t.ident||[]))
 rows=plan.rows;farmPast=(farmHistory||[]).map(t=>followAnimals(t,plan))
 lookup=Object.create(null);counts={}
 rows.forEach((r,j)=>{
  lookup[key(r[8])]=j;if(r[4])lookup[chipKey(r[4])]=j
  Object.keys(catalog).forEach(k=>{const name=value(r,k),c=counts[k]||(counts[k]=Object.create(null));c[name]=(c[name]||0)+1})
 })
}
function find(q){return lookup[isChip(q)?chipKey(q):key(q)]}
function nowOf(z){return currentIdentity(plan,z.id,z.rfid,z.time||'')}
function trailFacts(p,j){
 return (p?.trail.get(j)||[]).map(e=>fact(e.date.split('-').reverse().join('/')+' · '+e.motivo,identText(e))).join('')
}
function identText(e){
 if(e.tipo==='novo')return 'Cadastro do '+e.depois.id+(e.depois.rfid?' · chip '+e.depois.rfid:' · sem chip')
 if(e.tipo==='numero')return 'Nº '+e.antes.id+' → '+e.depois.id
 if(e.tipo==='retirar')return 'Chip '+e.antes.rfid+' retirado do '+e.antes.id
 return e.antes.rfid?'Chip '+e.antes.rfid+' → '+e.depois.rfid:'Chip '+e.depois.rfid+' ligado ao '+e.depois.id
}
function tagProblem(id,j){
 const k=key(id),old=plan.former.get(k)
 if(!k)return 'Informe o número do brinco visual.'
 if(isChip(id))return 'Este é um número de chip. Informe o número do brinco visual.'
 if(k.length>20||['SN','S/N','SEM NÚMERO','-'].includes(k))return 'Confira o número do brinco visual.'
 if(lookup[k]!==undefined&&lookup[k]!==j)return 'O número '+k+' já é de outro animal ('+lotLabel(rows[lookup[k]])+').'
 if(old&&old.j!==j)return 'O número '+k+' era do animal que hoje é '+rows[old.j][8]+'. Use outro para não misturar os históricos.'
 return ''
}
function chipProblem(v,j){
 const d=String(v||'').replace(/\D/g,''),old=plan.former.get(chipKey(v))
 if(!isChip(v))return d.length?'O chip tem 15 números. Foram lidos '+d.length+'.':'Leia ou digite o chip.'
 if(j>=0&&lookup[chipKey(v)]===j)return 'Este chip já está ligado a este animal.'
 if(old&&old.j!==j)return 'Este é um chip antigo do '+rows[old.j][8]+'. Use um chip novo.'
 return ''
}
function newEvent(s,tipo,antes,depois,motivo,extra,lag){
 const last=(s.ident||[]).at(-1)?.time||'',now=new Date(Date.now()+(lag||0)).toISOString()
 const time=now>last?now:new Date(Date.parse(last)+1).toISOString()
 return {uid:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12),tipo,antes,depois,motivo,time,date:s.date,team:s.team,...extra}
}
function identSession(s){return s.ops.length===1&&s.ops[0]===identOp}
// Grava os eventos e, na sessão própria de identificação, o registro do animal.
function commitIdentity(events,j){
 const next=JSON.parse(JSON.stringify(sessions)),s=next[0]
 s.ident=(s.ident||[]).concat(events)
 for(const e of events)if(e.tipo==='novo'&&inside(e.ficha,s.filters))s.expected++
 if(identSession(s))for(const e of events){
  const same=s.records.find(z=>stateKey(z)===stateKey(e.antes||e.depois))
  const r=e.ficha||rows[find(e.antes.id)],z=same||{local:r[21],loteIA:r[59],loteReprodutivo:reproductiveLot(r),tipo:r[13],values:{},issues:[]}
  z.id=e.depois.id;z.rfid=e.depois.rfid;z.time=e.time
  z.values['Identificação']=[z.values['Identificação'],identText(e)].filter(Boolean).join(' • ');z.values.Motivo=e.motivo
  if(!same)s.records.push(z)
 }
 if(!put(next))return false
 rebuild();return true
}
function identStart(){
 if(sessions.length&&!sessions[0].end)return work()
 setup();toggle(op.indexOf(identOp))
}
var identMode=''
function identBox(j){
 const s=sessions[0],r=rows[j],own=identSession(s),has=!!r[4]
 let body='<div class="tagPair"><div><small>Brinco visual</small><b>'+esc(r[8])+'</b></div><div class="'+(has?'':'off')+'"><small>Chip eletrônico</small><b>'+esc(r[4]||'Sem chip')+'</b></div></div>'
 const field=(id,label,extra)=>'<label>'+label+'<input id="'+id+'" autocomplete="off" autocapitalize="characters" '+(extra||'')+'></label>'
 const reasons=(list)=>'<label>Motivo<select id="idReason">'+list.map(x=>option(x,x)).join('')+'</select></label>'
 const chipField=field('idChip','Leia com o bastão ou digite os 15 números','inputmode="numeric" placeholder="076 000000000000" onkeydown="if(event.key===&quot;Enter&quot;){event.preventDefault();saveChip()}"')
 if(!has&&identMode!=='numero')body+=chipField+btn('Ligar chip ao brinco '+esc(r[8]),'saveChip()','primary')+btn('Trocar o número do brinco','identGo(&quot;numero&quot;)')
 else if(identMode==='troca')body+=reasons(chipReasons)+chipField+btn('Trocar pelo chip novo','saveChip()','primary')+btn('Voltar','identGo(&quot;&quot;)')
 else if(identMode==='numero')body+=field('idNumber','Novo número do brinco visual','onkeydown="if(event.key===&quot;Enter&quot;){event.preventDefault();saveNumber()}"')+reasons(numberReasons)+btn('Salvar novo número','saveNumber()','primary')+btn('Voltar','identGo(&quot;&quot;)')
 else if(identMode==='retirar')body+='<p>Use quando o chip foi ligado ao animal errado. O '+esc(r[8])+' fica sem chip, e o chip fica livre para o animal certo.</p>'+btn('Retirar o chip do '+esc(r[8]),'removeChip()','danger')+btn('Voltar','identGo(&quot;&quot;)')
 else body+=btn('O chip caiu · colocar um novo','identGo(&quot;troca&quot;)','primary')+btn('Trocar o número do brinco','identGo(&quot;numero&quot;)')+btn('Chip ligado ao animal errado','identGo(&quot;retirar&quot;)')
 body+='<div id="idMsg" class="gold" role="alert"></div>'
 return own?'<div id="identBox" class="panel">'+body+'</div>':'<details id="identBox"'+(identMode?' open':'')+'><summary>Brinco e chip · '+(has?'chip ligado':'sem chip')+'</summary>'+body+'</details>'
}
function identGo(mode,quiet){
 identMode=mode
 const box=$('identBox');if(!box)return
 box.outerHTML=identBox(active)
 if($('identBox').tagName==='DETAILS')$('identBox').open=true
 if(!quiet)focusIdent()
}
function focusIdent(){const el=$('idChip')||$('idNumber');if(el&&el.focus)el.focus()}
function identDone(text){
 identMode=''
 if(identSession(sessions[0]))return work('✓ '+text)
 // No meio de outro manejo, a ficha em preenchimento continua como está.
 const r=rows[active];if($('cardBox'))$('cardBox').innerHTML=animalCard(active)
 $('q').value=r[8];identGo('',true);$('feedback').textContent='✓ '+text
}
function idFail(html){$('idMsg').innerHTML=html;return false}
function saveChip(){
 const s=sessions[0],r=rows[active],chip=$('idChip').value,bad=chipProblem(chip,active)
 if(bad)return idFail(esc(bad))
 const code=chipKey(chip),owner=lookup[code]
 if(owner!==undefined)return idFail('<p>Este chip já está ligado ao '+esc(rows[owner][8])+' · '+esc(lotLabel(rows[owner]))+'.</p>'+btn('É deste animal · passar para o '+esc(r[8]),'moveChip(&quot;'+code+'&quot;)'))
 const why=r[4]?$('idReason').value:'Chip colocado'
 if(commitIdentity([newEvent(s,'chip',{id:r[8],rfid:r[4]||null},{id:r[8],rfid:code},why)]))identDone('Chip '+code+' ligado ao brinco '+r[8])
}
function moveChip(code){
 const s=sessions[0],r=rows[active],o=rows[lookup[code]],why=r[4]?$('idReason').value:'Chip colocado'
 const a=newEvent(s,'retirar',{id:o[8],rfid:o[4]},{id:o[8],rfid:null},'Estava no animal errado')
 const b=newEvent(s,'chip',{id:r[8],rfid:r[4]||null},{id:r[8],rfid:code},why,{},5)
 if(commitIdentity([a,b]))identDone('Chip passou do '+o[8]+' para o '+r[8])
}
function saveNumber(){
 const s=sessions[0],r=rows[active],id=key($('idNumber').value),bad=id===key(r[8])?'Este já é o número atual.':tagProblem(id,active)
 if(bad)return idFail(esc(bad))
 if(commitIdentity([newEvent(s,'numero',{id:r[8],rfid:r[4]||null},{id,rfid:r[4]||null},$('idReason').value)]))identDone('Nº '+r[8]+' agora é '+id)
}
function removeChip(){
 const s=sessions[0],r=rows[active]
 if(commitIdentity([newEvent(s,'retirar',{id:r[8],rfid:r[4]},{id:r[8],rfid:null},'Estava no animal errado')]))identDone('Chip retirado do '+r[8])
}
// Leitura sem animal correspondente.
function unknownBox(q){
 const code=chipKey(q),old=plan.former.get(isChip(q)?code:key(q)),can=page==='work'
 if(old)return '<div class="panel"><h3>'+(old.what==='chip'?'Chip antigo':'Número antigo')+'</h3><p>'+esc(q)+' foi do animal que hoje é <b>'+esc(rows[old.j][8])+'</b>. Trocado em '+esc(old.e.date.split('-').reverse().join('/'))+' · '+esc(old.e.motivo)+'.</p>'+btn('Abrir '+esc(rows[old.j][8]),'openRow('+old.j+')','primary')+'</div>'
 if(/^[\d\s.\-]{9,}$/.test(q)&&!isChip(q))return '<div class="panel"><h3>Leitura incompleta</h3><p>O chip tem 15 números. Foram lidos '+q.replace(/\D/g,'').length+'.</p></div>'
 if(!can)return '<div class="panel"><h3>'+esc(q)+' não está no rebanho</h3><p>Para cadastrar ou ligar um chip, abra um manejo.</p></div>'
 if(isChip(q))return '<div class="panel"><h3>Chip sem animal</h3><p>'+esc(code)+' ainda não está ligado a nenhum brinco.</p><label>Qual é o brinco visual deste animal?<input id="linkId" autocomplete="off" autocapitalize="characters" onkeydown="if(event.key===&quot;Enter&quot;){event.preventDefault();linkTo(&quot;'+code+'&quot;)}"></label>'+btn('Ligar a este brinco','linkTo(&quot;'+code+'&quot;)','primary')+'<div id="idMsg" class="gold" role="alert"></div></div>'
 return '<div class="panel"><h3>Brinco '+esc(key(q))+' não encontrado</h3><p>Confira o número antes de continuar.</p>'+btn('Animal já cadastrado que mudou de número','renameFrom()')+btn('Cadastrar animal novo','newAnimal()','primary')+'<div id="idMsg" class="gold" role="alert"></div></div>'
}
function linkTo(code){
 const s=sessions[0],id=key($('linkId').value),j=lookup[id]
 if(!id||isChip(id))return idFail('Informe o número do brinco visual.')
 if(j===undefined){
  const old=plan.former.get(id)
  if(old)return idFail(esc('O número '+id+' hoje é '+rows[old.j][8]+'.'))
  return idFail('<p>O brinco '+esc(id)+' não está no rebanho.</p>'+btn('Cadastrar animal novo com este chip','newAnimal(&quot;'+code+'&quot;)'))
 }
 const r=rows[j]
 if(r[4]&&!$('idReason'))return idFail('<p>O '+esc(r[8])+' já tem o chip '+esc(r[4])+'. Se ele caiu, escolha o motivo e confirme.</p><label>Motivo<select id="idReason">'+chipReasons.map(x=>option(x,x)).join('')+'</select></label>'+btn('Trocar pelo chip lido','linkTo(&quot;'+code+'&quot;)','primary'))
 const why=r[4]?$('idReason').value:'Chip colocado'
 if(!commitIdentity([newEvent(s,'chip',{id:r[8],rfid:r[4]||null},{id:r[8],rfid:code},why)]))return
 const text='✓ Chip '+code+' ligado ao brinco '+r[8]
 if(identSession(s))work(text);else{openRow(j);$('feedback').textContent=text}
}
function renameFrom(){
 const id=key($('q').value),bad=tagProblem(id,-1)
 if(bad)return idFail(esc(bad))
 $('result').innerHTML='<div class="panel"><h3>Novo número · '+esc(id)+'</h3><label>Número antigo ou chip do animal<input id="oldId" autocomplete="off" autocapitalize="characters"></label><label>Motivo<select id="idReason">'+numberReasons.map(x=>option(x,x)).join('')+'</select></label>'+btn('Trocar para '+esc(id),'saveRename(&quot;'+esc(id)+'&quot;)','primary')+btn('Voltar','search()')+'<div id="idMsg" class="gold" role="alert"></div></div>'
 $('oldId').focus()
}
function saveRename(id){
 const s=sessions[0],j=find($('oldId').value),r=rows[j]
 if(!r)return idFail('Não encontrei esse número nem esse chip.')
 if(!commitIdentity([newEvent(s,'numero',{id:r[8],rfid:r[4]||null},{id,rfid:r[4]||null},$('idReason').value)]))return
 const text='✓ Nº '+r[8]+' agora é '+id
 if(identSession(s))work(text);else{openRow(j);$('feedback').textContent=text}
}
function newAnimal(code){
 const s=sessions[0],id=code?key($('linkId').value):key($('q').value),bad=tagProblem(id,-1)
 if(bad)return idFail(esc(bad))
 const top=k=>Object.entries(counts[k]||{}).sort((a,b)=>b[1]-a[1])[0]?.[0]||'',plain=(k,v)=>v&&!/^(Sem |Não informado)/.test(v)?v:''
 const breeds=[...new Set(rows.map(r=>r[14]).filter(Boolean))].sort(),group=rows.filter(r=>inside(r,s.filters)),race={}
 group.forEach(r=>{if(r[14])race[r[14]]=(race[r[14]]||0)+1})
 const common=Object.entries(race).sort((a,b)=>b[1]-a[1])[0]?.[0]||'',lot=plain(59,s.filters[59]||s.defaults?.['Lote IATF'])||''
 $('result').innerHTML='<div class="panel" id="newBox"><small class="gold">Animal novo</small><h2>'+esc(id)+'</h2><input type="hidden" id="nId" value="'+esc(id)+'"><label>Chip eletrônico · opcional<input id="nChip" inputmode="numeric" autocomplete="off" value="'+esc(code||'')+'" placeholder="Leia com o bastão" onkeydown="if(event.key===&quot;Enter&quot;)event.preventDefault()"></label><div class="grid"><label>Sexo<select id="nSex">'+option('FÊMEA','Fêmea','FÊMEA')+option('MACHO','Macho')+'</select></label><label>Raça<input id="nBreed" list="nBreeds" value="'+esc(common)+'"><datalist id="nBreeds">'+breeds.map(b=>option(b,b)).join('')+'</datalist></label><label>Categoria<select id="nCat">'+option('','Completar depois','')+lists.Categoria.map(x=>option(x,x)).join('')+'</select></label><label>Lote<input id="nLot" value="'+esc(lot)+'"></label></div><p>Nascimento, mãe e pai podem ser completados depois.</p>'+btn('Cadastrar '+esc(id),'saveAnimal()','primary')+btn('Voltar','search()')+'<div id="idMsg" class="gold" role="alert"></div></div>'
 if(!code)$('nChip').focus()
}
function blankRow(s,a,extra){
 const r=Array(cols.length).fill(null)
 r[0]=rows[0][0];r[8]=a.id;r[4]=a.rfid||null;r[12]=s.date.split('-').reverse().join('/')
 for(const k of [42,59,21])if(s.filters[k]&&!/^Sem /.test(s.filters[k]))r[k]=s.filters[k]
 return Object.assign(r,extra)
}
function saveAnimal(){
 const s=sessions[0],id=key($('nId').value),chip=$('nChip').value.trim(),bad=tagProblem(id,-1)||(chip?chipProblem(chip,-1):'')
 if(bad)return idFail(esc(bad))
 const code=chip?chipKey(chip):null,owner=code&&lookup[code]
 if(code&&owner!==undefined)return idFail(esc('Este chip já está ligado ao '+rows[owner][8]+'. Abra a ficha dele para corrigir.'))
 const a={id,rfid:code},ficha=blankRow(s,a,{1:$('nSex').value,14:key($('nBreed').value)||null,13:$('nCat').value||null})
 if($('nLot').value.trim())ficha[59]=$('nLot').value.trim()
 if(!commitIdentity([newEvent(s,'novo',null,a,'Cadastrado no curral',{ficha})]))return
 const text='✓ '+id+' cadastrado'+(code?' com chip':' sem chip')
 if(identSession(s))work(text);else{openRow(lookup[key(id)]);$('feedback').textContent=text}
}
// Parto · a cria com brinco entra no rebanho ligada à mãe.
function calfEvent(s,mother,values){
 const tag='cria:'+(s.envio||s.start)+':'+key(mother[8]),id=key(values['Brinco da cria']),kept=(s.ident||[]).filter(e=>e.uid!==tag)
 const old=(s.ident||[]).find(e=>e.uid===tag)
 if(old&&key(old.depois.id)===id&&values['Condição']!=='Natimorta'){old.ficha[1]=key(values['Sexo da cria'])||null;return ''}
 if(old&&kept.some(e=>stateKey(e.antes||{})===stateKey(old.depois)))return 'Cria já identificada · conferir o brinco'
 if(old)s.ident=kept
 if(!id||values['Condição']==='Natimorta')return ''
 const bad=old&&lookup[id]!==undefined&&key(rows[lookup[id]][8])===key(old.depois.id)?'':tagProblem(id,-1)
 if(bad)return 'Conferir brinco da cria'
 const day=s.date.split('-').reverse().join('/'),a={id,rfid:null},e=newEvent(s,'novo',null,a,'Nascimento',{ficha:blankRow(s,a,{1:key(values['Sexo da cria'])||null,10:day,28:mother[8],14:mother[14],21:mother[21],42:null,59:null})})
 e.uid=tag;s.ident=(s.ident||[]).concat(e)
 return ''
}
function readEnter(input){
 const q=input.value
 if(dirty){$('feedback').textContent='Salve a ficha do '+rows[active][8]+' antes de ler outro animal.';return}
 // O bastão envia Enter. O campo fica selecionado para a próxima leitura substituir esta.
 if(page==='work'&&active!==null&&identSession(sessions[0])){focusIdent();return}
 if(isChip(q)){input.value=chipKey(q);input.select();if($('linkId'))$('linkId').focus()}
 else input.blur()
}
rebuild()
