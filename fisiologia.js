// Lógica biológica: o que o corpo do animal não permite, o sistema não grava.
// Aqui ficam só as barreiras. O que é estranho, mas possível, continua sendo aviso e pendência.
// Regra de Tomaz, de 30/12/2026: macho não entra em manejo de fêmea, e não há como registrar assim mesmo.
var femaleOps=['IATF','D0','DG final','DG 30–60','Parto','Ressinc','Aborto','Retirada']
function dgMale(r){return /^(M|MACHO)$/.test(key(r?.[1]))}
// Motivo da recusa, ou vazio quando pode seguir. Todo caminho que grava passa por aqui.
function foraDaFisiologia(r,ops){
 const op=ops.find(k=>femaleOps.includes(k));if(!op||!dgMale(r))return ''
 return 'Macho não '+(isDiagnosis([op])?'recebe diagnóstico':{IATF:'é inseminado',Parto:'pare',Aborto:'aborta',Retirada:'usa implante'}[op]||'recebe implante')
}
// Se a vaca está como macho por engano, o sexo se corrige no cadastro dela, e ela volta para o mesmo manejo.
function maleAlert(j,opt){
 const r=rowAt(j);if(ask)ask.fix={edit:j,j,opt}
 alertBox({title:foraDaFisiologia(r,sessions[0].ops),big:nameAt(r),chip:r[4],head:'Macho no cadastro',sub:'Confira o número do animal.',back:'Corrigir o número',actions:j<0?[]:[
 {label:'É fêmea',small:'Corrigir o sexo no cadastro dela',run:()=>openEditor(j,{go:1})}]})
}
// Possível, mas estranho: avisa com o número de dias, salva e deixa para conferir. Nada disto trava o manejo.
// Cada linha tem a pendência, que é fixa para agrupar no resumo, e o texto, que diz o caso desta vaca.
// Novilha entra na reprodução a partir de 8 meses: regra de Tomaz, de 30/12/2026, pela precocidade sexual.
const fisio={bezerra:243,d0Ia:[8,12],entreIas:18,posParto:30,dgCedo:25,gestacao:270}
// Com nascimento, vale a idade. Sem ele, vale o tipo do cadastro.
function novaDemais(r,at){const nasc=frStamp(r[10]);return nasc==null?key(r[13])==='BEZERRA':at-nasc<fisio.bezerra*864e5}
function sinaisFisiologicos(r,s,pool,crias=[],prenhe=false){
 const at=frStamp(s.date),out=[];if(at==null||!r||dgMale(r))return out
 const eventos=resumoMatriz(r,pool,s.date,false,crias).eventos.filter(e=>e.d<=at),n=e=>Math.round((at-e.d)/864e5),ult=(...t)=>eventos.find(e=>t.includes(e.tipo))
 const tem=op=>s.ops.includes(op),ha=q=>q===0?'hoje':'há '+q+(q===1?' dia':' dias'),sinal=(k,t)=>out.push({k:'Conferir '+k,t})
 const parto=ult('Parto'),ia=ult('IATF'),d0=ult('D0'),fim=ult('Parto','Aborto'),exame=eventos.find(e=>e.tipo.startsWith('DG')&&['Prenha','Vazia'].includes(e.dg)&&(!fim||e.d>fim.d))
 if((tem('IATF')||tem('Aborto')||tem('Retirada'))&&!parto&&novaDemais(r,at))sinal('idade da fêmea','Bezerra: ainda não tem idade para '+(tem('Aborto')?'abortar':tem('IATF')?'inseminar':'implante'))
 if(tem('IATF')){
  if(d0&&(!ia||d0.d>ia.d)&&(n(d0)<fisio.d0Ia[0]||n(d0)>fisio.d0Ia[1]))sinal('intervalo entre D0 e IATF','D0 '+ha(n(d0))+': não combina com a IATF')
  if(ia&&n(ia)>0&&n(ia)<fisio.entreIas)sinal('inseminação repetida','Já inseminada '+ha(n(ia)))
 }
 if((tem('IATF')||tem('D0')&&!isDiagnosis(s.ops))&&parto&&n(parto)<(tem('IATF')?fisio.posParto:fisio.posParto-10))sinal('manejo logo após o parto','Pariu '+ha(n(parto))+': útero ainda em recuperação')
 if(isDiagnosis(s.ops)&&prenhe){
  if(ia&&(!parto||ia.d>parto.d)&&n(ia)<fisio.dgCedo&&!(exame?.dg==='Prenha'&&exame.d<ia.d))sinal('prenhez cedo demais','Inseminada '+ha(n(ia))+': cedo para confirmar essa prenhez')
  else if(parto&&n(parto)<fisio.dgCedo)sinal('prenhez cedo demais','Pariu '+ha(n(parto))+': cedo para nova prenhez')
 }
 if(tem('Parto')&&exame){
  if(exame.dg==='Vazia'&&n(exame)<fisio.gestacao)sinal('parto de vaca vazia','Deu vazia '+ha(n(exame))+': não daria tempo de parir')
  else if(exame.dg==='Prenha'&&!exame.natural&&!exame.unknown&&ia&&ia.d<=exame.d&&n(ia)<fisio.gestacao)sinal('parto antes do tempo','Prenha da IATF '+ha(n(ia)).replace('há','de')+': antes do tempo')
 }
 if(tem('Aborto')){
  if(exame?.dg==='Vazia'&&(!ia||ia.d<=exame.d))sinal('aborto sem prenhez','Último diagnóstico foi vazia, '+ha(n(exame)))
  else if(ia&&n(ia)<fisio.dgCedo&&exame?.dg!=='Prenha')sinal('aborto sem prenhez','Inseminada '+ha(n(ia))+': cedo para aborto')
 }
 return out
}
