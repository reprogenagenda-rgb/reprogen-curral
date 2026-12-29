function animalPurpose(r){
 const explicit=key(r[24]).normalize('NFD').replace(/[\u0300-\u036f]/g,''),type=key(r[13]).normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 const labels={REPRODUCAO:'Reprodução',ENGORDA:'Engorda',RECRIA:'Recria'}
 return labels[explicit]||labels[type]||(/^(TOURO|REPRODUTOR|TOURO DE REPASSE)$/.test(type)?'Reprodução':/^F/.test(key(r[1]))?'Reprodução':/^M/.test(key(r[1]))?'Engorda':'')
}
// Perfil apenas para exibição. Não modifica o cadastro ou o manejo.
function perfilConsulta(r,pool,crias,hoje){
 const sexo=key(r[1]), tipo=key(r[13]).normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 const femea=/^(F|FÊMEA|FEMEA)$/.test(sexo),macho=/^(M|MACHO)$/.test(sexo)
 const eventos=[]
 for(const s of pool){
  if(!s.end||s.farm!==r[0]||s.date>hoje)continue
  for(const z of s.records||[])if(key(z.id)===key(r[8])&&(!z.rfid||!r[4]||chipKey(z.rfid)===chipKey(r[4])))eventos.push({s,z})
 }
 const tem=k=>eventos.some(({s})=>s.ops.includes(k))
 const pariu=!!(crias.length||frStamp(r[69])!=null||tem('Parto'))
 const manejo=pariu||['D0','IATF','Retirada','Ressinc','DG final','DG 30–60','Aborto'].some(tem)||[62,65].some(n=>/^(1\b|0\b|PRENH|VAZIA|POSITIV|NEGATIV)/.test(key(String(r[n]??''))))
 const nasceu=frStamp(r[10]),agora=frStamp(hoje),idade=nasceu==null?null:Math.floor((agora-nasceu)/864e5)
 const desmama=tem('Desmama')||frStamp(r[19])!=null
 const cria=!desmama&&(/^BEZERR[AO]$/.test(tipo)||(idade!=null&&idade>=0&&idade<365))
 // A finalidade atual vem do cadastro. Partos e IAs antigas não revertem uma mudança para engorda.
 const finalidade=animalPurpose(r),reprodutor=finalidade==='Reprodução'
 const duplicada=pool.some(s=>s.farm===r[0]&&s.duplicadas?.some(id=>key(id)===key(r[8])))
 let titulo='Dados do animal',grupo='geral'
 if(femea||macho){
  if(cria&&!manejo&&!duplicada){titulo=femea?'Bezerra':'Bezerro';grupo='cria'}
  else if(macho&&reprodutor){titulo='Touro · Reprodutor';grupo='touro'}
  else if(['Engorda','Recria'].includes(finalidade)){titulo=finalidade;grupo='peso'}
  else if(!manejo&&!duplicada&&(tipo==='NOVILHA'||(desmama&&idade!=null&&idade>=0&&idade<365))){titulo=tipo==='NOVILHA'?'Novilha':'Desenvolvimento';grupo='peso'}
  else {titulo=pariu?'Matriz':'Reprodução';grupo='repro'}
 }
 return {titulo,grupo,eventos,desmama,finalidade,femea,duplicada}
}
function resumoConsulta(r){
 const pool=cycles(),crias=[]
 rows.forEach((x,j)=>{if(x[28]&&key(x[28])===key(r[8])&&x[0]===r[0])crias.push(j)})
 const p=perfilConsulta(r,pool,crias,localDay())
 const limpo=x=>/^(|0|-+|N\/A|NÃO INFORMAD[OA])$/.test(key(x))?'':String(x).trim()
 const origem=limpo(r[47])||limpo(r[46])||'Não informada'
 const lotes=[[42,'Reprodutivo'],[43,'Alimentar'],[59,'Estação de IA'],[60,'Monta'],[23,'Avaliação']]
 const ordem=p.grupo==='repro'?[0,2,1,4,3]:p.grupo==='touro'?[3,0,1,4,2]:[1,4,0,2,3]
 const lote=ordem.map(i=>lotes[i]).find(([k])=>limpo(r[k]))
 // As crias com data aparecem na ficha da matriz. Aqui ficam só as que não têm nascimento informado.
 const semData=crias.filter(j=>frStamp(rows[j][10])==null)
 const filhos=semData.length?'<details><summary>Crias sem data de nascimento · '+semData.length+'</summary>'+semData.map(j=>btn(animalIdentity(rows[j][8],rows[j][4])+esc(rows[j][10]||'Sem data'),'openRow('+j+')')).join('')+'</details>':''
 let html='<div class="qaInfo">'+fact('Finalidade',p.finalidade||'Não informada')+fact(lote?'Lote · '+lote[1]:'Lote atual',lote?r[lote[0]]:'Não informado')+fact('Local atual',limpo(r[21])||'Não informado')+
 '<details><summary>Origem · '+esc(origem)+'</summary>'+fact('Origem de compra',limpo(r[46]))+fact('Origem de movimentação',limpo(r[47]))+fact('Lote de entrada',r[44])+fact('Local anterior',r[22])+fact('Aquisição',r[11])+'</details></div>'
 if(p.grupo==='repro')return html+fichaMatriz(r)+filhos
 const pesos=typeof historyFor==='function'?historyFor(r,p.eventos.filter(e=>e.z.values)).filter(x=>x.d<=frStamp(localDay())):[]
 const u=pesos.at(-1),a=pesos.at(-2),mae=r[28]?plan?.ids.get(key(r[28])):undefined
 let corpo=''
 if(p.grupo==='cria'){
  corpo+=mae===undefined?fact('Mãe',r[28]||'Não informada'):btn('Mãe · '+animalIdentity(rows[mae][8],rows[mae][4])+' ›','openRow('+mae+')')
  corpo+=fact('Nascimento',r[10])+fact('Desmama',p.desmama?'Registrada':'Sem registro')
 }
 if(p.grupo==='touro')corpo+=fact('Lote de monta',r[60])+fact('Circunferência escrotal',r[54])
 if(u)corpo+=fact('Peso · '+frDia(u.d),u.conflict?'Conferir pesagem':u.kg+' kg')
 else corpo+=fact('Último peso',r[51]?r[51]+' kg':'Sem registro')
 if(u&&a&&!u.conflict&&!a.conflict){
  const dias=(u.d-a.d)/864e5
  corpo+=fact('Anterior · '+frDia(a.d),a.kg+' kg')+fact('Ganho médio · '+dias+' dias',((u.kg-a.kg)/dias).toFixed(2).replace('.',',')+' kg/dia')
 }
 if(p.grupo==='geral')corpo+=fact('Nascimento',r[10])+fact('Mãe',r[28])
 if(pesos.length)corpo+='<details><summary>Histórico de pesagens</summary>'+pesos.slice().reverse().map(x=>fact(frDia(x.d),x.conflict?'Conferir':x.kg+' kg')).join('')+'</details>'
 const anterior=p.femea&&['Engorda','Recria'].includes(p.finalidade)?(p.duplicada?'<p class="gold">Fichas duplicadas · conferir histórico</p>':'')+'<details><summary>Histórico de reprodução</summary>'+fichaMatriz(r)+'</details>'+filhos:''
 return html+'<section class="fr qa-'+p.grupo+'"><small class="gold">CONSULTA INDIVIDUAL</small><div class="frState">'+esc(p.titulo)+'</div>'+corpo+'</section>'+anterior
}

