// Lançamento individual: sem setup(), sem estado do brete e sem sessão aberta até confirmar.
// Mantém o mesmo contrato de sessão/registro, as permissões e a fila da 1.34.
var quickDraft=null
const quickTypes=['DG 30–60','Pesagem','Desmama','Vacina','Vermífugo','Aborto','Venda','Morte','ECC']
function quickScope(){
 return {account:typeof userId==='function'?userId():'',owner:typeof activeHerd==='undefined'?'':activeHerd?.titular,slot:storeKey,base:typeof activeBase==='undefined'?'':activeBase,farm:rows[0]?.[0]||''}
}
function quickStored(){try{return JSON.stringify(typeof allSessions==='function'?allSessions():sessions)}catch{return null}}
function quickLocalOk(stored){
 if(stored===null)return false
 try{const local=JSON.parse(stored);return JSON.stringify(typeof inFarm==='function'?local.filter(inFarm):local)===JSON.stringify(sessions)}catch{return false}
}
function quickScopeOk(){
 const q=quickDraft,n=quickScope()
 return !!q&&q.account===n.account&&q.owner===n.owner&&q.slot===n.slot&&q.base===n.base&&q.farm===n.farm&&q.stored===quickStored()&&quickLocalOk(q.stored)
}
// Não deslocar o manejo em andamento. O resumo usa o índice efetivamente salvo.
function quickStoreClosed(record){
 if(!record.end||!quickAllowed()||!quickScopeOk())return -1
 const index=sessions.length&&!sessions[0].end?1:0
 const next=sessions.slice()
 next.splice(index,0,record)
 if(!put(next))return -1
 quickDraft=null
 return index
}
function quickEvent(i){
 const kind=op[i]
 if(!quickTypes.includes(kind)||!quickAllowed()||!leave())return
 const stored=quickStored()
 if(!quickLocalOk(stored)){alert('A cópia local mudou. Reabra a fazenda antes de continuar, sem apagar registros.');return}
 quickDraft={...quickScope(),stored,kind,animal:null,chipConflict:false}
 show('quickEvent',pageHeading(kind,quickDraft.farm+' · Lançamento individual')+
  btn('Voltar aos lançamentos rápidos','quickMenu()','back')+
  '<label class="sp">Animal · brinco ou chip<input id="qeAnimal" autocomplete="off" autocapitalize="characters" placeholder="Digite ou leia o chip" oninput="quickEventMatches()" onkeydown="if(event.key===&quot;Enter&quot;){event.preventDefault();quickEventFind()}"></label>'+
  '<div id="qeMatches"></div><div id="qeWarn" role="alert" class="gold"></div><div id="qeForm"></div>')
 $('qeAnimal').focus()
}
function quickWarn(t){const e=$('qeWarn');if(e)e.textContent=t}
function quickEventJ(q){return find(readChip(q)||q)}
// Quem digita a mãe também alcança a cria dela, como no manejo.
function quickCalves(j){return femaleOps.includes(quickDraft?.kind)||isMale(rows[j])?[]:calvesOf(j).slice(0,5)}
function quickEventMatches(){
 if(page!=='quickEvent'||!quickScopeOk()||quickDraft.animal)return
 const q=key($('qeAnimal').value);quickWarn('')
 const found=quickEventJ(q)
 const matches=q?found!==undefined?[found,...quickCalves(found)]:rows.map((r,j)=>[r,j]).filter(([r])=>seekId(r).includes(q)||q.length>=4&&chipKey(r[4]).endsWith(q)).map(([,j])=>j).slice(0,8):[]
 $('qeMatches').innerHTML=matches.map(j=>{
  const r=rows[j],g=goneOf(r)
  return btn('<div>'+animalIdentity(r[8],r[4])+'<span class="dim">'+esc(untagged(r[8])?calfText(r):[r[1],r[14],lotLabel(r)].filter(Boolean).join(' · '))+'</span>'+(g?'<span class="gold">'+esc(goneText(g))+'</span>':'')+'</div>','quickEventChoose('+j+')','item')
 }).join('')||(q?'<p>Não encontrei o animal. Confira a identificação.</p>':'')
}
function quickEventFind(){
 if(page!=='quickEvent'||!quickScopeOk()||quickDraft.animal)return
 const j=quickEventJ($('qeAnimal').value)
 if(j===undefined){quickEventMatches();return}
 if(quickDraft.kind==='Morte'&&quickCalves(j).length){quickEventMatches();return quickWarn('Quem morreu? Escolha a vaca ou a cria.')}
 quickEventChoose(j)
}
function quickEventInput(k,n){
 const id='qeV'+n,opts=k==='Resultado'?lists[k].filter(x=>!x.startsWith('0D')):k==='ECC'?[...eccMain,...eccRest].sort((a,b)=>Number(a)-Number(b)):lists[k]
 const label=k==='Fase estimada'?'Fase estimada da gestação':k
 return '<label>'+esc(label)+(opts?
 '<select id="'+id+'"><option value="">Não informado</option>'+opts.map(x=>option(x,k==='ECC'?comma(x):k==='Resultado'&&x==='Descarte'?'Descarte sem DG':x,'')).join('')+'</select>':
 '<input id="'+id+'" '+(k==='Peso (kg)'?'inputmode="decimal" data-quick-kg maxlength="12"':'maxlength="120"')+' autocomplete="off">')+'</label>'
}
function quickEventChoose(j){
 if(page!=='quickEvent'||!quickAllowed()||!quickScopeOk()||quickDraft.animal)return
 const r=rows[j];if(!r||r[0]!==quickDraft.farm)return quickWarn('Confira a fazenda e o animal.')
 const recusa=foraDaFisiologia(r,[quickDraft.kind]);if(recusa)return quickWarn(recusa+'. Confira o número. Se for fêmea, corrija o sexo em Editar cadastro.')
 const g=goneOf(r)
 if(g)return quickWarn(goneText(g)+'. Consulte o histórico antes de registrar outra ocorrência.')
 quickDraft.animal={id:r[8],chip:chipKey(r[4]),farm:r[0]}
 $('qeAnimal').value=nameAt(r);$('qeAnimal').disabled=true;quickWarn('')
 $('qeMatches').innerHTML='<div class="panel">'+animalIdentity(r[8],r[4])+fact('Sexo',r[1])+fact('Raça',r[14])+fact('Lote',reproductiveLot(r)||r[59]||r[21])+
 btn('Trocar animal','quickEvent('+op.indexOf(quickDraft.kind)+')','item gold')+'</div>'
 const k=quickDraft.kind,exit=k==='Morte'||k==='Venda',dg=isDiagnosis([k])
 $('qeForm').innerHTML='<div class="panel"><label>Data da ocorrência<input type="date" id="qeDate" max="'+localDay()+'" value="'+localDay()+'"></label>'+
 '<div class="grid sp qeGrid">'+fields[op.indexOf(k)].map(quickEventInput).join('')+(dg?'<label id="qeDestBox" hidden>Destino da matriz<select id="qeDest">'+option('','Não definido','')+destinos.map(x=>option(x,x,'')).join('')+'</select></label>':'')+(k==='Venda'?priceBox({},'cabeça'):'')+'</div>'+
 (dg?reproSnapshot(r,cycles(),localDay(),/parcial/i.test(historyStatus),rows.filter(x=>x[0]===r[0]&&key(x[28])===key(r[8])).map(x=>x[10]))+cyclePick({farm:r[0],base:quickDraft.base,date:localDay(),ops:[k]}, {id:r[8],rfid:r[4]},'IATF','iaRef')+gestPanel({},'qgest'):'')+
 '<details><summary>Complementos</summary><label>Responsável<input id="qeTeam" maxlength="120" value="'+esc(lastTeam())+'"></label><label>Observação<input id="qeNote" maxlength="500"></label></details>'+
 (exit?'<p class="gold">Ao confirmar, o animal sai da contagem do rebanho. O histórico é preservado.</p>':'')+
 '</div>'+
 '<div id="qeChipAlert" role="alert" class="notice"></div><div class="stick"><button type="button" class="primary" id="qeSave" onclick="quickEventSave()">Confirmar '+esc(k.toLowerCase())+'</button></div>'
 const refresh=()=>{dirty=true;if(dg)$('qeDestBox').hidden=!$('qeV0').value.startsWith('0');if(dg)gestRefresh($('qeDate').value,$('qeV0').value.startsWith('1'),$('iaRef').value,'qgest')}
 $('qeForm').oninput=refresh
 $('qeForm').onchange=refresh
 if(dg)gestRefresh($('qeDate').value,false,$('iaRef').value,'qgest')
}
function quickEventChip(code,restore){
 if(page!=='quickEvent'||!quickDraft||!$('qeAnimal'))return false
 restore()
 if(!quickDraft.animal){$('qeAnimal').value=code;quickEventFind();return true}
 const same=quickDraft.animal.chip===code
 quickDraft.chipConflict=!same
 $('qeChipAlert').innerHTML=same?'':'Foi lido outro chip. Confira o animal antes de salvar. '+btn('Manter animal selecionado','quickKeepAnimal()','sp')
 return true
}
function quickKeepAnimal(){
 if(page!=='quickEvent'||!quickDraft?.animal||!quickScopeOk())return
 if(confirm('Manter o animal '+showName(quickDraft.animal.id)+' mesmo com a leitura de outro chip?')){
  quickDraft.chipConflict=false;$('qeChipAlert').innerHTML=''
 }
}
// Os pesos suspeitos usam o mesmo critério do manejo, sem tocar em ask/active.
function quickWeightWarning(r,date,n){
 if(n<15||n>1300)return true
 if(typeof dayStamp!=='function'||typeof historyFor!=='function')return false
 const events=cycles().filter(s=>s.farm===r[0]&&s.end).flatMap(s=>s.records.filter(z=>key(z.id)===key(r[8])&&(!z.rfid||!r[4]||chipKey(z.rfid)===chipKey(r[4]))).map(z=>({s,z})))
 return !!oddForAnimalAt(n,r,date,()=>historyFor(r,events))
}
function quickEventSave(){
 if(page!=='quickEvent'||!quickDraft?.animal||$('qeSave')?.disabled)return
 if(!quickAllowed()||!quickScopeOk())return quickWarn('Os dados mudaram neste aparelho. Volte ao início e abra novamente a fazenda, sem apagar registros.')
 if(quickDraft.chipConflict)return quickWarn('Confirme a identificação antes de salvar.')
 const q=quickDraft,kind=q.kind,j=find(q.animal.id),r=rows[j],date=$('qeDate').value
 if(!r||r[0]!==q.farm||key(r[8])!==key(q.animal.id)||chipKey(r[4])!==q.animal.chip||!alive(r))return quickWarn('Confira a identificação e a situação do animal.')
 if(frStamp(date)==null||date>localDay())return quickWarn('Confira a data da ocorrência.')
 const values={},issues=[]
 for(const [i,k] of fields[op.indexOf(kind)].entries()){
  const v=String($('qeV'+i).value||'').trim()
  if(lists[k]&&v&&!lists[k].includes(v))return quickWarn('Confira '+k+'.')
  if(k==='ECC'&&v&&(![...eccMain,...eccRest].includes(v)))return quickWarn('Confira o ECC.')
  if(k==='Peso (kg)'&&v){
   if(!/^\d{1,5}([.,]\d{1,3})?$/.test(v)||+v.replace(',','.')<=0)return quickWarn('Confira o peso. Não use número de chip no peso.')
   if(quickWeightWarning(r,date,+v.replace(',','.')))issues.push('Conferir Peso (kg)')
  }
  if(!v&&!(isDiagnosis([kind])&&k==='Ciclicidade DG'&&!/^0/.test(values.Resultado))&&k!=='Comprador'&&!(kind==='Venda'&&k==='Peso (kg)'))issues.push(k)
  values[k]=v
 }
 const recusa=foraDaFisiologia(r,[kind]);if(recusa)return quickWarn(recusa+'. Confira o animal.')
 let gestFields={}
 if(isDiagnosis([kind])){
  if(!values.Resultado)return quickWarn('Informe o resultado do diagnóstico.')
  const ref=$('iaRef').value
  if(/^1/.test(values.Resultado)&&!ref)issues.push('Conferir histórico da IATF')
  let ia
  if(ref&&!['natural','unknown'].includes(ref)){
   ia=cycles().find(t=>t.envio===ref&&t.end&&t.date<=date&&t.ops.includes('IATF')&&t.farm===q.farm&&t.records.some(z=>cycleMatch({farm:q.farm,base:q.base},{id:r[8],rfid:r[4]},t,z)))
   if(!ia)return quickWarn('Confira o vínculo e a data da inseminação.')
  }
  gestFields={iaRef:ref,dgStage:'initial'}
  if(ia&&ref.startsWith('ficha:')){
   const z=ia.records.find(z=>key(z.id)===key(r[8]))
   gestFields.iaSnapshot={date:ia.date,lot:z.loteIA,values:z.values}
  }
  if(!gestCanSave(date,values.Resultado,ref,'qgest')){signalAlert('repro');return quickWarn('Confira a idade informada e a origem da gestação antes de salvar.')}
  gestCapture(values,issues,date,ref,'qgest')
  if(/^1/.test(values.Resultado)&&ref==='natural')values['Origem da prenhez']='Repasse'
  if(!/^0/.test(values.Resultado))values['Ciclicidade DG']=''
  else if(destinos.includes($('qeDest').value))values[destinoKey]=$('qeDest').value
 }
 values.Observação=$('qeNote').value.trim();values.Porteira=''
 if(kind==='Pesagem'||kind==='Desmama')values.Venda='NÃO'
 if(kind==='Venda'){
  values['Preço']=$('salePrice').value.trim()
  const u=$('saleUnit').value,y=$('saleYield').value.trim()
  if(values['Preço']&&(!brNum(values['Preço'])||!saleUnits.includes(u)||u==='@'&&(!brNum(y)||brNum(y)>100)))return quickWarn('Confira o preço, a unidade e o rendimento.')
  priceTag(values,{precoPor:u,rendimento:y})
 }
 for(const x of sinaisFisiologicos(r,{date,ops:[kind],farm:q.farm},cycles(),rows.filter(x=>x[0]===r[0]&&key(x[28])===key(r[8])).map(x=>x[10]),/^1/.test(values.Resultado||'')))issues.push(x.k)
 const duplicate=cycles().some(s=>s.end&&s.farm===q.farm&&s.date===date&&s.ops.includes(kind)&&s.records.some(z=>key(z.id)===key(r[8])&&fields[op.indexOf(kind)].every(k=>String(z.values?.[k]||'')===values[k])))
 const exit=kind==='Morte'||kind==='Venda'
 if((exit||duplicate||issues.length)&&!confirm('Registrar '+kind.toLowerCase()+' do animal '+nameAt(r)+' em '+date.split('-').reverse().join('/')+'?'+(exit?' Ele sairá da contagem do rebanho.':'')+(duplicate?' Já há uma ocorrência semelhante nesta data.':'')+(issues.length?' Pendências: '+issues.join(', ')+'.':'')))return
 if(!quickAllowed()||!quickScopeOk())return quickWarn('Os registros mudaram durante a confirmação. Reabra a fazenda.')
 const now=new Date().toISOString(),s={envio:crypto.randomUUID(),base:q.base,start:now,end:now,date,team:$('qeTeam').value.trim()||'Não informado',farm:q.farm,ops:[kind],filters:{},expected:1,records:[{id:r[8],rfid:r[4],local:r[21],loteIA:r[59],loteReprodutivo:reproductiveLot(r),tipo:r[13],categoria:isMale(r)?'':r[13],sexo:r[1],matrizRaca:r[14],...gestFields,values,issues,time:now}]}
 $('qeSave').disabled=true
 const saved=quickStoreClosed(s)
 if(saved<0){$('qeSave').disabled=false;return quickWarn('Não foi salvo. Confira o espaço e os registros em aberto.')}
 dirty=false;quickDraft=null;rebuild();signalAlert(issues.length?'pending':'ok')
 show('quickDone',pageHeading(kind+' — salvo','Registro individual')+animalIdentity(r[8],r[4])+'<div class="panel"><p>Registrado no aparelho. Confira a sincronização em Sessões e pendências.</p>'+issues.map(x=>fact('Pendência',x)).join('')+'</div>'+
 btn('Novo lançamento','quickMenu()','primary')+btn('Conferir sessão','summary('+saved+')','item')+btn('Sessões e pendências','historyPage()','item'))
 if(typeof sendPending==='function')sendPending()
}
