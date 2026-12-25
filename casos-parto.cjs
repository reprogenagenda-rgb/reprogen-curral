// A regra do parto, em casos. O Curral e o servidor do WhatsApp têm de dar a mesma resposta em todos.
// Resposta: aceita · parto (há outro parto perto demais, com os dias até ele) · idade (mãe nova demais).
// Animais inventados. rebanho: [número, {nasc, mae, ultimo}]. manejos: o que já chegou, do mais antigo ao mais novo.
const parto=(id,date,values={},time)=>({op:'Parto',id,date,values,time})
const corrige=(id,campos,time)=>({corrige:id,campos,time})
const troca=(de,para,time)=>({troca:de,para,time})
const nova=(id,ficha,time)=>({nova:id,ficha,time})
module.exports=[
 ['sem nenhum parto antes',[['100']],[],'2026-12-22','aceita'],
 // Intervalo pela cria no rebanho
 ['cria de 269 dias antes',[['100'],['c1',{nasc:'28/03/2026',mae:'100'}]],[],'2026-12-22','parto'],
 ['cria de 270 dias antes',[['100'],['c1',{nasc:'27/03/2026',mae:'100'}]],[],'2026-12-22','aceita'],
 ['gêmeo, 3 dias antes',[['100'],['c1',{nasc:'19/12/2026',mae:'100'}]],[],'2026-12-22','aceita'],
 ['4 dias antes',[['100'],['c1',{nasc:'18/12/2026',mae:'100'}]],[],'2026-12-22','parto'],
 ['mesmo dia',[['100'],['c1',{nasc:'22/12/2026',mae:'100'}]],[],'2026-12-22','aceita'],
 ['parto atrasado no lançamento, com outro 200 dias depois',[['100'],['c1',{nasc:'20/07/2026',mae:'100'}]],[],'2026-01-01','parto'],
 ['parto atrasado no lançamento, com outro 300 dias depois',[['100'],['c1',{nasc:'28/10/2026',mae:'100'}]],[],'2026-01-01','aceita'],
 ['cria de outra vaca',[['100'],['200'],['c1',{nasc:'14/09/2026',mae:'200'}]],[],'2026-12-22','aceita'],
 ['duas crias, a velha longe e a nova perto',[['100'],['c1',{nasc:'14/09/2025',mae:'100'}],['c2',{nasc:'14/09/2026',mae:'100'}]],[],'2026-12-22','parto'],
 ['data no formato da nuvem',[['100'],['c1',{nasc:'2026-09-14',mae:'100'}]],[],'2026-12-22','parto'],
 ['data de nascimento que não existe',[['100'],['c1',{nasc:'31/02/2026',mae:'100'}]],[],'2026-03-10','aceita'],
 ['número da mãe em minúscula e com espaço',[['VV 100'],['c1',{nasc:'14/09/2026',mae:' vv 100 '}]],[],'2026-12-22','parto'],
 // Último parto no cadastro
 ['último parto há 82 dias',[['100',{ultimo:'01/10/2026'}]],[],'2026-12-22','parto'],
 ['último parto há 1 ano',[['100',{ultimo:'01/10/2025'}]],[],'2026-12-22','aceita'],
 ['último parto há 82 dias, corrigido para o ano anterior',[['100',{ultimo:'01/10/2026'}]],[corrige('100',{69:['01/10/2026','01/10/2025']},'2026-12-20T10:00:00Z')],'2026-12-22','aceita'],
 ['último parto antigo, corrigido para perto',[['100',{ultimo:'01/10/2025'}]],[corrige('100',{69:['01/10/2025','01/10/2026']},'2026-12-20T10:00:00Z')],'2026-12-22','parto'],
 // Parto lançado em outro aparelho ou pelo WhatsApp
 ['parto lançado há 82 dias',[['100']],[parto('100','2026-10-01')],'2026-12-22','parto'],
 ['parto lançado há 300 dias',[['100']],[parto('100','2026-02-25')],'2026-12-22','aceita'],
 ['parto lançado de cria natimorta também conta',[['100']],[parto('100','2026-10-01',{'Condição':'Natimorta'})],'2026-12-22','parto'],
 ['pesagem não é parto',[['100']],[{...parto('100','2026-10-01'),op:'Pesagem'}],'2026-12-22','aceita'],
 ['aborto não é parto',[['100']],[{...parto('100','2026-10-01'),op:'Aborto'}],'2026-12-22','aceita'],
 ['parto lançado e depois o último parto corrigido',[['100']],[parto('100','2026-10-01',{},'2026-10-01T10:00:00Z'),corrige('100',{69:[null,'01/10/2025']},'2026-12-20T10:00:00Z')],'2026-12-22','aceita'],
 ['último parto corrigido antes de um parto novo',[['100']],[corrige('100',{69:[null,'01/10/2025']},'2026-09-01T10:00:00Z'),parto('100','2026-10-01',{},'2026-10-01T10:00:00Z')],'2026-12-22','parto'],
 // Correção da cria
 ['nascimento da cria corrigido para o ano anterior',[['100'],['c1',{nasc:'14/09/2026',mae:'100'}]],[corrige('c1',{10:['14/09/2026','14/09/2025']},'2026-12-20T10:00:00Z')],'2026-12-22','aceita'],
 ['mãe da cria corrigida: a antiga fica livre',[['100'],['200'],['c1',{nasc:'14/09/2026',mae:'100'}]],[corrige('c1',{28:['100','200']},'2026-12-20T10:00:00Z')],'2026-12-22','aceita'],
 ['mãe da cria corrigida: a certa passa a ser barrada',[['100',{}],['200'],['c1',{nasc:'14/09/2026',mae:'200'}]],[corrige('c1',{28:['200','100']},'2026-12-20T10:00:00Z')],'2026-12-22','parto'],
 ['mãe da cria corrigida e o último parto repetia a data',[['100',{ultimo:'14/09/2026'}],['200'],['c1',{nasc:'14/09/2026',mae:'100'}]],[corrige('c1',{28:['100','200']},'2026-12-20T10:00:00Z')],'2026-12-22','aceita'],
 ['peso da cria corrigido não muda o parto',[['100'],['c1',{nasc:'14/09/2026',mae:'100'}]],[corrige('c1',{14:['NELORE','ANGUS']},'2026-12-20T10:00:00Z')],'2026-12-22','parto'],
 ['a cria mudou de mãe e depois de data: o último parto da vaca continua valendo',[['200',{ultimo:'23/10/2026'}],['100'],['c1',{nasc:'22/12/2026',mae:'200'}]],[corrige('c1',{28:['200','100']},'2026-12-02T10:00:00Z'),corrige('c1',{10:['22/12/2026','23/10/2026']},'2026-12-05T10:00:00Z')],'2026-12-22','parto'],
 ['a cria mudou de mãe e a vaca teve parto lançado depois, na mesma data',[['100'],['200'],['c1',{nasc:'23/10/2026',mae:'100'}]],[corrige('c1',{28:['100','200']},'2026-12-02T10:00:00Z'),parto('100','2026-10-23',{},'2026-12-03T10:00:00Z')],'2026-12-22','parto'],
 ['dois partos perto: aponta o mais próximo',[['100',{ultimo:'28/03/2026'}],['c1',{nasc:'17/12/2026',mae:'100'}]],[],'2026-12-22','parto 5'],
 // Número trocado
 ['lista carregada depois da troca, com a cria ainda no número antigo da mãe',[['100'],['c1',{nasc:'14/09/2026',mae:'99'}]],[troca('99','100','2026-11-01T10:00:00Z')],'2026-12-22','parto'],
 ['lista carregada depois da troca, com parto lançado no número antigo',[['100']],[parto('99','2026-10-01',{},'2026-10-01T10:00:00Z'),troca('99','100','2026-11-01T10:00:00Z')],'2026-12-22','parto'],
 ['a vaca trocou de número depois do parto lançado',[['99']],[parto('99','2026-10-01',{},'2026-10-01T10:00:00Z'),troca('99','100','2026-11-01T10:00:00Z')],'2026-12-22','parto'],
 ['a vaca trocou de número e a cria ficou com o número antigo da mãe',[['99'],['c1',{nasc:'14/09/2026',mae:'99'}]],[troca('99','100','2026-11-01T10:00:00Z')],'2026-12-22','parto'],
 ['a cria trocou de número',[['100'],['c1',{nasc:'14/09/2026',mae:'100'}]],[troca('c1','c9','2026-11-01T10:00:00Z')],'2026-12-22','parto'],
 // Cria cadastrada pelo próprio parto
 ['cria nova cadastrada depois da lista',[['100']],[nova('c1',{nasc:'14/09/2026',mae:'100'},'2026-09-14T10:00:00Z')],'2026-12-22','parto'],
 ['cria que já morreu continua sendo parto',[['100'],['c1',{nasc:'14/09/2026',mae:'100'}]],[{...parto('c1','2026-10-01'),op:'Morte'}],'2026-12-22','parto'],
 // Idade da mãe
 ['mãe com 455 dias',[['100',{nasc:'23/09/2025'}]],[],'2026-12-22','idade'],
 ['mãe com 456 dias',[['100',{nasc:'22/09/2025'}]],[],'2026-12-22','aceita'],
 ['mãe nascida depois da data do parto não é julgada',[['100',{nasc:'01/01/2027'}]],[],'2026-12-22','aceita'],
 ['mãe sem nascimento',[['100',{nasc:null}]],[],'2026-12-22','aceita'],
 ['nascimento da mãe corrigido',[['100',{nasc:'22/01/2026'}]],[corrige('100',{10:['22/01/2026','22/01/2022']},'2026-12-20T10:00:00Z')],'2026-12-22','aceita'],
 ['nova demais e com parto perto: vale o parto',[['100',{nasc:'22/01/2026',ultimo:'01/10/2026'}]],[],'2026-12-22','parto'],
].map(([nome,rebanho,manejos,data,resposta])=>({nome,rebanho,manejos,data,mae:rebanho[0][0]==='99'?'100':rebanho[0][0],resposta}))
// Fazendas sorteadas, com manejos que o aplicativo permite. A mesma semente dá sempre o mesmo caso.
// Aqui cada animal é um só, mude de número quantas vezes mudar: a resposta certa sai dele, não do código testado.
module.exports.sortear=function(semente){
 let x=semente>>>0||1;const dia=864e5,r=()=>{x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;return x/4294967296},n=k=>Math.floor(r()*k),um=a=>a[n(a.length)]
 const D=Date.parse('2026-12-22T00:00:00Z'),iso=t=>new Date(t).toISOString().slice(0,10),br=t=>t==null?null:iso(t).split('-').reverse().join('/')
 // Distâncias perto dos limites da regra aparecem mais.
 const perto=()=>D-um([0,1,3,4,5,60,82,150,268,269,270,271,299,300,365,400,-3,-4,-30,-269,-270])*dia
 const vacas=[],crias=[],manejos=[],vaca=(id,o)=>(vacas.push(o={id,nasc:null,ultimo:null,visto:'',corrigido:null,partos:[],desfeitos:[],...o}),o),cria=(id,nasc,mae)=>{const c={id,nasc,mae};crias.push(c);return c}
 for(const id of ['100','200'])vaca(id,{ultimo:n(3)?null:Math.min(perto(),D),nasc:n(4)?null:D-um([300,454,455,456,457,900,2000])*dia})
 for(let k=n(4);k>0;k--)cria('c'+k,perto(),um(vacas))
 // A lista da fazenda pode ter sido carregada antes de tudo ou no meio do caminho, já com parte das mudanças.
 const lista=()=>[...vacas.map(v=>[v.id,{nasc:br(v.nasc),ultimo:br(v.ultimo)}]),...crias.map(c=>[c.id,{nasc:br(c.nasc),mae:c.mae.id}])],total=n(7),carga=n(4)?0:n(total+1)
 let rebanho=lista(),numero=300
 let hora=Date.parse('2026-12-01T10:00:00Z')
 for(let k=0;k<total;k++){
  if(k===carga)rebanho=lista()
  hora+=dia+n(9e6);const time=new Date(hora).toISOString(),v=um(vacas),c=crias.length?um(crias):null,q=n(8)
  const desfaz=()=>c.mae.desfeitos.push({d:c.nasc,time})
  if(q<2){const d=Math.min(perto(),Math.floor(hora/dia)*dia);manejos.push({op:'Parto',id:v.id,date:iso(d),time,values:{}});v.partos.push({d,time})}
  else if(q===2&&c){const d=perto();if(d!==c.nasc){manejos.push({corrige:c.id,campos:{10:[br(c.nasc),br(d)]},time});desfaz();c.nasc=d}}
  else if(q===3&&c){if(v!==c.mae){manejos.push({corrige:c.id,campos:{28:[c.mae.id,v.id]},time});desfaz();c.mae=v}}
  else if(q===4){const d=Math.min(perto(),Math.floor(hora/dia)*dia);if(d!==v.ultimo){manejos.push({corrige:v.id,campos:{69:[br(v.ultimo),br(d)]},time});v.ultimo=d;v.visto=time;v.corrigido={d,time}}}
  // Trocar o número, ou voltar ao que era dela. O aplicativo não deixa dar a outra vaca um número já usado.
  else if(q===5){const para=v.antes&&n(3)===0?v.antes:String(numero++);manejos.push({troca:v.id,para,time});v.antes=v.id;v.id=para}
  else if(q===6){const d=Math.min(perto(),Math.floor(hora/dia)*dia),nova=cria('c'+(10+manejos.length),d,v);manejos.push({nova:nova.id,ficha:{nasc:br(d),mae:v.id},time})}
  else if(q===7&&c){const para=c.id+'n';manejos.push({troca:c.id,para,time});c.id=para}
 }
 const v=um(vacas),vale=(d,time)=>!v.desfeitos.some(u=>u.d===d&&u.time>time),datas=crias.filter(c=>c.mae===v).map(c=>c.nasc)
 if(v.ultimo!=null&&vale(v.ultimo,v.visto))datas.push(v.ultimo)
 for(const p of v.partos)if(vale(p.d,p.time)&&!(v.corrigido&&p.time<v.corrigido.time&&p.d>v.corrigido.d))datas.push(p.d)
 const longe=datas.map(d=>Math.abs(D-d)/dia)
 const cedo=longe.filter(a=>a>3&&a<270).sort((a,b)=>a-b)[0]
 return {nome:'fazenda sorteada '+semente,rebanho,manejos,data:iso(D),mae:v.id,resposta:cedo?'parto '+cedo:v.nasc!=null&&(D-v.nasc)/dia<456?'idade':'aceita'}
}
