// Bastão leitor. Ele chega pelo Bluetooth como um teclado: as teclas rápidas são juntadas e viram um chip só,
// com espaço, letras ou zeros na frente, com ou sem Enter no fim. O chip nunca fica no campo que estava aberto.
var reader={keys:'',t:0,start:0,el:null,was:'',timer:0,end:0,last:null,test:false,odd:''}
const readerGap=400,readerWait=350
// 15 números, depois de tirar separadores, até 4 letras (LA, BR) e o 1 e os zeros do formato ISO longo.
function readChip(v){
 const d=String(v??'').toUpperCase().replace(/[\s.:\-]/g,'').replace(/^[A-Z]{1,4}/,'')
 return d.match(/^1?0*(\d{15})$/)?.[1]||''
}
// Peso e leitura grudados: nenhum peso tem 15 algarismos, então o final é o chip e o começo é o peso.
function splitKg(v){
 const m=String(v??'').match(/^(.*?)[a-z]{0,4}\s?(\d{3}[\s.\-]?\d{12})$/i)
 return m?{code:readChip(m[2]),before:m[1].trim()}:null
}
function kgField(el){return !!el?.closest?.('.brKgBox')||!!el?.hasAttribute?.('data-quick-kg')}
function textField(el){return /^(INPUT|SELECT|TEXTAREA)$/.test(el?.tagName||'')}
function heard(){
 const {keys,el,start,t}=reader,code=readChip(keys)
 if(kgField(el))return code?{code,before:''}:splitKg(keys)
 if(!code)return null
 // Em campo de texto só conta o que veio rápido demais para uma pessoa digitar.
 if(textField(el)&&!['q','ed4','linkId','qeAnimal'].includes(el.id)&&(t-start)/(keys.length-1)>100)return null
 return {code,before:''}
}
function catchWand(e){
 if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return
 const now=Date.now(),k=String(e.key||''),stop=()=>{e.preventDefault();e.stopPropagation()}
 if(k==='Enter'||k==='Tab'){
  // Alguns bastões mandam dois Enter. O segundo não pode confirmar o animal.
  if(!reader.keys&&now-reader.end<readerGap)return stop()
  if(now-reader.t<=readerGap&&(finishRead()||reader.test&&oddRead()))return stop()
  reader.keys='';return
 }
 if(!/^[0-9a-z .:\-]$/i.test(k)){if(k!=='Shift')reader.keys='';return}
 if(!reader.keys||now-reader.t>readerGap)Object.assign(reader,{keys:'',start:now,el:e.target,was:textField(e.target)?String(e.target.value||''):''})
 reader.t=now;reader.keys+=k
 // O espaço no meio do chip não aperta o botão que ficou selecionado.
 if(k===' '&&/\d $/.test(reader.keys)&&!textField(e.target))e.preventDefault()
 if(!textField(e.target)&&/^[0-9a-z]$/i.test(k)&&!ed){
  if(page==='work'&&$('gate')&&!$('gate').hidden&&$('brBig'))focusQ()
  else if(page==='read'&&$('q')?.focus){$('q').focus();$('q').select?.()}
 }
 clearTimeout(reader.timer)
 if(heard())reader.timer=setTimeout(finishRead,readerWait)
 else if(reader.test&&reader.keys.length>7)reader.timer=setTimeout(oddRead,readerWait)
}
function finishRead(){
 clearTimeout(reader.timer)
 const h=heard(),{el,was,keys}=reader
 if(!h)return false
 reader.keys=''
 const used=deliverChip(h.code,()=>{if(textField(el)&&el.id!=='q'){el.value=was+h.before;paintOk()}},keys)
 if(used)reader.end=Date.now()
 return used
}
// Cada tela dá um destino ao chip. Falso deixa a tecla seguir o caminho normal.
function deliverChip(code,restore,raw){
 if(ed){restore();$('ed4').value=code;checkEditor();return true}
 if(page==='read'){
  const j=find(code);restore();$('q').value=code
  if(j!==undefined)openRow(j,true);else search()
  if($('linkId'))$('linkId').focus();else{$('q').focus();$('q').select?.()}
  return true
 }
 if(page==='quickEvent')return quickEventChip(code,restore)
 if(page==='cadastro')return cadastroChip(code,restore)
 if(page!=='work')return false
 if($('gate')&&!$('gate').hidden){
  if($('brBig')){$('q').value=code;readNumber(code);return true}
  if(!$('rdBox'))return false
  restore();reader.last={code,raw,time:new Date().toTimeString().slice(0,5).replace(':','h')};reader.odd='';reader.test=true
  pickWay('chip');return true
 }
 restore()
 if(ask&&$('brStrip'))readInForm(code)
 return true
}
// Com o animal aberto, a leitura do mesmo chip só confirma. A de outro avisa, sem mexer no que foi lançado.
function readInForm(code){
 const r=rowAt(ask.j),same=chipKey(r[4])===code||ask.chip===code,own=t=>!/^Leu outro chip/.test(t)
 if(!same)warn()
 ask.alerts=ask.alerts.filter(own)
 ask.via=same?'Lido pelo chip '+tail(code):''
 if(!same)ask.alerts.push('Leu outro chip. Confirme '+(ask.id||(untagged(r[8])?'a '+nameAt(r).toLowerCase():'o '+r[8]))+'.')
 paintStrip();paintOk()
}
// Última barreira, para o aparelho que não avisa cada tecla: chip no peso não é gravado.
function chipInKg(s){
 for(const [n,k] of fieldNames(s).entries()){
  const el=/\(kg\)$/.test(k)?$('v'+n):null,h=el&&splitKg(el.value)
  if(h?.code){el.value=h.before;readInForm(h.code);return true}
 }
 return false
}
// Testar bastão, no início do manejo. O navegador não conta se o Bluetooth está ligado: quem prova é a leitura.
function testReader(){reader.test=true;reader.last=null;reader.odd='';document.activeElement?.blur?.();paintReader()}
function oddRead(){
 clearTimeout(reader.timer)
 if(!reader.test||reader.keys.length<8||!$('rdBox')||textField(reader.el))return false
 reader.odd=reader.keys.trim();reader.keys='';reader.end=Date.now();reader.last=null;paintReader();return true
}
function paintReader(){
 const box=$('rdBox');if(!box)return
 const chip=prepare.modo==='chip',L=reader.last,j=L?find(L.code):undefined
 $('rdBtn').hidden=!chip||reader.test&&!L&&!reader.odd;$('rdBtn').textContent=reader.test?'Testar de novo':'Testar bastão'
 box.hidden=!chip||!reader.test
 box.className='rdBox'+(L?' good':reader.odd?' odd':'')
 box.innerHTML=L?'<b>✓ O bastão está funcionando</b><span>Chip '+L.code.replace(/(\d{3})(?=\d)/g,'$1 ')+', às '+L.time+'</span><span>'+(j===undefined?'Ainda sem animal. No manejo, ele pede o brinco para ligar.':'É o '+esc(rows[j][8])+'.')+'</span>':
 reader.odd?'<b>O bastão chegou, mas não como chip</b><span>Veio: '+esc(reader.odd.slice(0,30))+'</span><span>No bastão, escolha o número decimal, com 15 algarismos.</span>':
 '<b>Passe o bastão em um brinco</b><span>Se nada aparecer: ligue o Bluetooth do celular, conecte o bastão e deixe nele o modo teclado (HID).</span>'
 if(L||reader.odd)box.scrollIntoView?.({block:'center'})
}
if(typeof document!=='undefined')document.addEventListener?.('keydown',catchWand,true)