// Só leitura. A data sozinha não identifica uma cria, em especial num parto gemelar.
function criasDaMatriz(r,eventos,hoje){
 const at=frStamp(hoje),mae=key(r[8]),herd=inDesk()?inspected.animals:rows
 if(!mae||at==null)return ''
 const filhos=[],partos=eventos.filter(e=>e.tipo==='Parto'&&e.d<=at)
 herd.forEach((c,j)=>{
  const d=frStamp(c[10])
  if(c!==r&&c[0]===r[0]&&key(c[28])===mae&&d!=null&&d<=at)filhos.push({c,j,d})
 })
 if(!filhos.length)return ''
 const ultimo=Math.max(...partos.map(e=>e.d),...filhos.map(x=>x.d))
 // Cada cria é ligada ao parto pela própria identificação. Sem ela, os dados do parto não são atribuídos.
 const doParto=(c,d)=>{
  const list=partos.filter(e=>Math.abs(e.d-d)<=sameBirth).flatMap(e=>(e.crias||[{id:key(e.cria),sexo:e.sexo,raca:e.racaCria,kg:e.peso}]).filter(x=>x.id&&key(x.id)===key(c[8])).map(x=>({...x,parto:e.parto})))
  return list.length===1?list[0]:null
 }
 const ficha=({c,j,d})=>{
  const e=doParto(c,d),dias=Math.floor((at-d)/864e5),saida=goneOf(c)
  const status=saida?goneText(saida):frStamp(c[19])!=null?'Desmama registrada':'Sem desmama registrada'
  return '<div class="criaFicha panel">'+animalIdentity(c[8],c[4])+(untagged(c[8])?fact('Identificação automática',c[8]):'')+
   fact('Nascimento',frDia(d))+fact('Idade',dias+(dias===1?' dia':' dias'))+
   fact('Sexo',c[1]||e?.sexo)+fact('Raça',e?.raca||c[14])+fact('Pai registrado',c[27]||'Não informado')+
   fact('Peso ao nascer',e?.kg?String(e.kg).replace(/ kg$/,'')+' kg':'Não informado')+fact('Tipo de parto',e?.parto||'Não informado')+
   fact('Situação',status)+btn('Consultar ficha da cria ›','openCalf('+j+')','primary')+'</div>'
 }
 const atuais=filhos.filter(x=>ultimo-x.d<=sameBirth),anteriores=filhos.filter(x=>ultimo-x.d>sameBirth).sort((a,b)=>b.d-a.d)
 return (atuais.length?'<h3 class="gold">'+(atuais.length>1?'Crias do último parto · '+atuais.length:'Última cria')+'</h3>'+atuais.map(ficha).join(''):'<p>Último parto sem cria vinculada nesta data.</p>')+
  (anteriores.length?'<details><summary>Crias anteriores · '+anteriores.length+'</summary>'+anteriores.map(ficha).join('')+'</details>':'')
}
// Na Central a ficha da cria abre na própria busca.
function openCalf(j){
 if(!inDesk())return openRow(j)
 seekBox().value=inspected.animals[j][8];filterHerd()
}
