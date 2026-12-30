// Estação reprodutiva de cada fazenda, com início (de) e fim (até). Só as inseminações dentro do período entram na conta dela.
// Ano sem período gravado segue de julho a junho. A escolha vai para a nuvem como atualização de cadastro e vale em todos os aparelhos da conta.
const foraDoPeriodo='Fora do período'
function diaEstacao(iso){return /^\d{4}-\d\d-\d\d$/.test(iso)?frStamp(iso):null}
function nomeEstacao(de,ate){const a=+de.slice(0,4),b=+ate.slice(0,4);return a===b?String(a):a+'/'+String(b).slice(-2)}
function periodoValido(p){
 const a=diaEstacao(p?.de),b=diaEstacao(p?.ate)
 return a!=null&&b!=null&&b>a&&b-a<=366*864e5
}
// A última gravação de cada estação vale. Períodos de estações diferentes não se cruzam.
function estacoesDe(farm){
 const nomes=new Map()
 // As recebidas vêm da mais nova para a mais velha.
 for(const t of received.filter(t=>t.farm===farm&&t.end&&t.estacao).reverse().sort((a,b)=>a.end<b.end?-1:a.end>b.end?1:0)){
  const p=t.estacao
  if(p.remover)nomes.delete(p.nome)
  else if(periodoValido(p))nomes.set(nomeEstacao(p.de,p.ate),{nome:nomeEstacao(p.de,p.ate),de:p.de,ate:p.ate,a:diaEstacao(p.de),b:diaEstacao(p.ate)})
 }
 return [...nomes.values()].sort((x,y)=>x.a-y.a)
}
function estacaoPadrao(d){const t=new Date(d),a=t.getUTCFullYear()-(t.getUTCMonth()<6?1:0);return a+'/'+String(a+1).slice(2)}
function estacaoDe(d,periodos=[]){
 if(d==null||!Number.isFinite(d)||d<0)return ''
 const p=periodos.find(p=>d>=p.a&&d<=p.b);if(p)return p.nome
 const nome=estacaoPadrao(d)
 return periodos.some(p=>p.nome===nome)?foraDoPeriodo:nome
}
// A mais nova primeiro. O que ficou fora do período nunca abre sozinho.
function ordenaEstacoes(nomes){return [...new Set(nomes.filter(Boolean))].sort((a,b)=>(a===foraDoPeriodo)-(b===foraDoPeriodo)||(a<b?1:-1))}
function limitesEstacao(farm,nome){
 const p=estacoesDe(farm).find(p=>p.nome===nome);if(p)return p
 const ano=+String(nome||'').slice(0,4)||+estacaoPadrao(dayStamp(localDay())).slice(0,4)
 return {nome:ano+'/'+String(ano+1).slice(2),de:ano+'-07-01',ate:ano+1+'-06-30',padrao:true}
}
function estacaoAtual(farm){const hoje=dayStamp(localDay()),a=estacoesDe(farm);return limitesEstacao(farm,(a.find(p=>hoje>=p.a&&hoje<=p.b)||a.filter(p=>p.a<=hoje).at(-1))?.nome||estacaoPadrao(hoje))}
function brEstacao(iso){return iso.split('-').reverse().join('/')}
// k separa os formulários da tela: um por fazenda na lista e um na Visão geral.
function estacaoPanel(farm,k,nome){
 const p=nome&&nome!==foraDoPeriodo?limitesEstacao(farm,nome):estacaoAtual(farm)
 return '<details class="estacao" id="estacao'+k+'"><summary>Ajustar estação · '+esc(p.nome)+'<small> · '+brEstacao(p.de)+' a '+brEstacao(p.ate)+(p.padrao?' · padrão':'')+'</small></summary>'+
 '<p>Só as inseminações deste período entram na conta. Para outra estação, mude as duas datas.</p><div class="columns"><label>De<input type="date" id="estacaoDe'+k+'" value="'+p.de+'"></label><label>Até<input type="date" id="estacaoAte'+k+'" value="'+p.ate+'"></label></div>'+
 btn('Salvar período',"salvarEstacao('"+k+"')",'primary')+(p.padrao?'':btn('Voltar ao padrão',"salvarEstacao('"+k+"',true)"))+'<p id="estacaoMsg'+k+'" role="status"></p></details>'
}
// Inseminação em ano com período gravado, mas antes do início ou depois do fim: não some, fica à vista.
function foraEstacao(r){
 const a=(r.events||[]).filter(e=>e.season===foraDoPeriodo)
 return a.length&&r.season!==foraDoPeriodo?btn(num(a.length)+(a.length===1?' inseminação':' inseminações')+' fora do período da estação · Conferir',choice(foraDoPeriodo,a),'legend gold'):''
}
let gravandoEstacao=false
async function salvarEstacao(k,remover=false){
 const aviso=t=>{if($('estacaoMsg'+k))$('estacaoMsg'+k).textContent=t},h=k==='V'?inspected?.h:herdOptions[+k]
 if(!h||gravandoEstacao)return
 const p={de:$('estacaoDe'+k).value,ate:$('estacaoAte'+k).value}
 if(!periodoValido(p))return aviso('Confira as datas: o fim vem depois do início, e a estação tem até um ano.')
 const nome=nomeEstacao(p.de,p.ate),salvas=estacoesDe(h.fazenda),antes=salvas.find(x=>x.nome===nome)
 if(remover&&!antes)return aviso('Não há período gravado para '+nome+'.')
 if(!remover){
  if(antes&&antes.de===p.de&&antes.ate===p.ate)return aviso('Este período já está gravado.')
  const cruza=salvas.find(x=>x.nome!==nome&&diaEstacao(p.de)<=x.b&&diaEstacao(p.ate)>=x.a)
  if(cruza)return aviso('Este período cruza com a estação '+cruza.nome+', de '+brEstacao(cruza.de)+' a '+brEstacao(cruza.ate)+'.')
 }
 const t={...registryPack(h.fazenda,h.envio,[]),estacao:remover?{nome,remover:true}:p}
 gravandoEstacao=true;aviso('Gravando…')
 try{await cloud('',{envio:t.envio,tipo:'sessao',fazenda:t.farm,dados:t})}
 catch{return aviso('Não foi gravado. A Central precisa de internet para ajustar a estação.')}
 finally{gravandoEstacao=false}
 received=[t,...received]
 deskData('sessions',{result:received,stamp:new Date().toISOString()}).catch(()=>{})
 if(inspected?.h.fazenda===h.fazenda){rpState.season=remover?null:nome;syncIdentity();reproPanel()}
 if(k!=='V')renderFarmBoard()
 if($('estacao'+k))$('estacao'+k).open=true
 aviso(remover?'Voltou ao padrão, de julho a junho.':'Gravado. Estação '+nome+', de '+brEstacao(p.de)+' a '+brEstacao(p.ate)+'.')
}
