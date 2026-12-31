// Entrada de animal já nascido. Usa a identidade e o pacote Cadastro existentes.
// Uma ficha avulsa nunca altera a sessão coletiva aberta nem cria estação.
var cadastroRoute='',cadastroRepeat=null,cadastroLast=null
// O lote digitado no cadastro também separa o grupo no manejo. Vale para o que foi cadastrado antes da 1.55.
// Só para animal cadastrado aqui: na base importada, Lote de Entrada é outra informação e não vira lote de manejo.
function loteNoManejo(ficha){
 const r=ficha.slice()
 if(r[44]&&!r[42]&&!r[59])r[42]=r[44]
 return r
}
// Idade no cadastro: data certa, ano do carimbo ou idade em meses. Em branco também salva.
// Do carimbo se assume 1º de janeiro, decisão de Tomaz em 31/12/2026. Da idade em meses, o primeiro dia do mês.
// A data assumida leva a marca NASCIMENTO ESTIMADO no comentário, para ninguém tomar por data certa.
const estimado='NASCIMENTO ESTIMADO'
function idadeCampos(p,v={}){
 const modo=v.ageMode||'ano',campo=(k,m,t,extra)=>'<label id="'+p+m+'Box"'+(modo===k?'':' hidden')+'>'+t+'<input id="'+p+m+'" value="'+esc(v[k]||'')+'" autocomplete="off" '+extra+'></label>'
 return '<div class="grid"><label>Idade (opcional)<select id="'+p+'AgeMode" onchange="idadeMostra(&quot;'+p+'&quot;)">'+[['ano','Carimbo'],['meses','Em meses'],['data','Data certa']].map(([k,t])=>option(k,t,modo)).join('')+'</select></label>'+
 campo('ano','Year','Ano do carimbo','inputmode="numeric" maxlength="4" placeholder="Ex.: '+(new Date().getFullYear()-3)+'"')+campo('meses','Months','Idade em meses','inputmode="numeric" maxlength="3" placeholder="Ex.: 18"')+campo('data','Birth','Nascimento','type="date" max="'+localDay()+'"')+'</div>'
}
function idadeMostra(p){
 const modo=$(p+'AgeMode').value
 for(const [k,m] of [['ano','Year'],['meses','Months'],['data','Birth']])$(p+m+'Box').hidden=modo!==k
}
function lerIdade(p){
 const modo=$(p+'AgeMode')?.value,v=String($(p+({ano:'Year',meses:'Months'}[modo]||'Birth'))?.value||'').trim(),hoje=localDay(),ano=+hoje.slice(0,4)
 if(!v)return {birth:'',estimado:false}
 if(modo==='ano'){
  const n=/^\d{2}$/.test(v)?2000+ +v:/^\d{4}$/.test(v)?+v:0
  return n<ano-40||n>ano?{erro:'Confira o ano do carimbo. Use quatro números, como '+(ano-3)+'.'}:{birth:n+'-01-01',estimado:true}
 }
 if(modo==='meses'){
  if(!/^\d{1,3}$/.test(v)||+v>480)return {erro:'Confira a idade em meses.'}
  const d=new Date(ano,+hoje.slice(5,7)-1-+v,1)
  return {birth:d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-01',estimado:true}
 }
 return frStamp(v)==null||v>hoje?{erro:'Confira a data de nascimento.'}:{birth:v,estimado:false}
}
// Lote novo entra em caixa alta. Se o lote já existe no rebanho, vale a grafia dele, para não dividir o grupo.
function loteEscrito(v){const k=key(v);return rows.map(r=>[r[42],r[59],reproductiveLot(r)].find(x=>x&&key(x)===k)).find(Boolean)||k}
function cadastroAllowed(){
 return rows.length>0&&quickAllowed()&&!(typeof central!=='undefined'&&central)&&!window.somenteConsulta?.()
}
function cadastroShortcut(mode){
 return cadastroAllowed()?btn(mode==='batch'?'Cadastro de animais':'Cadastrar animal',"cadastroOpen('"+mode+"')",mode==='batch'?'item gold':'primary sp'):''
}
function cadastroContext(){
 const q=quickScope();return JSON.stringify([q.account,q.owner,q.slot,q.base,q.farm])
}
function cadastroOpen(mode,again=false){
 if(!['quick','batch'].includes(mode)||!cadastroAllowed()||!leave())return
 const stored=quickStored()
 if(!quickLocalOk(stored)){alert('A cópia local mudou. Reabra a fazenda sem apagar registros.');return}
 const values=again&&cadastroRepeat?.context===cadastroContext()&&cadastroRepeat?.mode===mode?cadastroRepeat.values:{}
 cadastroRoute=mode;cadastroLast=null
 if(!again)cadastroRepeat=null
 quickDraft={...quickScope(),stored,kind:'Cadastro'}
 const input=(id,label,value='',attrs='')=>'<label>'+label+'<input id="'+id+'" value="'+esc(value||'')+'" autocomplete="off" '+attrs+'></label>'
 const select=(id,label,opts,v='',attrs='')=>'<label>'+label+'<select id="'+id+'" '+attrs+'>'+opts.map(([k,t])=>option(k,t,v||'')).join('')+'</select></label>'
 const sex=[['','Selecione'],['FÊMEA','Fêmea'],['MACHO','Macho'],['?','Não identificado']]
 const purpose=[['','Não informada'],['REPRODUÇÃO','Reprodução'],['ENGORDA','Engorda']]
 const origin=[['','Não informada'],['Compra','Compra'],['Movimentação','Movimentação'],['Inventário','Já estava na fazenda']]
 show('cadastro',pageHeading('Cadastrar animal',quickDraft.farm+' · '+(mode==='batch'?'Cadastro em sequência':'Lançamento individual'))+
 '<div id="caForm" class="panel">'+input('caTag','Brinco visual','', 'placeholder="Digite o número" autocapitalize="characters" maxlength="20"')+
 input('caChip','Chip eletrônico (opcional)','','placeholder="Ler bastão ou digitar" inputmode="numeric" maxlength="25"')+
 '<div class="grid">'+select('caSex','Sexo',sex,values.sex,'onchange="cadastroSex()"')+select('caPurpose','Finalidade',purpose,values.purpose)+
 input('caLot','Lote',values.lot,'maxlength="80"')+input('caRace','Raça',values.race,'maxlength="80"')+'</div>'+
 input('caLocal','Localidade atual',values.local,'maxlength="80"')+
 select('caOrigin','Origem',origin,values.origin,'onchange="cadastroOrigin()"')+
 idadeCampos('ca',values)+'<div id="caSourceBox">'+input('caSource','Propriedade de origem (se conhecida)',values.source,'maxlength="120"')+'</div>'+
 input('caDate','Data de entrada',localDay(),'type="date" max="'+localDay()+'"')+
 '<details><summary>Mais informações (opcionais)</summary><div class="grid">'+input('caWeight','Peso medido na entrada (kg)','','inputmode="decimal" maxlength="10"')+input('caDam','Brinco da mãe','','maxlength="20"')+input('caSire','Pai / touro','','maxlength="120"')+'</div><p>Deixe em branco se não souber.</p></details>'+
 (mode==='batch'?'<label style="display:flex;align-items:center;gap:10px"><input id="caRepeat" type="checkbox" style="width:auto;margin:0" checked> Repetir os dados do grupo no próximo animal</label>':'')+
 '<div id="caWarn" role="alert" class="gold"></div></div><div class="sp"><button type="button" id="caSave" class="primary" onclick="cadastroSave()">Salvar animal</button>'+btn('Cancelar','cadastroBack()','item sp')+'</div>')
 $('caForm').oninput=()=>{dirty=true}
 $('caForm').onchange=()=>{dirty=true}
 cadastroOrigin()
 $('caTag').focus()
}
function cadastroSex(){
 const s=$('caSex').value
 $('caPurpose').value=s==='FÊMEA'?'REPRODUÇÃO':s==='MACHO'?'ENGORDA':''
}
function cadastroOrigin(){
 if($('caSourceBox'))$('caSourceBox').hidden=!['Compra','Movimentação'].includes($('caOrigin').value)
}
function cadastroBack(){
 if(!leave())return
 quickDraft=null;cadastroRepeat=null
 if(cadastroRoute==='batch')setup();else quickMenu()
}
function cadastroChip(code,restore){
 if(page!=='cadastro'||!quickDraft||!quickScopeOk())return false
 restore();$('caChip').value=code;dirty=true
 return true
}
function cadastroSave(){
 if(page!=='cadastro'||quickDraft?.kind!=='Cadastro'||$('caSave')?.disabled)return
 const warn=t=>{$('caWarn').textContent=t}
 if(!cadastroAllowed()||!quickScopeOk())return warn('Os dados ou o acesso mudaram. Reabra a fazenda sem apagar registros.')
 const read=k=>String($('ca'+k).value||'').trim()
 const id=key(read('Tag')),idade=lerIdade('ca'),chip=chipKey(read('Chip')),sex=read('Sex'),purpose=read('Purpose'),lot=read('Lot')&&loteEscrito(read('Lot')),local=key(read('Local')),race=key(read('Race')),origin=read('Origin'),source=key(read('Source')),date=read('Date'),birth=idade.birth,weight=read('Weight'),dam=key(read('Dam')),sire=key(read('Sire'))
 const bad=tagProblem(id,-1)
 if(bad)return warn(bad)
 if(chip){
  const problem=chipProblem(chip,-1)
  if(problem)return warn(problem)
  if(tagPlan().chips.has(chip))return warn('Este chip já está ligado a outro animal. Consulte a ficha antes de continuar.')
 }
 if(!['FÊMEA','MACHO','?'].includes(sex))return warn('Informe o sexo ou escolha Não identificado.')
 if(!['','REPRODUÇÃO','ENGORDA'].includes(purpose)||!['','Compra','Movimentação','Inventário'].includes(origin))return warn('Confira a finalidade e a origem.')
 if(idade.erro)return warn(idade.erro)
 if(frStamp(date)==null||date>localDay()||birth&&(frStamp(birth)==null||birth>date))return warn('Confira as datas de nascimento e entrada.')
 if(weight&&(!/^\d{1,5}([.,]\d{1,2})?$/.test(weight)||+weight.replace(',','.')<=0))return warn('Confira o peso medido em kg.')
 if(dam===id)return warn('A mãe não pode ser o próprio animal.')
 if([lot,local,race].some(x=>x.length>80)||[source,sire].some(x=>x.length>120)||dam.length>20)return warn('Confira o tamanho dos dados.')
 // Não herdar lote, sexo, raça ou data do manejo aberto. Campos seguem as 72 colunas.
 const row=Array(cols.length).fill(null),br=d=>d.split('-').reverse().join('/')
 Object.assign(row,{0:quickDraft.farm,1:sex==='?'?null:sex,4:chip||null,8:id,10:birth?br(birth):null,11:origin==='Compra'?br(date):null,12:br(localDay()),14:race||null,21:local||null,24:purpose||null,27:sire||null,28:dam||null,42:lot||null,44:lot||null,45:idade.estimado?estimado:null,46:origin==='Compra'?source||null:null,47:origin==='Movimentação'?source||null:null,48:weight?br(date):null,49:weight?+weight.replace(',','.'):null})
 const event=newEvent('novo',null,{id,rfid:chip||null},'Animal cadastrado'+(origin?' · '+origin:''),{ficha:row,date})
 const p=registryPack(quickDraft.farm,quickDraft.base,[event]);p.date=date;p.lacre=true
 const mode=cadastroRoute,context=cadastroContext(),repeat=mode==='batch'&&$('caRepeat')?.checked
 $('caSave').disabled=true
 const saved=quickStoreClosed(p)
 if(saved<0){$('caSave').disabled=false;return warn('Não foi salvo. Confira os registros e o espaço do aparelho.')}
 cadastroRepeat=repeat?{context,mode,values:{sex,purpose,lot,local,race,origin,source,ageMode:$('caAgeMode')?.value,ano:$('caYear')?.value}}:null
 cadastroLast={mode,context};dirty=false;rebuild()
 show('cadastroDone',pageHeading('Animal cadastrado','Registro individual')+animalIdentity(id,row[4])+
 '<div class="panel"><p>Salvo no aparelho. Confira o envio em Sessões e pendências.</p>'+fact('Sexo',row[1])+fact('Finalidade',row[24])+fact('Idade',idadeDe(row))+fact('Lote',row[44])+fact('Origem',origin||null)+'</div>'+
 btn('Cadastrar próximo','cadastroNext()','primary')+btn('Consultar animal','readOnly()','item')+
 (sessions[0]&&!sessions[0].end?btn('Continuar manejo','work()','item gold'):btn('Voltar','cadastroBack()','item'))+btn('Sessões e pendências','historyPage()','item'))
 if(typeof sendPending==='function')sendPending()
}
function cadastroNext(){
 if(page!=='cadastroDone'||!cadastroLast||cadastroLast.context!==cadastroContext())return
 cadastroOpen(cadastroLast.mode,true)
}
