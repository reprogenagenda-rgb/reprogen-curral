// Cadastro do animal · o brinco visual é a identidade e o chip se liga a ele.
// Toda ficha aberta, no Curral ou na Central, permite atualizar. Cada mudança vira um evento e a base importada nunca é alterada.
var baseRows=rows,plan=null,farmPast=[],boxMsg='',boxBusy=false
var numberReasons=['Brinco visual caiu','Número ilegível','Renumeração da fazenda','Erro de digitação'],wrongChip='Estava no animal errado',chipReasons=['Caiu ou perdido','Não lê mais','Danificado',wrongChip],goneReasons=['Caiu, ainda sem chip novo',wrongChip]
// Apresentação somente: conserva cada algarismo e distingue ausência de dado histórico.
function chipText(v){return v===undefined?'Chip não informado no registro':v==null||v===''?'Sem chip cadastrado':String(v)}
function chipLine(v){return '<small class="idChip">'+esc(chipText(v))+'</small>'}
function animalIdentity(id,chip){return '<span class="animalIdentity"><b class="idVisual">'+esc(showName(id))+'</b>'+chipLine(chip)+'</span>'}
function recordIdentity(z){return animalIdentity(nowOf(z).id,z.rfid===undefined?undefined:nowOf(z).rfid)}
function chipKey(v){const t=key(v),d=t.replace(/[\s.\-]/g,'');return /^\d{15}$/.test(d)?d:t}
function isChip(v){return /^\d{15}$/.test(chipKey(v))}
function stateKey(a){return key(a.id)+'|'+chipKey(a.rfid)}
// Cria sem brinco · entra no rebanho com o código da mãe e do dia (mãe-ano-mês-dia) até receber o número dela.
var noTag=/-\d{4}-\d\d-\d\d(-\d)?$/,tagWhy='Brinco colocado',calfDays=240
function untagged(id){return noTag.test(key(id))}
function damOf(id){return key(id).replace(noTag,'')}
function calfName(id,dam){const n=key(id).match(/-\d{4}-\d\d-\d\d-(\d)$/)?.[1];return 'Cria '+(n?n+' ':'')+'da '+dam}
function nameAt(r){return untagged(r[8])?calfName(r[8],r[28]||damOf(r[8])):String(r[8]??'')}
function showName(id){
 if(!untagged(id))return String(id??'')
 const p=inDesk()?inspected?.plan:plan,j=p?.ids.get(key(id))
 return j===undefined?calfName(id,damOf(id)):nameAt(p.rows[j])
}
function seekId(r){return untagged(r[8])?key(r[28]||damOf(r[8])):key(r[8])}
function dayOf(v){return Date.parse(damDate(v)+'T12:00:00Z')/864e5}
// Crias vivas da vaca: as sem brinco e as nascidas até a desmama.
function calvesOf(j,day){
 const p=tagPlan(),id=key(p.rows[j]?.[8]),now=dayOf(day||localDay());if(!id)return []
 return p.rows.flatMap((r,i)=>{
  if(i===j||!r[28]||key(r[28])!==id||!alive(r))return []
  const d=now-dayOf(r[10]);return d>=0&&d<=calfDays||untagged(r[8])&&!(d<0)?[i]:[]
 })
}
function calfSex(r){return ({MACHO:'macho','FÊMEA':'fêmea'})[key(r[1])]||''}
function calfAge(r,day){const d=dayOf(day||localDay())-dayOf(r[10]);return d>=0&&d<60?d===0?'nasceu hoje':d+(d===1?' dia':' dias'):ageText(r[10])}
function calfText(r,day){const t=[calfSex(r),calfAge(r,day),untagged(r[8])?'sem brinco':'brinco '+r[8]].filter(Boolean).join(', ');return t[0].toUpperCase()+t.slice(1)}
function identityPlan(base,events){
 const seen=new Set(),list=events.filter(e=>e&&e.uid&&!seen.has(e.uid)&&seen.add(e.uid)).sort((a,b)=>a.time.localeCompare(b.time)||a.uid.localeCompare(b.uid))
 const out=base.slice(),exact=new Map(),ids=new Map(),chips=new Map(),chains=[],status=new Map(),former=new Map(),moves=new Map(),trail=new Map(),taken=new Set()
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
  if(c.row>=0)taken.add(c.row)
 }
 // Cria lançada sem brinco que chegou numa base nova já com o número: mesma mãe, sexo compatível e nascimento próximo.
 // Só junta quando há tantas crias esperando quantas na lista. Gêmeas do mesmo sexo se separam pelo peso ao nascer e, sem ele, pela ordem.
 const waiting=chains.filter(c=>c.row<0&&c.events[0].tipo==='novo'&&untagged(c.states.at(-1).id)&&c.events[0].ficha)
 if(waiting.length){
  const byDam=new Map(),code=c=>key(c.events[0].depois.id),card=c=>c.events[0].ficha,fused=new Map()
  base.forEach((r,j)=>{const k=key(r[28]);if(k)byDam.has(k)?byDam.get(k).push(j):byDam.set(k,[j])})
  const mate=(x,y)=>!x||!y||key(x)===key(y),fits=(c,j)=>{const f=card(c),r=base[j],end=c.states.at(-1);return !taken.has(j)&&Math.abs(dayOf(r[10])-dayOf(f[10]))<=7&&mate(f[1],r[1])&&(!end.rfid||!r[4]||chipKey(end.rfid)===chipKey(r[4]))}
  for(const c of waiting){
   if(!fused.has(code(c))){
    const dam=key(card(c)[28]),mine=(byDam.get(dam)||[]).filter(j=>fits(c,j))
    const rivals=[...new Map(waiting.filter(o=>!fused.has(code(o))&&key(card(o)[28])===dam&&mine.some(j=>fits(o,j))).map(o=>[code(o),o])).values()].sort((x,y)=>code(x)<code(y)?-1:1)
    if(!mine.length||mine.length!==rivals.length)continue
    const kg=card(c)[49],same=kg?mine.filter(j=>Number(base[j][49])===Number(kg)):[]
    fused.set(code(c),same.length===1?same[0]:mine.sort((x,y)=>key(base[x][8])<key(base[y][8])?-1:1)[rivals.findIndex(o=>code(o)===code(c))])
   }
   c.row=fused.get(code(c));c.start=c.states.length-1;taken.add(c.row)
   moves.set(code(c),[{antes:{id:code(c),rfid:null},depois:{id:base[c.row][8],rfid:base[c.row][4]||null},time:c.events[0].time,sempre:true}])
  }
 }
 for(const c of chains){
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
   if(e.tipo==='novo'){c.row=out.length;out.push(loteNoManejo(e.ficha));ids.set(key(e.depois.id),c.row);if(e.depois.rfid)chips.set(chipKey(e.depois.rfid),c.row)}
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
  const e=(p.moves.get(key(a.id))||[]).find(e=>(e.sempre||e.time>time)&&(!a.rfid||!e.antes.rfid||chipKey(a.rfid)===chipKey(e.antes.rfid)))
  if(!e)break
  a=e.depois;if(!e.sempre)time=e.time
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
 gone=exitsOf(plan,cycles().filter(t=>t.farm===rows[0]?.[0]))
 rows.forEach((r,j)=>{
  lookup[key(r[8])]=j;if(r[4])lookup[chipKey(r[4])]=j
  if(!gone.has(j))Object.keys(catalog).forEach(k=>{const name=value(r,k),c=counts[k]||(counts[k]=Object.create(null));c[name]=(c[name]||0)+1})
 })
}
// Saída do rebanho: nasce do lançamento de Morte ou Venda. O cadastro e o histórico ficam.
var gone=new Map(),backWord='Voltou ao rebanho'
function exitsOf(p,list){
 const out=new Map(),at=(t,z)=>z.time||t.end||t.date
 for(const t of list)for(const z of t.records||[]){
  const tipo=!t.ops?'':t.ops.includes('Morte')?'Morte':isSold(t,z)?'Venda':'';if(!tipo)continue
  const j=p.ids.get(key(z.id));if(j===undefined)continue
  const r=p.rows[j],v=z.values||{},old=out.get(j),time=at(t,z)
  if(z.rfid&&r[4]&&chipKey(z.rfid)!==chipKey(r[4])||old&&old.time>time)continue
  out.set(j,{tipo,date:t.date,time,envio:t.envio,info:(tipo==='Morte'?[v['Causa da morte']]:[v['Destino da venda'],v.Comprador,v['Peso (kg)']&&v['Peso (kg)']+' kg',money(saleValue(v))]).filter(Boolean).join(' · ')})
 }
 for(const [j,g] of [...out])if((p.trail.get(j)||[]).some(e=>e.motivo===backWord&&e.time>g.time))out.delete(j)
 return out
}
function goneOf(r){const p=tagPlan(),j=p?.ids.get(key(r[8]));return j===undefined?undefined:(inDesk()?inspected.gone:gone)?.get(j)}
function alive(r){return !goneOf(r)}
function goneText(g){return (g.tipo==='Morte'?'Morte em ':'Vendido em ')+g.date.split('-').reverse().join('/')}
function goneBox(j){
 const g=goneOf(tagPlan().rows[j])
 return g?'<div class="notice"><b>'+esc(goneText(g))+'</b>'+(g.info?'<br>'+esc(g.info):'')+'</div>'+btn('Foi engano. Voltar ao rebanho','bringBack('+j+')','sp')+'<div id="idMsg" class="gold" role="alert"></div>':''
}
async function bringBack(j){
 const r=tagPlan().rows[j],now={id:r[8],rfid:r[4]||null}
 if(!confirm('O '+r[8]+' volta a contar no rebanho?'))return
 if(await commitIdentity([newEvent('dados',now,now,backWord,{campos:{}})]))showUpdated(j,'O '+r[8]+' voltou ao rebanho')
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
var registryOp='Cadastro',registryFields=[[36,'ID secundário'],[2,'SISBOV'],[38,'Nome'],[1,'Sexo'],[14,'Raça'],[13,'Tipo ou categoria'],[10,'Nascimento'],[16,'Pelagem'],[28,'Brinco da mãe'],[27,'Pai'],[59,'Lote'],[69,'Último parto']]
function fieldLabel(k){return registryFields.find(f=>f[0]===k)?.[1]||({42:'Lote reprodutivo',21:'Local'})[k]||cols[k]}
function isRegistry(s){return s.ops.length===1&&s.ops[0]===registryOp}
function trailFacts(p,j){
 return (p?.trail.get(j)||[]).slice().reverse().map(e=>fact(e.date.split('-').reverse().join('/')+' · '+e.motivo+(e.team?' · '+e.team:''),identText(e))).join('')
}
function identText(e){
 if(e.tipo==='novo'&&untagged(e.depois.id))return 'Nascimento · '+showName(e.depois.id).toLowerCase()+', sem brinco'
 if(e.tipo==='novo')return 'Cadastro do '+e.depois.id+(e.depois.rfid?' · chip '+e.depois.rfid:' · sem chip')
 if(e.tipo==='numero')return (untagged(e.antes.id)?showName(e.antes.id):'Nº '+e.antes.id)+' → '+e.depois.id
 if(e.tipo==='retirar')return 'Chip '+e.antes.rfid+' retirado do '+e.antes.id
 if(e.motivo===backWord)return e.antes.id+' conta de novo no rebanho'
 if(e.tipo==='dados')return e.antes.id+' · '+Object.entries(e.campos).filter(([k])=>+k!==42||!(59 in e.campos)).map(([k,[a,b]])=>fieldLabel(+k)+': '+(a||'vazio')+' → '+(b||'vazio')).join(' · ')
 if(!e.depois.rfid)return 'Chip '+e.antes.rfid+' perdido · '+e.antes.id+' sem chip'
 return e.antes.rfid?'Chip '+e.antes.rfid+' → '+e.depois.rfid:'Chip '+e.depois.rfid+(untagged(e.depois.id)?' ligado à '+showName(e.depois.id).toLowerCase():' ligado ao '+e.depois.id)
}
function tagProblem(id,j){
 const p=tagPlan(),k=key(id),old=p.former.get(k),has=p.ids.get(k)
 if(!k)return 'Informe o número do brinco visual.'
 if(isChip(id))return 'Este é um número de chip. Informe o número do brinco visual.'
 if(k.length>20&&!untagged(k)||['SN','S/N','SEM NÚMERO','-'].includes(k))return 'Confira o número do brinco visual.'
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
 // Relógio de outro aparelho adiantado não pode inverter a ordem das trocas.
 const last=Date.parse(tagPlan().events.at(-1)?.time||'')||0,time=new Date(Math.max(Date.now(),last+1)+(lag||0)).toISOString()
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
  }else next.unshift(registryPack(rows[0][0],typeof activeBase!=='undefined'?activeBase:'',events))
  const size=()=>rows.filter(r=>inGroup(r,sessions[0])&&alive(r)).length,had=open?size():0
  if(!put(next))return false
  rebuild()
  // Animal novo ou mudança de lote altera quantos são esperados no manejo aberto.
  const diff=open?size()-had:0
  if(diff){const again=JSON.parse(JSON.stringify(sessions));again[0].expected+=diff;put(again)}
  return true
 }
 const m=inspected,t=registryPack(m.h.fazenda,m.h.envio,events)
 boxBusy=true;idFail('Gravando…');if($('edSave'))$('edSave').disabled=true
 try{await cloud('',{envio:t.envio,tipo:'sessao',fazenda:t.farm,dados:t})}
 catch{idFail('Não foi gravado. A Central precisa de internet para alterar o cadastro.');return false}
 finally{boxBusy=false}
 received=[t,...received]
 deskData('sessions',{result:received,stamp:new Date().toISOString()}).catch(()=>{})
 if(m!==inspected)return false
 syncIdentity();indexWeights(m);reproPanel()
 return true
}
function editButton(j){return btn(icon('edit')+' Editar cadastro','openEditor('+j+')','edBtn')}
function flash(){const m=boxMsg;boxMsg='';return m?'<div class="notice ok">'+esc(m)+'</div>':''}
function pastBox(j){
 const p=tagPlan(),n=(p.trail.get(j)||[]).length
 return n?'<details class="cadPast"><summary>Histórico do cadastro · '+n+'</summary>'+trailFacts(p,j)+'</details>':''
}
function ageText(v){
 const s=String(v||''),d=new Date((s.includes('/')?s.split('/').reverse().join('-'):s)+'T12:00:00'),n=new Date()
 if(!v||isNaN(d))return ''
 const m=(n.getFullYear()-d.getFullYear())*12+n.getMonth()-d.getMonth()-(n.getDate()<d.getDate()?1:0)
 return m<0?'':m<24?m+(m===1?' mês':' meses'):Math.floor(m/12)+' anos'+(m%12?' e '+m%12+(m%12===1?' mês':' meses'):'')
}
// Se alguém corrigir a data assumida, a marca de estimada deixa de valer.
function idadeDe(r){const t=ageText(r[10]);return t&&r[45]===estimado&&/^(\d{4}-\d\d-01|01\/)/.test(r[10])?t+' (estimada)':t}
// Resumo da ficha na consulta. A mãe abre com um toque.
function glance(j){
 const p=tagPlan(),r=p.rows[j],dam=r[28]?p.ids.get(key(r[28])):undefined,calves=p.rows.filter(x=>x[28]&&key(x[28])===key(r[8])&&alive(x)).length
 const tile=(a,b,cls)=>'<div class="tile '+(cls||'')+'"><small>'+a+'</small><b>'+b+'</b></div>'
 return '<div class="glance">'+tile('Chip eletrônico',esc(r[4]||'Sem chip'),'wide'+(r[4]?' on':''))+tile('Idade',esc(idadeDe(r)||'Não informada'))+tile('Último peso',r[51]?esc(r[51])+' kg':'—')+
 (dam===undefined?tile('Mãe',esc(r[28]||'Não informada')):btn('<small>Mãe</small><b>'+esc(r[28])+' ›</b>','openRow('+dam+')','tile'))+tile('Crias no rebanho',String(calves))+'</div>'
}
// Editar cadastro · uma tela só para número, chip e demais dados.
var ed=null
function damDate(v){const s=String(v??'');return s.includes('/')?s.split('/').reverse().join('-'):s}
function edValues(){
 const v={}
 for(const k of ed.keys){let x=$('ed'+k).value.trim();if([8,14,28,36].includes(k))x=key(x);if([2,4].includes(k)&&x)x=chipKey(x);if([10,69].includes(k)&&x)x=x.split('-').reverse().join('/');v[k]=x}
 return v
}
// Compara a tela com a ficha e devolve erros, mudanças e os eventos a gravar.
function editPlan(j,v,opt={}){
 const p=tagPlan(),r=j<0?[]:p.rows[j],errors={},campos={},changed=[],was=k=>k===10||k===69?damDate(r[k]).split('-').reverse().join('/'):k===59&&j>=0?homeLot(r,59):String(r[k]??'')
 const newId=key(v[8])||(j>=0&&untagged(r[8])?key(r[8]):''),chip=v[4]||'',oldChip=r[4]||null
 if(j<0||newId!==key(r[8])){const bad=tagProblem(newId,j);if(bad)errors[8]=bad;changed.push(8)}
 let owner
 if(chipKey(chip)!==chipKey(oldChip)){
  changed.push(4)
  if(chip){const bad=chipProblem(chip,j);if(bad)errors[4]=bad;else{owner=p.chips.get(chipKey(chip));if(owner!==undefined&&opt.transfer!==chipKey(chip))errors[4]='Este chip está ligado ao '+p.rows[owner][8]+' · '+lotLabel(p.rows[owner])+'.'}}
 }
 for(const [k,label] of registryFields)if(k in v&&v[k]!==was(k)){changed.push(k);campos[k]=[was(k)||null,v[k]||null]}
 if(campos[59])Object.assign(campos,lotFields(r.length?r:Array(cols.length).fill(null),59,v[59]))
 if(v[10]&&damDate(v[10])>localDay())errors[10]='A data está no futuro.'
 if(v[69]&&damDate(v[69])>localDay())errors[69]='A data está no futuro.'
 if(v[2]&&!isChip(v[2]))errors[2]='O SISBOV tem 15 números.'
 if(v[28]&&v[28]===newId)errors[28]='A mãe não pode ser o próprio animal.'
 function events(){
  const list=[],add=(...a)=>list.push(newEvent(...a,{},list.length*5)),code=chip?chipKey(chip):null
  if(owner!==undefined){const o=p.rows[owner];add('retirar',{id:o[8],rfid:o[4]},{id:o[8],rfid:null},wrongChip)}
  if(j<0){
   const ficha=blankRow(localDay(),{id:newId,rfid:code},Object.fromEntries(Object.entries(campos).map(([k,x])=>[k,x[1]])))
   list.push(newEvent('novo',null,{id:newId,rfid:code},'Animal cadastrado',{ficha},list.length*5));return list
  }
  let now={id:r[8],rfid:oldChip}
  if(changed.includes(8)){add('numero',now,{id:newId,rfid:now.rfid},untagged(r[8])?tagWhy:opt.why8||numberReasons[0]);now={id:newId,rfid:now.rfid}}
  if(changed.includes(4)){
   const why=opt.why4||chipReasons[0]
   if(now.rfid&&why===wrongChip){add('retirar',now,{id:now.id,rfid:null},why);now={id:now.id,rfid:null}}
   if(code||now.rfid){add('chip',now,{id:now.id,rfid:code},now.rfid?why:'Chip colocado');now={id:now.id,rfid:code}}
  }
  if(Object.keys(campos).length)list.push(newEvent('dados',now,now,'Cadastro atualizado',{campos},list.length*5))
  return list
 }
 return {errors,changed,owner,events}
}
function openEditor(j,preset={}){
 const p=tagPlan(),fresh=j<0,f=groupFilters(),s=sessions[0],plain=v=>v&&!/^(Sem |Não informado)/.test(v)?v:'',box=$('cadDialog')
 const r=fresh?Array(cols.length).fill(null):p.rows[j],shown=r.slice()
 if(fresh){
  const race={};p.rows.filter(x=>inside(x,f)).forEach(x=>{if(x[14])race[x[14]]=(race[x[14]]||0)+1})
  shown[1]='FÊMEA';shown[14]=Object.entries(race).sort((a,b)=>b[1]-a[1])[0]?.[0]||'';shown[59]=plain(f[59]||!inDesk()&&s&&!s.end&&s.defaults?.['Lote IATF'])||''
 }
 const calf=!fresh&&untagged(r[8]);if(calf)shown[8]=''
 if(preset.id)shown[8]=preset.id
 if(preset.rfid)shown[4]=preset.rfid
 if(!fresh)shown[59]=homeLot(r,59)
 const cow=!fresh&&key(shown[1])!=='MACHO'
 ed={j,keys:[8,4,...registryFields.map(x=>x[0]).filter(k=>k!==69||cow)],transfer:null}
 const uniq=k=>[...new Set(p.rows.map(x=>x[k]).filter(Boolean))].sort((a,b)=>String(a).localeCompare(String(b),'pt-BR',{numeric:true}))
 const why=(k,list)=>'<div id="edWhy'+k+'" hidden><label>Motivo da troca<select id="edReason'+k+'">'+list.map(x=>option(x,x)).join('')+'</select></label></div>'
 const field=(k,extra='')=>{
  const label=k===8?'Brinco visual':k===4?'Chip eletrônico':registryFields.find(x=>x[0]===k)[1],v=shown[k]??''
  let input='<input id="ed'+k+'" autocomplete="off" '+(k===4||k===2?'inputmode="numeric"':'autocapitalize="characters"')+' value="'+esc(v)+'" '+extra+'>'
  if(k===1)input='<select id="ed1">'+option('','Não informado',v)+option('FÊMEA','Fêmea',v)+option('MACHO','Macho',v)+'</select>'
  if(k===10||k===69)input='<input type="date" id="ed'+k+'" max="'+localDay()+'" value="'+esc(damDate(v))+'">'
  if(k===13)input='<select id="ed13">'+option('','Não informada',v)+[...new Set([v,...tagPlan().rows.map(x=>x[13]),...(baseHasCategory()?lists.Categoria:[])].filter(Boolean))].map(x=>option(x,x,v)).join('')+'</select>'
  if([14,59].includes(k))input='<input id="ed'+k+'" autocomplete="off" list="edl'+k+'" value="'+esc(v)+'"><datalist id="edl'+k+'">'+uniq(k).map(x=>option(x,x)).join('')+'</datalist>'
  return '<div class="edF" id="edF'+k+'"><label>'+label+input+'</label><small class="was" id="edWas'+k+'"></small><div class="edMsg" id="edMsg'+k+'" role="status"></div></div>'
 }
 const group=(title,html)=>'<section><h3>'+title+'</h3>'+html+'</section>'
 box.innerHTML='<form id="edForm" onsubmit="event.preventDefault()" oninput="idFail(&quot;&quot;);checkEditor()" onchange="checkEditor()"><div class="edHead"><div><small class="gold">'+(fresh?'Animal novo':'Editar cadastro')+'</small><h2 class="idVisual">'+esc(calf?nameAt(r):shown[8]||'')+'</h2>'+(fresh?'':chipLine(shown[4]))+'</div>'+'<button type="button" class="edClose" aria-label="Fechar" onclick="closeEditor()">×</button>'+'</div><div class="edBody">'+
 group('Identificação',(calf?'<p class="edHint">Identificação automática: '+esc(r[8])+'. Quando o brinco for colocado, escreva o número aqui. O histórico continua.</p>':'')+field(8,calf?'placeholder="Ainda sem brinco"':'')+why(8,numberReasons)+field(4,'placeholder="Aproxime o bastão ou digite" onkeydown="chipEnter(event)"')+why(4,chipReasons)+'<p class="edHint">'+icon('scan')+' O bastão preenche o chip sozinho com esta tela aberta.</p><div class="grid">'+field(36)+field(2)+'</div>')+
 group('Dados do animal','<div class="grid">'+[38,1,14,13,10,16].map(k=>field(k)).join('')+'</div>')+
 group('Origem','<div class="grid">'+field(28)+field(27)+field(59)+'</div>')+(cow?group('Reprodução','<div class="grid">'+field(69)+'</div>'):'')+
 '</div><div class="edFoot"><div id="idMsg" class="gold" role="alert"></div><button type="button" id="edSave" class="primary" onclick="saveEditor()">Salvar</button></div></form>'
 if(!box.open)box.showModal?.()
 box.oncancel=e=>{e.preventDefault();closeEditor()}
 if(preset.go)$('edF'+preset.go)?.scrollIntoView?.({block:'center'})
 checkEditor()
}
// Leitura do bastão com o cursor fora de um campo cai direto no chip.
function catchReader(e){
 if(!ed||!/^\d$/.test(e.key)||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))return
 $('ed4').focus();$('ed4').select()
}
if(typeof document!=='undefined')document.addEventListener?.('keydown',catchReader)
function chipEnter(e){
 if(e.key!=='Enter')return
 e.preventDefault();const el=$('ed4');if(isChip(el.value))el.value=chipKey(el.value)
 checkEditor();el.blur()
}
function editorState(){
 return editPlan(ed.j,edValues(),{why8:$('edReason8').value,why4:$('edReason4').value,transfer:ed.transfer})
}
function checkEditor(){
 if(!ed)return
 const v=edValues(),st=editorState(),r=ed.j<0?null:tagPlan().rows[ed.j],n=st.changed.length,typed=$('ed4').value.trim()
 for(const k of ed.keys){
  const on=st.changed.includes(k),box=$('edF'+k)
  box.classList?.toggle('changed',!!r&&on);box.classList?.toggle('bad',!!st.errors[k]&&(on||!!r))
  $('edWas'+k).textContent=r&&on&&r[k]&&!(k===8&&untagged(r[8]))?'Antes: '+r[k]:''
  $('edMsg'+k).innerHTML=st.errors[k]&&(k!==8||v[8])?esc(st.errors[k]):''
 }
 $('edWhy8').hidden=!r||!st.changed.includes(8)||untagged(r[8])
 const swap=!!r?.[4]&&st.changed.includes(4)
 $('edWhy4').hidden=!swap
 const mode=!swap?'':typed?'troca':'sem'
 if(swap&&ed.mode!==mode)$('edReason4').innerHTML=(typed?chipReasons:goneReasons).map(x=>option(x,x)).join('')
 ed.mode=mode
 if(st.owner!==undefined&&st.errors[4])$('edMsg4').innerHTML=esc(st.errors[4])+btn('Passar o chip para este animal','takeChip()')
 else if(!st.errors[4]&&st.changed.includes(4)&&typed)$('edMsg4').innerHTML='<span class="mint">✓ '+(ed.transfer?'Chip será passado para este animal':'Chip novo pronto para ligar')+'</span>'+(/^076/.test(chipKey(r?.[4]))?'<p>Se for chip oficial do SRBIPA, informe a troca também à ADEPARÁ.</p>':'')
 $('edSave').disabled=boxBusy||!n
 $('edSave').textContent=!r?'Cadastrar animal':!n?'Nada foi alterado':n===1?'Salvar 1 alteração':'Salvar '+n+' alterações'
}
function takeChip(){ed.transfer=chipKey($('ed4').value);idFail('');checkEditor()}
function closeEditor(force){
 if(!ed)return
 if(force!==true&&(boxBusy||ed.j>=0&&editorState().changed.length&&!confirm('Descartar as alterações deste cadastro?')))return
 ed=null;$('cadDialog').close?.();$('cadDialog').innerHTML=''
}
async function saveEditor(){
 if(!ed||boxBusy)return
 const j=ed.j,st=editorState(),v=edValues(),bad=Object.keys(st.errors)[0]
 if(!st.changed.length)return
 if(bad){checkEditor();idFail('Confira '+(bad==='8'?'o brinco visual':bad==='4'?'o chip':'os campos marcados')+' antes de salvar.');$('edF'+bad).scrollIntoView?.({block:'center'});return}
 if(!await commitIdentity(st.events()))return checkEditor()
 const names={8:'brinco visual',4:'chip'},text=st.changed.map(k=>names[k]||registryFields.find(x=>x[0]===k)[1].toLowerCase()).join(', ')
 closeEditor(true)
 showUpdated(j<0?tagPlan().ids.get(key(v[8])):j,j<0?'Animal '+v[8]+' cadastrado':'Cadastro atualizado · '+text,st.changed.includes(4))
}
function idFail(html){if($('idMsg'))$('idMsg').innerHTML=html;return false}
// Mostra a ficha atualizada sem mexer no lançamento que estiver em preenchimento.
function showUpdated(j,text,next){
 boxMsg='✓ '+text
 if(inDesk()){seekBox().value=tagPlan().rows[j][8];filterHerd();return}
 // Corrigiu o que impedia o parto: confere de novo a mesma vaca.
 if(page==='work'&&ask?.fix?.edit===j){const f=ask.fix;boxMsg='';enter(f.j,f.opt);return}
 if(page==='work'&&ask?.j===j){boxMsg='';refreshAnimal();return}
 openRow(j)
 // Na consulta, a busca fica pronta para o próximo animal.
 if(next&&page==='read'){$('q').focus();$('q').select?.()}
}
// Leitura sem animal correspondente.
function unknownBox(q){
 const p=tagPlan(),code=chipKey(q),old=p.former.get(isChip(q)?code:key(q))
 if(old)return '<div class="panel"><h3>'+(old.what==='chip'?'Chip antigo':'Número antigo')+'</h3><p>'+esc(q)+' foi do animal que hoje é <b>'+esc(p.rows[old.j][8])+'</b>. Trocado em '+esc(old.e.date.split('-').reverse().join('/'))+' · '+esc(old.e.motivo)+'.</p>'+btn('Abrir '+esc(p.rows[old.j][8]),'openRow('+old.j+')','primary')+'</div>'
 if(/^[\d\s.\-]{9,}$/.test(q)&&!isChip(q))return '<div class="panel"><h3>Leitura incompleta</h3><p>O chip tem 15 números. Foram lidos '+q.replace(/\D/g,'').length+'.</p></div>'
 if(isChip(q))return '<div class="panel"><h3>Chip sem animal</h3><p>'+esc(code)+' ainda não está ligado a nenhum brinco.</p><label>Qual é o brinco visual deste animal?<input id="linkId" autocomplete="off" autocapitalize="characters" onkeydown="if(event.key===&quot;Enter&quot;){event.preventDefault();linkTo(&quot;'+code+'&quot;)}"></label>'+btn('Abrir o cadastro com este chip','linkTo(&quot;'+code+'&quot;)','primary')+'<div id="idMsg" class="gold" role="alert"></div></div>'
 return '<div class="panel"><h3>Brinco '+esc(key(q))+' não encontrado</h3><p>Confira o número antes de continuar.</p>'+btn('Animal já cadastrado que mudou de número','renameFrom()')+btn('Cadastrar animal novo','newAnimal()','primary')+'<div id="idMsg" class="gold" role="alert"></div></div>'
}
function linkTo(code){
 const p=tagPlan(),id=key($('linkId').value),j=byEnding(p,id),old=p.former.get(id)
 if(!id||isChip(id))return idFail('Informe o número do brinco visual.')
 if(j!==undefined)return openEditor(j,{rfid:code})
 if(old)return idFail(esc('O número '+id+' hoje é '+p.rows[old.j][8]+'.')+btn('Abrir o '+esc(p.rows[old.j][8]),'openEditor('+old.j+',{rfid:&quot;'+code+'&quot;})'))
 idFail('<p>O brinco '+esc(id)+' não está no rebanho.</p>'+btn('Cadastrar animal novo com este chip','newAnimal(&quot;'+code+'&quot;)'))
}
// Letras que quase todo o rebanho usa na frente do número. Quem digita só os algarismos não precisa delas.
function herdPrefix(){
 const n={},all=tagPlan().rows
 all.forEach(r=>{const m=key(r[8]).match(/^([A-Z]{1,4}[ -]?)\d+$/);if(m)n[m[1]]=(n[m[1]]||0)+1})
 const top=Object.entries(n).sort((a,b)=>b[1]-a[1])[0]
 return top&&top[1]>=all.length*.8?top[0]:''
}
function fullId(v){const id=key(v);return /^\d{1,8}$/.test(id)?herdPrefix()+id:id}
// Número inteiro ou, quando só um animal termina assim, os algarismos finais.
function byEnding(p,q){
 const k=key(q),j=p.ids.get(k);if(j!==undefined||k.length<3)return j
 const list=p.rows.flatMap((r,i)=>!untagged(r[8])&&key(r[8]).endsWith(k)?[i]:[]);return list.length===1?list[0]:undefined
}
function renameFrom(){
 const id=fullId(seekBox().value),bad=tagProblem(id,-1)
 if(bad)return idFail(esc(bad))
 spot().innerHTML='<div class="panel"><h3>Novo número · '+esc(id)+'</h3><label>Qual era o número antigo? Também vale ler o chip.<input id="oldId" autocomplete="off" autocapitalize="characters"></label>'+btn('Abrir o cadastro','openRenamed(&quot;'+esc(id)+'&quot;)','primary')+btn('Voltar',inDesk()?'searchHerd()':'search()')+'<div id="idMsg" class="gold" role="alert"></div></div>'
 $('oldId').focus()
}
function openRenamed(id){
 const p=tagPlan(),q=$('oldId').value,j=isChip(q)?p.chips.get(chipKey(q)):byEnding(p,q)
 if(j===undefined)return idFail('Não encontrei esse número nem esse chip. Digite o número inteiro.')
 openEditor(j,{id})
}
function groupFilters(){const s=sessions[0];return !inDesk()&&s&&!s.end?s.filters:{}}
function newAnimal(code){
 const id=fullId(code?$('linkId').value:seekBox().value),bad=tagProblem(id,-1)
 if(bad)return idFail(esc(bad))
 openEditor(-1,{id,rfid:code})
}
function blankRow(date,a,extra){
 const r=Array(cols.length).fill(null),f=groupFilters()
 r[0]=tagPlan().rows[0][0];r[8]=a.id;r[4]=a.rfid||null;r[12]=date.split('-').reverse().join('/')
 for(const k of [42,59,21])if(f[k]&&!/^Sem /.test(f[k]))r[k]=f[k]
 return Object.assign(r,extra)
}
// Parto · cada cria entra no rebanho ligada à mãe. Sem brinco, recebe a identificação automática mãe-ano-mês-dia,
// que também vai para o registro do parto. A gêmea sem brinco recebe -2. O número definitivo entra depois, sem perder o histórico.
function calfCode(s,mother,own,used){
 const base=key(mother[8])+'-'+s.date
 for(let n=1;n<10;n++){const id=base+(n>1?'-'+n:'');if(id===own||!used.has(id)&&!tagProblem(id,-1))return id}
 return ''
}
function calfUid(s,mother,n=1){return 'cria:'+(s.envio||s.start)+':'+key(mother[8])+(n>1?':'+n:'')}
function calfEvent(s,mother,values,n=1){
 const k=criaKeys[n-1],tag=calfUid(s,mother,n),kept=(s.ident||[]).filter(e=>e.uid!==tag),off=n>1&&!isTwin(values),dead=off||values[k.estado]==='Natimorta'
 const old=(s.ident||[]).find(e=>e.uid===tag),own=old&&untagged(old.depois.id)?key(old.depois.id):''
 // As duas crias são salvas juntas: a segunda não pode repetir a identificação da primeira.
 const used=new Set(kept.filter(e=>e.tipo==='novo').map(e=>key(e.depois.id)))
 const typed=key(values[k.id]),id=typed||(dead?'':calfCode(s,mother,own,used)),kg=Number(String(values[k.kg]||'').replace(',','.')),day=s.date.split('-').reverse().join('/')
 const data=f=>{f[1]=key(values[k.sexo])||null;f[14]=k.raca in values?values[k.raca]||null:f[14];f[48]=kg>0?day:null;f[49]=kg>0?kg:null}
 if(old&&key(old.depois.id)===id&&!dead){data(old.ficha);values[k.id]=id;return ''}
 if(old&&kept.some(e=>stateKey(e.antes||{})===stateKey(old.depois)))return 'Cria já identificada · conferir o brinco'
 if(old)s.ident=kept
 if(!id||dead)return ''
 const bad=used.has(id)?'repetido':old&&lookup[id]!==undefined&&key(rows[lookup[id]][8])===key(old.depois.id)?'':tagProblem(id,-1)
 if(bad)return 'Conferir brinco da '+(n>1?'2ª ':'')+'cria'
 const a={id,rfid:null},e=newEvent('novo',null,a,'Nascimento',{ficha:blankRow(s.date,a,{10:day,28:mother[8],14:mother[14],21:mother[21],42:null,59:null})},n-1)
 data(e.ficha);values[k.id]=id
 e.uid=tag;s.ident=(s.ident||[]).concat(e)
 return ''
}
function calfEvents(s,mother,values){return [1,2].map(n=>calfEvent(s,mother,values,n)).filter(Boolean)}
function readEnter(input){
 const q=input.value
 // O bastão envia Enter. O campo fica selecionado para a próxima leitura substituir esta.
 if(isChip(q)){input.value=chipKey(q);input.select();if($('linkId'))$('linkId').focus()}
 else input.blur()
}
rebuild()
