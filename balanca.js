// Balança eletrônica por Bluetooth comum, Bluetooth de baixa energia ou cabo. O Curral só escuta: nenhum comando vai para a balança.
// O peso entra sozinho quando para de mexer. Quem confirma é a pessoa, e o que ela digitou nunca é trocado.
var scale={on:0,kg:null,t:0,stable:false,seen:[],armed:true,used:0,timer:0,raw:'',odd:false,msg:'',open:false,data:false}
const scaleEmpty=30,scaleHold=1000,scaleSingle=1600,bleServices=['6e400001-b5a3-f393-e0a9-e50e24dcca9e','49535343-fe7d-4ae5-8fa9-9fafd205e455',0xffe0,0xfff0,0xffb0,0xffd0,0x18f0,0x181d]
// Uma linha vira peso, chip ou os dois. Sem certeza do que chegou, devolve nada e a tela mostra o texto.
function readScale(line){
 const raw=String(line??'')
 // Toledo P03: três letras de estado, seis números do peso e seis da tara.
 const p=raw.match(/\x02([\s\S])([\s\S])([\s\S])([ \d]{6})([ \d]{6})/)
 const bits=(i,mask,want)=>(p[i].charCodeAt(0)&mask)===want
 if(p&&/\d$/.test(p[4])&&bits(1,0x60,0x20)&&bits(2,0x30,0x30)&&bits(3,0x60,0x60)){
  const a=p[1].charCodeAt(0)&7,b=p[2].charCodeAt(0)
  return {chip:'',kg:b&2?0:Math.round(Number(p[4])*10**(2-a)*1000)/1000,stable:!(b&12)}
 }
 let t=raw.replace(/[\x00-\x1f\x7f-\xff]/g,' ').replace(/\d+[/:]\d+([/:]\d+)?/g,' '),chip=''
 t=t.replace(/(^|[^\d])((?:[A-Z]{2}[ _])?\d{3}[ _]?\d{12})(?!\d)/i,(m,a,c)=>{chip=readChip(c.replace(/_/g,' '));return chip?a+' ':m})
 t=t.replace(/\d{9,}/g,' ')
 if(/\d\s*(lb|@)/i.test(t))return chip?{chip,kg:null,stable:null}:null
 const all=[...t.matchAll(/([-+]?)\s*(\d{1,7}(?:[.,]\d{1,3})?)(\s*kg)?/gi)],units=all.filter(m=>m[3]),pick=units[0]||(all.length===1?all[0]:all.length===2&&!Number(all[0][2].replace(',','.'))?all[1]:null)
 const kg=pick?pick[1]==='-'?0:Number(pick[2].replace(',','.')):null
 if(kg===null||kg>5000)return chip?{chip,kg:null,stable:null}:null
 const stable=/\bST\b|^\s*S\s+S\b/i.test(t)?true:/\b(US|MO)\b|^\s*S\s+D\b/i.test(t)?false:null
 return {chip,kg,stable}
}
// Junta os pedaços que chegam e entrega linha por linha. Tru-Test fecha com colchete, Toledo com ETX, o resto com Enter.
function lineReader(give){
 let buf='',timer=0
 const flush=()=>{const l=buf;buf='';if(/[0-9a-z]/i.test(l))give(l)}
 return text=>{
  clearTimeout(timer);buf+=text
  for(let m;(m=buf.match(/[\r\n\x03\]]/));){const l=buf.slice(0,m.index);buf=buf.slice(m.index+1);if(/[0-9a-z]/i.test(l))give(l)}
  if(buf.length>300)buf=buf.slice(-100)
  if(buf)timer=setTimeout(flush,300)
 }
}
function scaleLine(line){
 const r=readScale(line);scale.data=true
 // Sobra de conferência depois do Enter da Toledo não é leitura.
 if(!r){if(line.replace(/[^\w]/g,'').length>2){scale.raw=line;scale.odd=scale.kg===null;paintScale()}return}
 scale.odd=false
 if(r.chip)deliverChip(r.chip,()=>{},line)
 if(r.kg!==null)scaleKg(r.kg,r.stable)
}
function scaleKg(kg,stable,now=Date.now()){
 // Peso igual ao do animal que acabou de passar não conta: pode ser a mesma pesagem repetida.
 const single=()=>{if(Math.abs(kg-scale.used)>1)scale.armed=true;settleScale()}
 clearTimeout(scale.timer)
 if(now-scale.t>=scaleSingle)scale.seen=[]
 scale.t=now;scale.kg=kg;scale.stable=false
 // O próximo peso só vale depois que o animal anterior desce.
 if(kg<=Math.max(scaleEmpty,scale.used*.25)){scale.armed=true;scale.used=0}
 scale.seen.push([now,kg]);scale.seen=scale.seen.filter(x=>now-x[0]<=3000)
 // Parado é o último segundo inteiro sem mudar, seja a balança rápida ou lenta para mandar.
 const back=scale.seen.slice().reverse(),k=back.findIndex(x=>now-x[0]>=scaleHold),even=n=>{const v=back.slice(0,n).map(x=>x[1]);return Math.max(...v)-Math.min(...v)<=Math.max(1,kg*.005)}
 if(kg>scaleEmpty&&stable!==false&&(stable===true&&back.length>1&&even(2)||k>0&&even(k+1)))settleScale()
 else{
  // Balança que só manda o peso gravado envia uma vez e se cala.
  if(kg>scaleEmpty&&stable!==false&&scale.seen.length===1)scale.timer=setTimeout(single,scaleSingle)
  paintScale()
 }
}
function settleScale(){scale.stable=true;scaleToForm();paintScale()}
function kgText(n){return String(Math.round(n*10)/10).replace('.',',')}
function kgInput(){return page==='work'&&ask&&$('capture')?$('v'+fieldNames(sessions[0]).indexOf('Peso (kg)')):null}
// O peso acompanha a balança até alguém digitar outro ou confirmar.
function scaleToForm(){
 const el=scale.on&&scale.stable&&scale.armed&&Date.now()-scale.t<4000?kgInput():null
 if(!el||el.value&&el.value!==ask.balanca)return
 ask.balanca=kgText(scale.kg);el.value=ask.balanca;dirty=true;paintOk()
}
function scaleSaved(values){
 const mine=!!ask?.balanca&&values['Peso (kg)']===ask.balanca
 if(mine||scale.on&&scale.kg>scaleEmpty){scale.used=scale.kg||0;scale.armed=false}
 return mine
}
function scaleText(){
 if(!scale.on)return scale.msg?'balança desligou':''
 const el=kgInput()
 if(scale.kg===null)return 'balança ligada'
 if(!scale.armed)return 'espere a balança esvaziar'
 if(el?.value&&el.value===ask.balanca&&scale.stable)return '✓ da balança'
 return 'balança: '+kgText(scale.kg)+(scale.stable?'':'…')
}
function paintScale(){
 const now=$('scNow'),box=$('scBox')
 if(now){now.textContent=scaleText();now.className=scale.stable&&scale.armed?'parado':''}
 if(!box)return
 const nav=typeof navigator==='undefined'?{}:navigator
 const ways=[nav.serial&&['Procurar balança',"connectScale('serial')"],nav.bluetooth&&[nav.serial?'Procurar em Bluetooth LE':'Procurar balança',"connectScale('ble')"]].filter(Boolean)
 $('scBtn').hidden=scale.open||!!scale.on;box.hidden=!scale.open&&!scale.on
 box.className='rdBox'+(scale.on&&scale.kg!==null?' good':scale.odd?' odd':'')
 const buttons=list=>list.map(([t,f],i)=>btn(t,f,i?'brSaleLine':'')).join('')
 box.innerHTML=scale.on?scale.kg!==null?'<b>✓ Balança: '+kgText(scale.kg)+' kg</b><span>'+(scale.stable?'Peso parado. ':scale.kg<=scaleEmpty?'Vazia. ':'Mexendo. ')+'No animal, ele entra sozinho quando parar.</span>':
  scale.odd?'<b>A balança respondeu em um formato novo</b><span>Veio: '+esc(scale.raw.replace(/[\x00-\x1f\x7f-\xff]/g,'·').slice(0,60))+'</span><span>Mande um print desta tela. O peso pode ser digitado.</span>':
  '<b>Balança ligada, sem peso ainda</b><span>Ponha um peso nela. Se nada aparecer, ative na balança o envio do peso (saída serial ou Bluetooth).</span>':
 ways.length?'<b>'+(scale.msg||'Ligar a balança')+'</b><span>Primeiro pareie a balança no Bluetooth do celular.</span>'+buttons(ways):
 '<b>Este aparelho não liga direto na balança</b><span>No Android, use o Chrome atualizado. No computador, Chrome ou Edge. O peso pode ser digitado.</span>'
}
function openScaleBox(){scale.open=true;paintScale();$('scBox').scrollIntoView?.({block:'center'})}
async function connectScale(kind){
 scale.msg=''
 try{
  if(kind==='ble')await openBle(await navigator.bluetooth.requestDevice({acceptAllDevices:true,optionalServices:bleServices}))
  else await openSerial(await navigator.serial.requestPort())
 }catch(e){scale.msg=e?.name==='NotFoundError'?'Nenhuma balança escolhida':'Não consegui ligar. Confira se ela está ligada e perto.'}
 paintScale()
}
function scaleUp(){Object.assign(scale,{on:scale.on+1,kg:null,t:0,seen:[],stable:false,armed:true,used:0,odd:false,msg:''});paintScale()}
function scaleDown(){scale.on=Math.max(0,scale.on-1);if(!scale.on){clearTimeout(scale.timer);Object.assign(scale,{stable:false,kg:null,msg:'A balança desligou'})}paintScale()}
const latin=b=>String.fromCharCode(...new Uint8Array(b.buffer||b,b.byteOffset||0,b.byteLength))
async function openSerial(port){
 await port.open({baudRate:9600});try{localStorage.setItem('rp-balanca','serial')}catch{}
 scaleUp();const feed=lineReader(scaleLine)
 ;(async()=>{
  try{for(let r;port.readable;){r=port.readable.getReader();try{for(;;){const {value,done}=await r.read();if(done)break;feed(latin(value))}break}finally{r.releaseLock()}}}catch{}
  try{await port.close()}catch{}
  scaleDown()
 })()
}
async function openBle(dev){
 const feed=lineReader(scaleLine),gatt=await dev.gatt.connect();let heard=0
 for(const s of await gatt.getPrimaryServices())for(const c of await s.getCharacteristics())if(c.properties.notify||c.properties.indicate){
  try{await c.startNotifications();c.addEventListener('characteristicvaluechanged',e=>feed(latin(e.target.value)));heard++}catch{}
 }
 if(!heard){gatt.disconnect();throw Error('sem dados')}
 dev.addEventListener('gattserverdisconnected',scaleDown,{once:true});scaleUp()
}
// A balança já autorizada neste aparelho volta sozinha.
async function reopenScale(){
 if(scale.on||scale.trying||typeof navigator==='undefined'||!navigator.serial?.getPorts)return
 try{if(localStorage.getItem('rp-balanca')!=='serial')return}catch{return}
 scale.trying=true
 try{for(const p of await navigator.serial.getPorts())try{await openSerial(p);break}catch{}}catch{}
 scale.trying=false
}
