// Cadastro do animal · o brinco visual é a identidade e o chip se liga a ele.
// Toda ficha aberta, no Curral ou na Central, permite atualizar. Cada mudança vira um evento e a base importada nunca é alterada.
var baseRows=rows,plan=null,farmPast=[],boxMsg='',boxBusy=false
var numberReasons=['Brinco visual caiu','Número ilegível','Renumeração da fazenda','Erro de digitação'],chipReasons=['Caiu ou perdido','Não lê mais','Danificado']
function chipKey(v){const t=key(v),d=t.replace(/[\s.\-]/g,'');return /^\d{15}$/.test(d)?d:t}
function isChip(v){return /^\d{15}$/.test(chipKey(v))}
function stateKey(a){return key(a.id)+'|'+chipKey(a.rfid)}
function identityPlan(base,events){
 const seen=new Set(),list=events.filter(e=>e&&e.uid&&!seen.has(e.uid)&&seen.add(e.uid)).sort((a,b)=>a.time.localeCompare(b.time)||a.uid.localeCompare(b.uid))
 const out=base.slice(),exact=new Map(),ids=new Map(),chips=new Map(),chains=[],status=new Map(),former=new Map(),moves=new Map(),trail=new Map()
 base.forEach((r,j)=>{exact.set(stateKey({id:r[8],rfid:r[4]}),j);ids.set(key(r[8]),j);if(r[4])chips.set(chipKey(r[4]),j)})
 for(const e of list){
  if(e.tipo==='dados')continue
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
  if(e.tipo==='dados')continue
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
  if((trail.get(j)||[]).some(x=>x.tipo!=='dados'&&x.time>e.time))status.set(e.uid,'resolvido')
 }
 const p={rows:out,events:list,status,former,moves,trail,ids,chips}
 for(const e of list)if(e.tipo==='dados'){
  const j=ids.get(key(currentIdentity(p,e.antes.id,e.antes.rfid,e.time).id))
  if(j===undefined){status.set(e.uid,'conflito');continue}
  const same=Object.entries(e.campos).every(([k,[,v]])=>String(out[j][k]??'')===String(v??''))
  if(!same){out[j]=out[j].slice();for(const [k,[,v]] of Object.entries(e.campos))out[j][k]=v}
  status.set(e.uid,same?'base':'novo')
  if(!trail.has(j))trail.set(j,[])
  trail.get(j).push(e)
 }
 // A cria continua apontando para a mãe que mudou de número.
 if(former.size)out.forEach((r,j)=>{
  const f=r[28]&&former.get(key(r[28]))
  if(f&&f.what==='número'&&!ids.has(key(r[28]))){out[j]=r.slice();out[j][28]=out[f.j][8]}
 })
 for(const a of trail.values())a.sort((x,y)=>x.time.localeCompare(y.time))
 return p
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
// Ficha em uso: rebanho do Curral ou fazenda aberta na Central.
function inDesk(){return typeof central!=='undefined'&&central}
function tagPlan(){return inDesk()?inspected.plan:plan}
function here(){return inDesk()?inspected.animals.indexOf(inspected.matches[inspected.focus]):active}
function seekBox(){return inDesk()?$('animalSearch'):$('q')}
function spot(){return inDesk()?$('herdList'):$('result')}
function who(){
 const s=sessions[0]
 if(!inDesk()&&s&&!s.end)return s.team
 return typeof profile!=='undefined'&&profile?.user?.email?.split('@')[0]||sessions.find(s=>s.team)?.team||'Consulta'
}
var registryOp='Cadastro',registryFields=[[2,'SISBOV'],[36,'ID secundário'],[38,'Nome'],[10,'Nascimento'],[1,'Sexo'],[14,'Raça'],[16,'Pelagem'],[28,'Brinco da mãe'],[27,'Pai']]
function isRegistry(s){return s.ops.length===1&&s.ops[0]===registryOp}
function trailFacts(p,j){
 return (p?.trail.get(j)||[]).slice().reverse().map(e=>fact(e.date.split('-').reverse().join('/')+' · '+e.motivo+(e.team?' · '+e.team:''),identText(e))).join('')
}
function identText(e){
 if(e.tipo==='novo')return 'Cadastro do '+e.depois.id+(e.depois.rfid?' · chip '+e.depois.rfid:' · sem chip')
 if(e.tipo==='numero')return 'Nº '+e.antes.id+' → '+e.depois.id
 if(e.tipo==='retirar')return 'Chip '+e.antes.rfid+' retirado do '+e.antes.id
 if(e.tipo==='dados')return e.antes.id+' · '+Object.entries(e.campos).map(([k,[a,b]])=>registryFields.find(f=>f[0]===+k)[1]+': '+(a||'vazio')+' → '+(b||'vazio')).join(' · ')
 return e.antes.rfid?'Chip '+e.antes.rfid+' → '+e.depois.rfid:'Chip '+e.depois.rfid+' ligado ao '+e.depois.id
}
function tagProblem(id,j){
 const p=tagPlan(),k=key(id),old=p.former.get(k),has=p.ids.get(k)
 if(!k)return 'Informe o número do brinco visual.'
 if(isChip(id))return 'Este é um número de chip. Informe o número do brinco visual.'
 if(k.length>20||['SN','S/N','SEM NÚMERO','-'].includes(k))return 'Confira o número do brinco visual.'
 if(has!==undefined&&has!==j)return 'O número '+k+' já é de outro animal ('+lotLabel(p.rows[has])+').'
 if(old&&old.j!==j)return 'O número '+k+' era do animal que hoje é '+p.rows[old.j][8]+'. Use outro para não misturar os históricos.'
 return ''
}
function chipProblem(v,j){
 const p=tagPlan(),d=String(v||'').replace(/\D/g,''),old=p.former.get(chipKey(v))
 if(!isChip(v))return d.length?'O chip tem 15 números. Foram lidos '+d.length+'.':'Leia ou digite o chip.'
 if(j>=0&&p.chips.get(chipKey(v))===j)return 'Este chip já está ligado a este animal.'
 if(old&&old.j!==j)return 'Este é um chip antigo do '+p.rows[old.j][8]+'. Use um chip novo.'
 return ''
}
function newEvent(tipo,antes,depois,motivo,extra,lag){
 const last=tagPlan().events.at(-1)?.time||'',now=new Date(Date.now()+(lag||0)).toISOString()
 // Relógio de outro aparelho adiantado não pode inverter a ordem das trocas.
 const time=now>last?now:new Date(Date.parse(last)+1+(lag||0)).toISOString()
 const s=sessions[0]
 return {uid:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12),tipo,antes,depois,motivo,time,date:!inDesk()&&s&&!s.end?s.date:localDay(),team:who(),...extra}
}
function registryPack(farm,base,events){
 const now=new Date().toISOString()
 return {envio:typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():'c'+Date.now().toString(36),base,farm,date:localDay(),team:who(),ops:[registryOp],filters:{},start:now,end:now,expected:0,records:[],ident:events}
}
// Curral: vai na sessão aberta ou em um pacote de cadastro ainda não enviado. Central: vai direto para a nuvem.
async function commitIdentity(events){
 if(boxBusy)return false
 if(!inDesk()){
  const next=JSON.parse(JSON.stringify(sessions)),open=next[0]&&!next[0].end
  const s=open?next[0]:next.find(t=>isRegistry(t)&&!t.lacre)
  if(s){
   s.ident=(s.ident||[]).concat(events)
   if(open)for(const e of events)if(e.tipo==='novo'&&inside(e.ficha,s.filters))s.expected++
  }else next.unshift(registryPack(rows[0][0],typeof activeBase!=='undefined'?activeBase:'',events))
  if(!put(next))return false
  rebuild();return true
 }
 const m=inspected,t=registryPack(m.h.fazenda,m.h.envio,events)
 boxBusy=true;idFail('Gravando…')
 try{await cloud('',{envio:t.envio,tipo:'sessao',fazenda:t.farm,dados:t})}
 catch{idFail('Não foi gravado. A Central precisa de internet para alterar o cadastro.');return false}
 finally{boxBusy=false}
 received=[t,...received]
 deskData('sessions',{result:received,stamp:new Date().toISOString()}).catch(()=>{})
 if(m!==inspected)return false
 syncIdentity();indexWeights(m);reproPanel()
 return true
}
// Bloco único de cadastro, igual em toda ficha.
function registryBox(j){
 const p=tagPlan(),r=p.rows[j],past=p.trail.get(j)||[],msg=boxMsg;boxMsg=''
 const line=(label,v,action,mode,none)=>'<div class="cadRow"><span>'+label+'</span><b class="'+(v?'':'dim')+'">'+esc(v||none)+'</b>'+btn(action,'registryGo(&quot;'+mode+'&quot;)','cadBtn')+'</div>'
 return '<div class="cad" id="cad">'+(msg?'<div class="notice ok">'+esc(msg)+'</div>':'')+line('Brinco visual',r[8],'Trocar','numero')+line('Chip eletrônico',r[4],r[4]?'Trocar':'Colocar','chip','Sem chip')+'<div id="cadEdit"></div>'+btn('Corrigir ou completar cadastro','registryGo(&quot;dados&quot;)','cadMore')+(past.length?'<details class="cadPast"><summary>Histórico do cadastro · '+past.length+'</summary>'+trailFacts(p,j)+'</details>':'')+'</div>'
}
function registryGo(mode){
 const p=tagPlan(),r=p.rows[here()],box=$('cadEdit')
 if(!r||!box)return
 const input=(id,label,extra)=>'<label>'+label+'<input id="'+id+'" autocomplete="off" '+(extra||'')+'></label>'
 const enter=fn=>'onkeydown="if(event.key===&quot;Enter&quot;){event.preventDefault();'+fn+'()}"'
 const reasons=list=>'<label>Motivo<select id="idReason">'+list.map(x=>option(x,x)).join('')+'</select></label>'
 let html=''
 if(mode==='chip')html=(r[4]?reasons(chipReasons):'')+(/^076/.test(chipKey(r[4]))?'<p class="sp">Se for chip oficial do SRBIPA, informe a troca também no sistema da ADEPARÁ.</p>':'')+input('idChip','Leia com o bastão ou digite os 15 números','inputmode="numeric" placeholder="076 000000000000" '+enter('saveChip'))+btn(r[4]?'Trocar pelo chip novo':'Ligar ao brinco '+esc(r[8]),'saveChip()','primary')+(r[4]?btn('O chip está no animal errado · só retirar','removeChip()'):'')
 if(mode==='numero')html=input('idNumber','Novo número do brinco visual','autocapitalize="characters" '+enter('saveNumber'))+reasons(numberReasons)+btn('Trocar o número','saveNumber()','primary')
 if(mode==='dados')html='<div class="grid">'+registryFields.map(([k,label])=>{
  const v=r[k]??''
  if(k===1)return '<label>'+label+'<select id="cad1">'+option('','Não informado',v)+option('FÊMEA','Fêmea',v)+option('MACHO','Macho',v)+'</select></label>'
  if(k===10)return '<label>'+label+'<input type="date" id="cad10" max="'+localDay()+'" value="'+esc(String(v).includes('/')?String(v).split('/').reverse().join('-'):v)+'"></label>'
  return '<label>'+label+'<input id="cad'+k+'" autocomplete="off" value="'+esc(v)+'" '+(k===2?'inputmode="numeric"':'autocapitalize="characters"')+'></label>'
 }).join('')+'</div>'+btn('Gravar cadastro','saveData()','primary')
 box.innerHTML=html?'<div class="cadForm">'+html+'<div id="idMsg" class="gold" role="alert"></div>'+btn('Cancelar','registryGo(&quot;&quot;)')+'</div>':''
 const el=$(mode==='chip'?'idChip':mode==='numero'?'idNumber':'none')
 if(el?.focus)el.focus()
}
function idFail(html){if($('idMsg'))$('idMsg').innerHTML=html;return false}
// Mostra a ficha atualizada sem mexer no lançamento que estiver em preenchimento.
function showUpdated(j,text,next){
 boxMsg='✓ '+text
 if(inDesk()){seekBox().value=tagPlan().rows[j][8];filterHerd();return}
 const same=active===j
 if(page==='work'&&same&&$('cardBox')){
  $('cardBox').innerHTML=animalCard(j,true);$('q').value=rows[j][8];return
 }
 openRow(j)
 // Na consulta, a busca fica pronta para o próximo animal.
 if(next&&page==='read'){$('q').focus();$('q').select?.()}
}
async function saveChip(){
 const p=tagPlan(),j=here(),r=p.rows[j],chip=$('idChip').value,bad=chipProblem(chip,j)
 if(bad)return idFail(esc(bad))
 const code=chipKey(chip),owner=p.chips.get(code)
 if(owner!==undefined)return idFail('<p>Este chip já está ligado ao '+esc(p.rows[owner][8])+' · '+esc(lotLabel(p.rows[owner]))+'.</p>'+btn('É deste animal · passar para o '+esc(r[8]),'moveChip(&quot;'+code+'&quot;)'))
 const why=r[4]?$('idReason').value:'Chip colocado'
 if(await commitIdentity([newEvent('chip',{id:r[8],rfid:r[4]||null},{id:r[8],rfid:code},why)]))showUpdated(j,'Chip '+code+' ligado ao brinco '+r[8],true)
}
async function moveChip(code){
 const p=tagPlan(),j=here(),r=p.rows[j],o=p.rows[p.chips.get(code)],why=r[4]?$('idReason').value:'Chip colocado'
 const a=newEvent('retirar',{id:o[8],rfid:o[4]},{id:o[8],rfid:null},'Estava no animal errado')
 const b=newEvent('chip',{id:r[8],rfid:r[4]||null},{id:r[8],rfid:code},why,{},5)
 if(await commitIdentity([a,b]))showUpdated(j,'Chip passou do '+o[8]+' para o '+r[8],true)
}
async function saveNumber(){
 const p=tagPlan(),j=here(),r=p.rows[j],id=key($('idNumber').value),bad=id===key(r[8])?'Este já é o número atual.':tagProblem(id,j)
 if(bad)return idFail(esc(bad))
 if(await commitIdentity([newEvent('numero',{id:r[8],rfid:r[4]||null},{id,rfid:r[4]||null},$('idReason').value)]))showUpdated(j,'Nº '+r[8]+' agora é '+id)
}
async function removeChip(){
 const j=here(),r=tagPlan().rows[j]
 if(await commitIdentity([newEvent('retirar',{id:r[8],rfid:r[4]},{id:r[8],rfid:null},'Estava no animal errado')]))showUpdated(j,'Chip retirado do '+r[8])
}
async function saveData(){
 const j=here(),r=tagPlan().rows[j],campos={}
 for(const [k] of registryFields){
  let v=$('cad'+k).value.trim();const old=r[k]??''
  if(k===10&&v){if(v>localDay())return idFail('A data de nascimento está no futuro.');v=v.split('-').reverse().join('/')}
  if(k===2&&v){if(!isChip(v))return idFail('O SISBOV tem 15 números.');v=chipKey(v)}
  if([14,28,36].includes(k))v=key(v)
  if(k===28&&v&&v===key(r[8]))return idFail('A mãe não pode ser o próprio animal.')
  const before=k===10?String(old).includes('-')?String(old).split('-').reverse().join('/'):String(old):String(old)
  if(v!==before)campos[k]=[old===''?null:old,v||null]
 }
 if(!Object.keys(campos).length)return idFail('Nenhum dado foi alterado.')
 const a={id:r[8],rfid:r[4]||null}
 if(await commitIdentity([newEvent('dados',a,a,'Cadastro atualizado',{campos})]))showUpdated(j,'Cadastro do '+r[8]+' atualizado')
}
// Leitura sem animal correspondente.
function unknownBox(q){
 const p=tagPlan(),code=chipKey(q),old=p.former.get(isChip(q)?code:key(q))
 if(old)return '<div class="panel"><h3>'+(old.what==='chip'?'Chip antigo':'Número antigo')+'</h3><p>'+esc(q)+' foi do animal que hoje é <b>'+esc(p.rows[old.j][8])+'</b>. Trocado em '+esc(old.e.date.split('-').reverse().join('/'))+' · '+esc(old.e.motivo)+'.</p>'+btn('Abrir '+esc(p.rows[old.j][8]),'openRow('+old.j+')','primary')+'</div>'
 if(/^[\d\s.\-]{9,}$/.test(q)&&!isChip(q))return '<div class="panel"><h3>Leitura incompleta</h3><p>O chip tem 15 números. Foram lidos '+q.replace(/\D/g,'').length+'.</p></div>'
 if(isChip(q))return '<div class="panel"><h3>Chip sem animal</h3><p>'+esc(code)+' ainda não está ligado a nenhum brinco.</p><label>Qual é o brinco visual deste animal?<input id="linkId" autocomplete="off" autocapitalize="characters" onkeydown="if(event.key===&quot;Enter&quot;){event.preventDefault();linkTo(&quot;'+code+'&quot;)}"></label>'+btn('Ligar a este brinco','linkTo(&quot;'+code+'&quot;)','primary')+'<div id="idMsg" class="gold" role="alert"></div></div>'
 return '<div class="panel"><h3>Brinco '+esc(key(q))+' não encontrado</h3><p>Confira o número antes de continuar.</p>'+btn('Animal já cadastrado que mudou de número','renameFrom()')+btn('Cadastrar animal novo','newAnimal()','primary')+'<div id="idMsg" class="gold" role="alert"></div></div>'
}
async function linkTo(code){
 const p=tagPlan(),id=key($('linkId').value),j=p.ids.get(id)
 if(!id||isChip(id))return idFail('Informe o número do brinco visual.')
 if(j===undefined){
  const old=p.former.get(id)
  if(old)return idFail(esc('O número '+id+' hoje é '+p.rows[old.j][8]+'.'))
  return idFail('<p>O brinco '+esc(id)+' não está no rebanho.</p>'+btn('Cadastrar animal novo com este chip','newAnimal(&quot;'+code+'&quot;)'))
 }
 const r=p.rows[j]
 if(r[4]&&!$('idReason'))return idFail('<p>O '+esc(r[8])+' já tem o chip '+esc(r[4])+'. Se ele caiu, escolha o motivo e confirme.</p><label>Motivo<select id="idReason">'+chipReasons.map(x=>option(x,x)).join('')+'</select></label>'+btn('Trocar pelo chip lido','linkTo(&quot;'+code+'&quot;)','primary'))
 const why=r[4]?$('idReason').value:'Chip colocado'
 if(await commitIdentity([newEvent('chip',{id:r[8],rfid:r[4]||null},{id:r[8],rfid:code},why)]))showUpdated(j,'Chip '+code+' ligado ao brinco '+r[8],true)
}
function renameFrom(){
 const id=key(seekBox().value),bad=tagProblem(id,-1)
 if(bad)return idFail(esc(bad))
 spot().innerHTML='<div class="panel"><h3>Novo número · '+esc(id)+'</h3><label>Número antigo ou chip do animal<input id="oldId" autocomplete="off" autocapitalize="characters"></label><label>Motivo<select id="idReason">'+numberReasons.map(x=>option(x,x)).join('')+'</select></label>'+btn('Trocar para '+esc(id),'saveRename(&quot;'+esc(id)+'&quot;)','primary')+btn('Voltar',inDesk()?'searchHerd()':'search()')+'<div id="idMsg" class="gold" role="alert"></div></div>'
 $('oldId').focus()
}
async function saveRename(id){
 const p=tagPlan(),q=$('oldId').value,j=isChip(q)?p.chips.get(chipKey(q)):p.ids.get(key(q)),r=p.rows[j]
 if(!r)return idFail('Não encontrei esse número nem esse chip.')
 if(await commitIdentity([newEvent('numero',{id:r[8],rfid:r[4]||null},{id,rfid:r[4]||null},$('idReason').value)]))showUpdated(j,'Nº '+r[8]+' agora é '+id)
}
function groupFilters(){const s=sessions[0];return !inDesk()&&s&&!s.end?s.filters:{}}
function newAnimal(code){
 const id=code?key($('linkId').value):key(seekBox().value),bad=tagProblem(id,-1)
 if(bad)return idFail(esc(bad))
 const all=tagPlan().rows,f=groupFilters(),s=sessions[0],race={},plain=v=>v&&!/^(Sem |Não informado)/.test(v)?v:''
 const breeds=[...new Set(all.map(r=>r[14]).filter(Boolean))].sort()
 all.filter(r=>inside(r,f)).forEach(r=>{if(r[14])race[r[14]]=(race[r[14]]||0)+1})
 const common=Object.entries(race).sort((a,b)=>b[1]-a[1])[0]?.[0]||'',lot=plain(f[59]||!inDesk()&&s&&!s.end&&s.defaults?.['Lote IATF'])
 spot().innerHTML='<div class="panel" id="newBox"><small class="gold">Animal novo</small><h2>'+esc(id)+'</h2><input type="hidden" id="nId" value="'+esc(id)+'"><label>Chip eletrônico · opcional<input id="nChip" inputmode="numeric" autocomplete="off" value="'+esc(code||'')+'" placeholder="Leia com o bastão" onkeydown="if(event.key===&quot;Enter&quot;)event.preventDefault()"></label><div class="grid"><label>Sexo<select id="nSex">'+option('FÊMEA','Fêmea','FÊMEA')+option('MACHO','Macho')+'</select></label><label>Raça<input id="nBreed" list="nBreeds" value="'+esc(common)+'"><datalist id="nBreeds">'+breeds.map(b=>option(b,b)).join('')+'</datalist></label><label>Categoria<select id="nCat">'+option('','Completar depois','')+lists.Categoria.map(x=>option(x,x)).join('')+'</select></label><label>Lote<input id="nLot" value="'+esc(lot||'')+'"></label></div><p>Nascimento, mãe e pai podem ser completados depois, na ficha.</p>'+btn('Cadastrar '+esc(id),'saveAnimal()','primary')+btn('Voltar',inDesk()?'searchHerd()':'search()')+'<div id="idMsg" class="gold" role="alert"></div></div>'
 if(!code)$('nChip').focus()
}
function blankRow(date,a,extra){
 const r=Array(cols.length).fill(null),f=groupFilters()
 r[0]=tagPlan().rows[0][0];r[8]=a.id;r[4]=a.rfid||null;r[12]=date.split('-').reverse().join('/')
 for(const k of [42,59,21])if(f[k]&&!/^Sem /.test(f[k]))r[k]=f[k]
 return Object.assign(r,extra)
}
async function saveAnimal(){
 const id=key($('nId').value),chip=$('nChip').value.trim(),bad=tagProblem(id,-1)||(chip?chipProblem(chip,-1):'')
 if(bad)return idFail(esc(bad))
 const code=chip?chipKey(chip):null,owner=code?tagPlan().chips.get(code):undefined
 if(owner!==undefined)return idFail(esc('Este chip já está ligado ao '+tagPlan().rows[owner][8]+'. Abra a ficha dele para corrigir.'))
 const a={id,rfid:code},ficha=blankRow(localDay(),a,{1:$('nSex').value,14:key($('nBreed').value)||null,13:$('nCat').value||null})
 if($('nLot').value.trim())ficha[59]=$('nLot').value.trim()
 if(await commitIdentity([newEvent('novo',null,a,'Animal cadastrado',{ficha})]))showUpdated(tagPlan().ids.get(id),id+' cadastrado'+(code?' com chip':' sem chip'))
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
 const day=s.date.split('-').reverse().join('/'),a={id,rfid:null},e=newEvent('novo',null,a,'Nascimento',{ficha:blankRow(s.date,a,{1:key(values['Sexo da cria'])||null,10:day,28:mother[8],14:mother[14],21:mother[21],42:null,59:null})})
 e.uid=tag;s.ident=(s.ident||[]).concat(e)
 return ''
}
function readEnter(input){
 const q=input.value
 if(dirty){$('feedback').textContent='Salve a ficha do '+rows[active][8]+' antes de ler outro animal.';return}
 // O bastão envia Enter. O campo fica selecionado para a próxima leitura substituir esta.
 if(isChip(q)){input.value=chipKey(q);input.select();if($('linkId'))$('linkId').focus()}
 else input.blur()
}
rebuild()
