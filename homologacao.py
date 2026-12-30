"""Prévia completa para homologar: Curral e Central em uma página só, com rebanho inventado e nuvem simulada.

python3 homologacao.py [pasta]     gera index.html e catalogo.json (padrão: privado/homologacao, fora do GitHub)

É o mesmo código que iria ao ar. Só a rede é trocada: nenhuma chamada sai da página.
"""
from pathlib import Path
import json,re,shutil,sys
import versao
base=Path(__file__).resolve().parent
ler=lambda f:(base/f).read_text(encoding='utf-8')
cols=json.loads(ler('exemplo.json'))[0]
ANTES=r'''
(function(){
 var VERSAO='__VERSAO__',DIA=864e5,dia=n=>{const d=new Date(Date.now()-n*DIA);return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)},br=n=>dia(n).split('-').reverse().join('/')
 // Sem armazenamento liberado, a prévia usa a memória da página.
 let guarda=null;try{localStorage.setItem('hm.t','1');localStorage.removeItem('hm.t')}catch(e){guarda={}}
 if(guarda)Object.defineProperty(window,'localStorage',{value:{getItem:k=>k in guarda?guarda[k]:null,setItem:(k,v)=>{guarda[k]=String(v)},removeItem:k=>{delete guarda[k]},key:i=>Object.keys(guarda)[i],get length(){return Object.keys(guarda).length}}})
 const limpa=()=>{const l=[];for(let i=0;i<localStorage.length;i++)l.push(localStorage.key(i));for(const k of l)if(/^(hm\.|rp\.curral\.homologacao|rp\.auth\.1$)/.test(k))localStorage.removeItem(k)}
 const COLS=__COLS__,A='FAZENDA TESTE',B='FAZENDA TESTE B',BA='00000000-0000-4000-8000-00000000000a',BB='00000000-0000-4000-8000-00000000000b'
 let n=0;const uuid=()=>'00000000-0000-4000-9000-'+String(++n).padStart(12,'0')
 function rebanho(f){
  const r=(id,sexo,o)=>Object.assign(Array(COLS.length).fill(null),{0:f,1:sexo,8:id,13:'Multípara',14:'NELORE',21:'Pasto do Açude',24:'REPRODUÇÃO',42:'Multíparas 01',59:'Multíparas 01',10:br(2200)},o)
  const chip=k=>'076'+String(k).padStart(12,'0')
  if(f===B)return [r('3087','FÊMEA',{21:'Retiro'}),r('3088','FÊMEA',{21:'Retiro'}),r('3089','FÊMEA',{21:'Retiro'}),r('T9','MACHO',{13:'Touro'})]
  return [r('3081','FÊMEA',{4:chip(3081)}),r('3082','FÊMEA',{4:chip(3082)}),r('3083','FÊMEA'),r('3084','FÊMEA'),r('3085','FÊMEA',{4:chip(3085)}),r('3086','FÊMEA'),
   r('3087','FÊMEA',{4:chip(3087)}),r('3088','FÊMEA'),r('3089','FÊMEA',{4:chip(3089)}),r('3090','FÊMEA'),
   r('3091','FÊMEA',{69:br(40)}),r('3092','FÊMEA'),r('3093','FÊMEA'),r('3094','FÊMEA',{21:'VACAS ENTOURADAS '+br(56).replace(/\//g,'.'),42:null,59:null}),r('3095','FÊMEA',{21:'VACAS ENTOURADAS '+br(56).replace(/\//g,'.'),42:null,59:null}),
   r('4501','FÊMEA',{13:'Novilha',42:'Novilhas 02',59:'Novilhas 02',10:br(800)}),r('4502','FÊMEA',{13:'Novilha',42:'Novilhas 02',59:'Novilhas 02',10:br(790)}),
   r('9001','FÊMEA',{13:'Bezerra',10:br(40),28:'3091',27:'TOURO TESTE 1',42:null,59:null,24:null,48:br(40),49:31}),
   ...Array.from({length:24},(_,i)=>r('60'+String(i+1).padStart(2,'0'),'FÊMEA',i<16?{}:{13:'Novilha',42:'Novilhas 02',59:'Novilhas 02',10:br(800)})),
   r('8801','MACHO',{13:'Garrote',24:'ENGORDA',42:null,59:null,10:br(420),50:br(20),51:268}),r('T1','MACHO',{13:'Touro',42:null,59:null})]
 }
 // Fichas de IATF: um lote com DG feito e outro ainda esperando, com códigos e recados como nas planilhas.
 function fichas(){
  const l=(i,dg,bull,d,raw)=>({id:'60'+String(i).padStart(2,'0'),dg,bull,date:dia(d),raw,tech:'Técnico teste',ecc:'3.00',sheet:'IATF',updated:dia(1)+'T10:00:00.000Z'}),a='VACAS PARIDAS ROT 01',b='NOVILHAS LOTE II'
  return ['1','1','1','1','1','1','1','1','0','0','0','0B','0D','SDG'].map((x,i)=>l(i+1,x,i%2?'TOURO TESTE 1':'TOURO TESTE. 1',55,a)).concat(l(15,'DESCARTE',null,55,a),l(16,'-','FALTOU NO D8',55,a),[17,18,19,20,21,22,23,24].map(i=>l(i,'','TOURO TESTE 2',20,b)))
 }
 function manejos(){
  const s=(d,op,recs,ident)=>({envio:uuid(),base:BA,farm:A,date:dia(d),team:'Equipe teste',ops:[op],filters:{},start:dia(d)+'T10:00:00.000Z',end:dia(d)+'T12:00:00.000Z',expected:recs.length,guia:{modo:'usual',regras:{}},records:recs.map((x,i)=>({local:'Pasto do Açude',loteIA:'Multíparas 01',loteReprodutivo:'Multíparas 01',tipo:'Multípara',sexo:'FÊMEA',matrizRaca:'NELORE',rfid:null,issues:[],time:dia(d)+'T10:'+('0'+i).slice(-2)+':00.000Z',...x})),...(ident?{ident}:{})})
  const chip=k=>'076'+String(k).padStart(12,'0'),t={Touro:'TOURO TESTE 1',Inseminador:'Técnico teste',Cio:'CIO',GnRH:'NÃO'},v=(id,values,o)=>({id,values,...o})
  // Vacas para diagnosticar: inseminadas há 45 dias.
  const d0=s(56,'D0',['3081','3082','3083','3084'].map(k=>v(k,{Protocolo:'11','Ordem IATF':'IATF1',ECC:'3.00',Ciclicidade:'Cíclica','Lote IATF':'Multíparas 01',Categoria:'Multípara'},{rfid:['3081','3082'].includes(k)?chip(k):null})))
  const ia=s(46,'IATF',['3081','3082','3083','3084'].map(k=>v(k,{...t},{d0Ref:d0.envio,rfid:['3081','3082'].includes(k)?chip(k):null})))
  // Prenhas no fim da gestação: prontas para lançar parto, simples ou de gêmeos.
  const ia2=s(286,'IATF',['3087','3088','3089'].map(k=>v(k,{...t},{rfid:k==='3088'?null:chip(k)}))),dg2=s(250,'DG 30–60',['3087','3088','3089'].map(k=>v(k,{Resultado:'1 · Prenhe'},{iaRef:ia2.envio,dgStage:'initial',rfid:k==='3088'?null:chip(k)})))
  // Prenha de monta natural.
  const mn=s(60,'DG 30–60',[v('3090',{Resultado:'1 · Prenhe','Idade gestacional':'90','Unidade gestacional':'dias','Duração gestacional':'290','Reprodutor natural':'T1','Origem da prenhez':'Repasse'},{iaRef:'natural',dgStage:'initial'})])
  // Parto de gêmeos já recebido: uma com brinco, outra sem.
  const p=22,cod='3092-'+dia(p),ficha=(id,sexo,kg)=>Object.assign(Array(COLS.length).fill(null),{0:A,1:sexo,8:id,10:br(p),12:br(p),14:'NELORE',21:'Pasto do Açude',28:'3092',48:br(p),49:kg}),novo=(uid,id,f,seg)=>({uid,tipo:'novo',antes:null,depois:{id,rfid:null},motivo:'Nascimento',time:dia(p)+'T10:00:0'+seg+'.000Z',date:dia(p),team:'Equipe teste',ficha:f})
  const parto=s(p,'Parto',[v('3092',{'Crias do parto':'2','Brinco da cria':'9002','Sexo da cria':'Fêmea','Peso ao nascer (kg)':'27','Condição':'Viva','Tipo de parto':'Normal','Brinco da 2ª cria':cod,'Sexo da 2ª cria':'Macho','Peso ao nascer da 2ª cria (kg)':'25','Condição da 2ª cria':'Viva'})])
  parto.ident=[novo('cria:'+parto.envio+':3092','9002',ficha('9002','FÊMEA',27),1),novo('cria:'+parto.envio+':3092:2',cod,ficha(cod,'MACHO',25),2)]
  // Vazias com destino.
  const vz=s(12,'DG 30–60',[v('3093',{Resultado:'0 · Vazia','Ciclicidade DG':'NÃO','Destino da matriz':'Descarte'},{iaRef:'',dgStage:'initial'}),v('3086',{Resultado:'0 · Vazia','Ciclicidade DG':'SIM','Destino da matriz':'Monta natural'},{iaRef:'',dgStage:'initial'})])
  return [vz,parto,ia,d0,mn,dg2,ia2]
 }
 const novaNuvem=()=>({versao:VERSAO,linhas:[[A,BA],[B,BB]].map(([f,e])=>({envio:e,tipo:'rebanho',fazenda:f,criado:dia(20)+'T09:00:00Z',titular:'homologacao',dados:[COLS,rebanho(f)]})).concat(manejos().reverse().map(x=>({envio:x.envio,tipo:'sessao',fazenda:x.farm,dados:x})))})
 const H=window.HM={rede:localStorage.getItem('hm.rede')!=='0',limpa,A,
  ler(){try{return JSON.parse(localStorage.getItem('hm.nuvem'))}catch(e){return null}},gravar(d){localStorage.setItem('hm.nuvem',JSON.stringify(d))},
  recomecar(){limpa();try{sessionStorage.removeItem('hm.central')}catch(e){}window.onbeforeunload=null;location.reload()},
  aviso(t){const a=document.getElementById('hmAviso');if(!a)return;a.textContent=t;a.hidden=false;clearTimeout(a.t);a.t=setTimeout(()=>{a.hidden=true},5200)}}
 if(H.ler()?.versao!==VERSAO){limpa();H.rede=true;H.gravar(novaNuvem())}
 localStorage.setItem('rp.auth.1',JSON.stringify({user:{id:'homologacao',email:'teste@fazenda-teste'},access_token:'simulado',expires_at:9e12}))
 if(localStorage.getItem('rp.curral.homologacao.selected')===null)localStorage.setItem('rp.curral.homologacao.selected',A)
 try{Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>H.rede})}catch(e){}
 const real=window.fetch.bind(window),resp=(status,x)=>({ok:status<300,status,json:async()=>JSON.parse(JSON.stringify(x??[]))})
 window.fetch=async(u,o)=>{
  const url=decodeURIComponent(String(u?.url||u))
  if(/^(\.\/)?catalogo\.json/.test(url))return real(u,o)
  if(!H.rede)throw TypeError('Failed to fetch')
  const d=H.ler(),q=k=>url.match(new RegExp('[?&]'+k+'=eq\\.([^&]+)'))?.[1]
  if(/rp_curral_pacotes/.test(url)){
   if(o?.method==='POST'){const b=JSON.parse(o.body);if(d.linhas.some(x=>x.envio===b.envio))return resp(409);d.linhas.push({...b,titular:'homologacao',criado:new Date().toISOString()});H.gravar(d);return resp(201)}
   let l=d.linhas.slice().reverse();if(q('tipo'))l=l.filter(x=>x.tipo===q('tipo'));if(q('envio'))l=l.filter(x=>x.envio===q('envio'));if(q('fazenda'))l=l.filter(x=>x.fazenda===q('fazenda'))
   const pula=+(url.match(/offset=(\d+)/)?.[1]||0),lim=+(url.match(/limit=(\d+)/)?.[1]||1000);return resp(200,l.slice(pula,pula+lim))
  }
  if(/rp_central_fichas/.test(url)&&o?.method!=='POST')return resp(200,q('fazenda')===A&&!+(url.match(/offset=(\d+)/)?.[1]||0)?[{fazenda:A,fichas:fichas()}]:[])
  if(/rp_curral_fazendas/.test(url))return resp(200,d.linhas.filter(x=>x.tipo==='rebanho').map(x=>({envio:x.envio,fazenda:x.fazenda,animais:x.dados[1].length,criado:x.criado})))
  return resp(200,[])
 }
 // O visualizador pode bloquear as janelas do navegador: a pergunta aparece no aviso e segue como sim.
 window.confirm=t=>{H.aviso('Perguntou: '+t+' (na prévia, segue como sim)');return true}
 window.alert=t=>H.aviso(t)
})();
'''
DEPOIS=r'''
/* Prévia: as duas páginas alternam no botão, e as cópias offline ficam junto do resto. */
central=false;try{central=sessionStorage.getItem('hm.central')==='1'}catch(e){}
updateMode=function(){document.body.classList.toggle('central',central);document.querySelector('.brand small').textContent=central?'CENTRAL':'CURRAL';home=central?dashboard:fieldHome;alternate='';document.querySelectorAll('#hmModo button').forEach((b,i)=>b.setAttribute('aria-pressed',String(central===(i===1))));$('hmRede').setAttribute('aria-pressed',String(!HM.rede));$('hmRede').textContent=HM.rede?'Simular sem internet':'Sem internet · religar'}
const hmGuarda=(pre)=>async(k,v)=>{const c='hm.'+pre+'.'+k;if(v){localStorage.setItem(c,JSON.stringify(v));return}return JSON.parse(localStorage.getItem(c)||'null')}
const hmHerd=hmGuarda('herd'),hmDesk=hmGuarda('desk')
herdCache=(data,farm)=>hmHerd(farm||'_',data)
deskData=(slot,data)=>hmDesk(slot,data)
updatePanel=()=>'<p class="dim">Prévia da versão '+displayedVersion()+' · dados inventados</p>';installButton=()=>'';checkApp=async()=>{};install=()=>{}
const hmBoot=boot
boot=async function(){
 if(!central&&!(await herdCache(null,localStorage.getItem(storeKey+'.selected')||HM.A).catch(()=>null))){
  storeKey='rp.curral.'+userId();await hmBaixa(localStorage.getItem(storeKey+'.selected')||HM.A)
 }
 return hmBoot()
}
async function hmBaixa(f){const h=HM.ler().linhas.find(x=>x.tipo==='rebanho'&&x.fazenda===f),p={envio:h.envio,titular:'homologacao',dados:h.dados};await prepareCycles(p,f,userId());await herdCache(p,f);return p}
async function hmModo(c){
 if(!central&&sessions[0]&&!sessions[0].end&&c)HM.aviso('Há um manejo aberto. Ele chega à Central depois de encerrar.')
 if(!leave())return
 if(!central)await sendPending()
 else if(HM.rede){storeKey='rp.curral.'+userId();await hmBaixa(localStorage.getItem(storeKey+'.selected')||HM.A)}
 central=c;try{sessionStorage.setItem('hm.central',c?'1':'')}catch(e){}
 updateMode();window.scrollTo(0,0);await boot()
}
function hmRede(){HM.rede=!HM.rede;localStorage.setItem('hm.rede',HM.rede?'1':'0');updateMode();HM.aviso(HM.rede?'Internet de volta. A fila é enviada agora.':'Sem internet. O que for lançado fica na fila do aparelho.');if(HM.rede)dispatchEvent(new Event('online'))}
function hmChip(){
 const list=tagPlan().rows.filter(r=>r[4]),code=list[Math.floor(Math.random()*list.length)][4]
 const el=$('qbMother')&&!$('qbMother').disabled?$('qbMother'):$('qeAnimal')&&!$('qeAnimal').disabled?$('qeAnimal'):$(central?'animalSearch':'q')
 if(!el||!el.isConnected)return HM.aviso('Abra uma tela que peça o animal e leia de novo.')
 el.focus();el.value=code;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}))
}
updateMode();boot()
'''
BARRA='''<div id="hmBar"><p>PRÉVIA __VERSAO__ · dados inventados</p><div id="hmModo"><button type="button" onclick="hmModo(false)">Curral</button><button type="button" onclick="hmModo(true)">Central</button></div><div id="hmTools"><button type="button" id="hmRede" onclick="hmRede()">Simular sem internet</button><button type="button" onclick="hmChip()">Simular chip</button><button type="button" onclick="HM.recomecar()">Recomeçar</button></div></div><div id="hmAviso" role="status" hidden></div>'''
ESTILO='''#hmBar{max-width:850px;margin:auto;padding:8px 14px 4px;font-family:inherit}#hmBar p{margin:0 0 6px;font-size:12px;color:#ffb638;letter-spacing:.02em}#hmBar div{display:flex;gap:8px;margin-bottom:6px}#hmBar button{min-height:42px;flex:1;width:auto;margin:0;padding:4px 8px;font-size:14px;border-radius:12px}#hmTools button{font-size:13px;min-height:38px}#hmBar [aria-pressed=true]{background:#ffb638;border-color:#ffb638;color:#1c160d}body.central #hmBar{max-width:none}
body.brete #hmBar{padding-top:4px}body.brete #hmBar p,body.brete #hmModo{display:none}body.brete .br{--top:52px}body.brete:has(#capture) #hmBar{display:none}body.brete:has(#capture) .br{--top:0px}
#hmAviso{position:fixed;left:12px;right:12px;bottom:14px;z-index:99;max-width:620px;margin:auto;padding:13px 16px;border-radius:14px;background:#fff;color:#14181c;font-size:15px;line-height:1.35;box-shadow:0 6px 30px #000a}#hmAviso[hidden]{display:none}'''
def gerar(pasta):
    v=versao.le()['curralVersion'];html=ler('dist/central.html');js=ler('dist/nuvem.js')
    carimbo=v+'-'+__import__('hashlib').sha256((html+js+ANTES+DEPOIS).encode()).hexdigest()[:8]
    js=re.sub(r'[a-z0-9]{20}\.supabase\.co','nuvem.simulada',js);js=re.sub(r'sb_publishable_[A-Za-z0-9_-]+','simulada',js)
    js=js.rstrip();assert js.endswith('\nboot()');js=js[:-len('boot()')]
    fim='<script src="config.js"></script><script src="nuvem.js"></script></html>';assert html.count(fim)==1
    html=html.replace(fim,'<script>window.RP={url:"https://nuvem.simulada"}\n'+js.replace('</script','<\\/script').replace('navigator.serviceWorker','undefined')+'\n'+DEPOIS+'</script></html>')
    a=html.index('<script id="db"');html=html[:a]+'<script>'+ANTES.replace('__COLS__',json.dumps(cols,ensure_ascii=False)).replace('__VERSAO__',carimbo)+'</script>'+html[a:]
    html=html.replace('</style>',ESTILO+'</style>',1).replace('<title>REPROGEN Central</title>','<title>REPROGEN '+v+' · Prévia de homologação</title><meta name="claude:search" content="Prévia navegável do REPROGEN Curral e da REPROGEN Central, com rebanho inventado e nuvem simulada. Serve para testar no celular parto de gêmeos, cria sem brinco, diagnóstico de matriz vazia com destino, lançamentos rápidos, consulta de animais e envio sem internet. Tela escura com dourado. Aplicativo de manejo de gado, IATF e curral.">')
    html=re.sub(r'<link rel="(manifest|icon)"[^>]*>','',html)
    assert html.count('</style><header>')==1;html=html.replace('</style><header>','</style>'+BARRA.replace('__VERSAO__',v)+'<header>')
    sobra=re.findall(r'.{40}supabase\.co|.{20}sb_publishable.{10}',html);assert not sobra,'a prévia não pode conhecer a nuvem de verdade: '+str(sobra)
    pasta=Path(pasta);pasta.mkdir(parents=True,exist_ok=True);(pasta/'index.html').write_text(html,encoding='utf-8');shutil.copy(base/'dist/catalogo.json',pasta/'catalogo.json');return pasta/'index.html'
if __name__=='__main__':print(gerar(sys.argv[1] if len(sys.argv)>1 else base/'privado/homologacao'))
