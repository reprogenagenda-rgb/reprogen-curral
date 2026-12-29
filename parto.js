// Parto · um evento da matriz, com uma ou duas crias. Cada cria tem identificação, sexo, peso e condição próprios.
// A 2ª cria fica em campos próprios do mesmo registro: quem só conhece o formato antigo continua lendo a primeira.
const criaKeys=[
 {id:'Brinco da cria',sexo:'Sexo da cria',kg:'Peso ao nascer (kg)',estado:'Condição',raca:'Raça da cria'},
 {id:'Brinco da 2ª cria',sexo:'Sexo da 2ª cria',kg:'Peso ao nascer da 2ª cria (kg)',estado:'Condição da 2ª cria',raca:'Raça da 2ª cria'}]
const twinKey='Crias do parto',sameBirth=3*864e5
function isTwin(v){return v?.[twinKey]==='2'}
function criasDoParto(v={}){
 return criaKeys.slice(0,isTwin(v)?2:1).map(k=>({id:key(v[k.id]),sexo:v[k.sexo]||'',kg:v[k.kg]||'',estado:v[k.estado]||'',raca:v[k.raca]||''}))
}
function criaTexto(c){return [c.id&&(untagged(c.id)?'identificação '+c.id:c.id),c.sexo,c.kg&&c.kg+' kg',c.estado==='Natimorta'&&'natimorta'].filter(Boolean).join(' · ')}
// Crias de vários lançamentos do mesmo parto. A mesma identificação é a mesma cria.
function somaCrias(a,b){return a.concat(b.filter(c=>!c.id||!a.some(x=>x.id===c.id)))}
// Até 3 dias é o mesmo parto: gêmeos lançados em duas vezes, ou o mesmo nascimento enviado por dois aparelhos, contam um parto só.
function juntaPartos(list){
 const out=[]
 for(const p of list.slice().sort((a,b)=>a.d-b.d)){
  const last=out.at(-1)
  if(last&&p.d-last.ini<=sameBirth)Object.assign(last,{d:p.d,crias:somaCrias(last.crias,p.crias||[]),parto:last.parto||p.parto})
  else out.push({...p,ini:p.d,crias:p.crias||[]})
 }
 return out
}
function contaPartos(list){
 const by=new Map(),partos=[]
 for(const {id,d,values} of list){const k=key(id);if(!by.has(k))by.set(k,[]);by.get(k).push({d:d??0,crias:criasDoParto(values)})}
 for(const a of by.values())partos.push(...juntaPartos(a))
 const crias=partos.flatMap(p=>p.crias)
 return {partos:partos.length,crias:crias.length,gemelares:partos.filter(p=>p.crias.length>1).length,natimortas:crias.filter(c=>c.estado==='Natimorta').length}
}
function birthWords(n){const w=(q,a,b)=>num(q)+' '+(q===1?a:b);return w(n.partos,'parto','partos')+' · '+w(n.crias,'cria','crias')+(n.gemelares?n.partos===1?' · gêmeos':' · '+num(n.gemelares)+' de gêmeos':'')+(n.natimortas?' · '+w(n.natimortas,'natimorta','natimortas'):'')}
function birthCount(s,list=s.records){return contaPartos(list.map(z=>({id:z.id,d:frStamp(s.date),values:z.values})))}
function birthFacts(s){return s.ops.includes('Parto')&&s.records.length?fact('Nascimentos',birthWords(birthCount(s))):''}

// 2ª cria no manejo. Fica fora dos campos comuns do parto para não pesar na tela de quem tem uma cria só.
function twinPanel(v={}){
 const on=isTwin(v),k=criaKeys[1],id=untagged(v[k.id])?'':v[k.id]||''
 const pick=(f,opts,label)=>'<div class="brAsk"><span class="brLab">'+label+'</span><div class="brPicks c2" role="group" aria-label="'+label+' da 2ª cria">'+opts.map(x=>'<button type="button" data-tw="'+f+'" data-v="'+x+'" aria-pressed="'+(x===(v[k[f]]||''))+'" onclick="twinPick(this)">'+x+'</button>').join('')+'</div><input type="hidden" id="tw-'+f+'" value="'+esc(v[k[f]]||'')+'"></div>'
 return '<button type="button" id="twBtn" class="brSaleLine" aria-expanded="'+on+'" onclick="twinToggle()">'+twinLabel(on)+'</button><input type="hidden" id="twOn" value="'+(on?'2':'1')+'"><section id="twBox" class="brAsks brTwin"'+(on?'':' hidden')+'><h3>2ª cria</h3>'+
 '<label class="brAsk" data-k="Brinco da cria"><span class="brLab">Brinco da cria</span><input id="tw-id" autocomplete="off" autocapitalize="characters" maxlength="20" placeholder="Se já tiver" value="'+esc(id)+'"></label>'+
 pick('sexo',lists['Sexo da cria'],'Sexo da cria')+
 '<div class="brAsk brKg" data-k="Peso ao nascer (kg)"><span class="brLab">Peso ao nascer</span><div class="brKgBox"><input id="tw-kg" class="num" inputmode="decimal" autocomplete="off" aria-label="Peso ao nascer da 2ª cria" value="'+esc(v[k.kg]||'')+'" oninput="paintOk()"><span>kg</span></div></div>'+
 pick('estado',lists['Condição'],'Condição')+'</section>'
}
function twinLabel(on){return on?'Não são gêmeos. Tirar a 2ª cria':'São gêmeos? Lançar a 2ª cria'}
function twinOn(){return $('twOn')?.value==='2'}
function twinToggle(){
 const on=!twinOn();$('twOn').value=on?'2':'1';$('twBox').hidden=!on;$('twBtn').textContent=twinLabel(on);$('twBtn').setAttribute('aria-expanded',String(on))
 dirty=true;paintOk();if(on)$('twBox').scrollIntoView?.({block:'start'})
}
function twinPick(b){
 const f=b.dataset.tw,e=$('tw-'+f);e.value=e.value===b.dataset.v?'':b.dataset.v;dirty=true
 for(const x of $('twBox').querySelectorAll('[data-tw="'+f+'"]'))x.setAttribute('aria-pressed',String(x.dataset.v===e.value))
 paintOk()
}
function twinLacking(){return twinOn()?[['sexo','sexo da 2ª cria'],['estado','condição da 2ª cria']].filter(([f])=>!$('tw-'+f).value).map(x=>x[1]):[]}
function twinCapture(values,issues){
 for(const k of [twinKey,...Object.values(criaKeys[1])])delete values[k]
 if(!twinOn())return
 const k=criaKeys[1],kg=$('tw-kg').value.trim(),n=Number(kg.replace(',','.'))
 Object.assign(values,{[twinKey]:'2',[k.id]:key($('tw-id').value),[k.sexo]:$('tw-sexo').value,[k.kg]:kg,[k.estado]:$('tw-estado').value})
 if(!values[k.sexo])issues.push(k.sexo)
 if(kg&&(!Number.isFinite(n)||n<=0||oddKg('Peso ao nascer (kg)',n)))issues.push('Conferir '+k.kg)
}
