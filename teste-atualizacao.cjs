const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const source=fs.readFileSync('dist/nuvem.js','utf8')
const run=async nativeCentral=>{
 const c=vm.createContext({nativeCentral, navigator:{onLine:false},addEventListener(){},AbortSignal,
  $:()=>null,profile:{},dirty:false,sending:false,allSessions:()=>[],queue:()=>[],
  confirm:()=>true,location:{reload(){c.reloaded=true}},window:{__TAURI__:{core:{invoke:(name,args)=>{c.download=args.run}}}},
  fetch:async()=>({ok:true,json:async()=>({workflow_runs:[{id:321,run_number:12}]})})})
 const js=s=>vm.runInContext(s,c)
 js(source.slice(source.indexOf('const appVersion='),source.indexOf("addEventListener('beforeinstallprompt'")))
 await js('checkApp()')
 assert.equal(js('updateStatus'),'Sem internet')
 c.navigator.onLine=true
 if(nativeCentral){
  await js('checkApp()')
  await js('appUpdateAction()')
  assert.equal(c.download,'321')
  return
 }
 const listeners={}
 vm.runInNewContext(fs.readFileSync('dist/sw.js','utf8'),{self:{addEventListener:(k,f)=>listeners[k]=f}})
 listeners.message({data:'version',ports:[{postMessage:v=>assert.equal(v,js('appVersion'))}]})
 js('available=true')
 for(const state of ['dirty=true','dirty=false;sending=true','sending=false;allSessions=()=>[{}]','allSessions=()=>[];queue=()=>[{}]']){
  await js(state+';appUpdateAction()')
  assert(!c.reloaded)
 }
 await js('queue=()=>[];appUpdateAction()')
 assert(c.reloaded)
}
Promise.all([run(true),run(false)]).then(()=>console.log('OK · versão, offline, manejo, fila, recarga e Windows simulados'))
