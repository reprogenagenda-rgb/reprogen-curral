const fs=require('fs'),vm=require('vm'),assert=require('assert/strict')
const html=fs.readFileSync('dist/index.html','utf8')
const [json,code]=html.split('application/json">')[1].split('</script><script>')
const nodes={},el=id=>nodes[id]??={value:'',textContent:'',innerHTML:''}
el('db').textContent=json
const storage=new Map()
const ctx=vm.createContext({crypto:require('node:crypto'),document:{getElementById:el,body:{classList:{toggle(){}}},querySelector:el},window:{scrollTo(){}},location:{pathname:'/'},navigator:{onLine:true},addEventListener(){},AbortSignal,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}})
const run=s=>vm.runInContext(s,ctx)
run(code.split('</script>')[0])
ctx.window=ctx;ctx.scrollTo=()=>{};for(let f of ['config','nuvem'])run(fs.readFileSync('dist/'+f+'.js','utf8'))
ctx.URL=URL
ctx.book={'IATF 01.12.26':[['Nº','Nº da Fêmea','DG','Nome do touro'],[1,'A01',1,'POWERBAL'],[2,'A02',0,''],[3,'A03',1,'???'],[4,'A04',1,'VENETO'],[5,'A05',1,'SET APART']]}
ctx.alert=message=>{throw Error(message)}
ctx.confirm=()=>true
ctx.window.open=(url)=>{ctx.search=url}
run("profile={user:{id:'test'}};inspected={animals:[],h:{fazenda:'A'},sheets:[{id:'Z',date:'2026-10-01',bull:'POWERBALL'}]};packages=[{farm:'B',base:'b',date:'2026-11-11',ops:['IATF'],records:[{id:'007',values:{Touro:'VENETOO'}}]}];draftIA=parseIATF(book,'2026-12-01');renderImport()")
assert.equal(run('draftIA.audit.issues.length'),3)
assert.equal(run('draftIA.entries[0].sourceRow'),2)
assert.equal(run('draftIA.entries[0].bull'),'POWERBAL')
assert.equal(run('draftIA.audit.issues[0].matches[0]'),'POWERBALL')
assert(!run("closeBull('ALFA 21','ALFA 22')"))
assert(run("closeBull('VÉNETO','VENETO')"))
assert(run("closeBull('POWERBALL','POEWRBALL')"))
assert(!run("geneticsUrl('https://semex.com.br.evil.example/info/1')"))
assert(!run("geneticsUrl('javascript:alert(1)')"))
el('bullName0').value='POWERBALL'
el('urlbullName0').value='https://semex.com.br/info/TESTE'
el('regbullName0').value='TESTE'
run("searchGenetics('bullName0',0)")
assert.equal(new URL(ctx.search).searchParams.get('q'),'site:touros.altagenetics.com.br POWERBALL')
run("decideBull(0,0);decideBull(1,-2);const out=changedBulls(draftIA)")
assert.equal(run('out[0].bullReg'),'TESTE')
assert.equal(run('out[0].originalBull'),'POWERBAL')
assert.equal(run('out[0].bull'),'POWERBALL')
assert.equal(run('out[1].bullReview'),'skipped')
assert.equal(run('out[2].bullReview'),'pending')
assert.equal(run('out[2].bull'),'')
// Touro com nome duvidoso (???) foi inseminada e continua na conta. A linha marcada como Não inseminada sai, como diz o botão.
assert.equal(run('rpModel({...inspected,sheets:out}).a.length'),4)
assert.equal(run("rpModel({...inspected,sheets:out}).a.filter(e=>e.bull==='TOURO NÃO INFORMADO').length"),1)
run("inspected.sheets=out;reviewSavedBulls()")
assert.equal(run('draftIA.audit.issues.length'),1)
el('bullName2').value='NOVO'
run("decideBull(2,-1)")
assert.equal(run("changedBulls(draftIA).length"),1)
assert.equal(run("changedBulls(draftIA)[0].originalBull"),'???')
assert.equal(run("parseIATF({'IATF 01.12.26':[['Nº','Fêmea','DG'],[1,'A',1]]},'').entries[0].bull"),'')
run("sheetAPI=async(farm,user,offset,payload)=>{if(payload){window.sent=payload;return}return [{fazenda:'A',fichas:out}]};deskData=async()=>{};deskNav=()=>{}")
run('saveIATF(true)').then(()=>{assert.equal(ctx.sent.fichas[0].bull,'NOVO');console.log('OK · análise, pesquisa, isolamento e revisão simulada')}).catch(e=>{console.error(e);process.exitCode=1})
