const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const source=fs.readFileSync('dist/nuvem.js','utf8')
const run=async nativeCentral=>{
 const c=vm.createContext({nativeCentral,central:nativeCentral, navigator:{onLine:false},addEventListener(){},AbortSignal,
  $:()=>null,profile:{},dirty:false,sending:false,allSessions:()=>[],queue:()=>[],
  confirm:()=>true,location:{reload(){c.reloaded=true}},window:{__TAURI__:{core:{invoke:(name,args)=>{c.download=name}}}},
  fetch:async()=>({ok:true,json:async()=>({tag_name:'central-v9.0.0',assets:[{name:'Reprogen-Central-Windows-x64.exe',size:42}]})})})
 const js=s=>vm.runInContext(s,c)
 js(source.slice(source.indexOf('const appVersion='),source.indexOf("addEventListener('beforeinstallprompt'")))
 await js('checkApp()')
 assert.equal(js('updateStatus'),'Sem internet')
 c.navigator.onLine=true
 if(nativeCentral){
  await js('checkApp()')
  await js('appUpdateAction()')
  assert.equal(c.download,'open_update')
  assert(!js("newerVersion('1.9.0','1.14')"))
  assert(!js("newerVersion('1.14.0','1.14')"))
  assert(js("newerVersion('1.14.1','1.14')"))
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

const app=source.match(/const appVersion='([^']+)'/)[1]
const expected=source.match(/windowsVersion='([^']+)'/)[1]+'.0'
assert.equal(fs.readFileSync('teste-curral.py','utf8').match(/CURRAL · TESTE ([0-9.]+)/)[1],source.match(/curralVersion='([^']+)'/)[1])
const split=source.slice(source.indexOf('const appVersion='),source.indexOf('function newerVersion')).replace(/curralVersion='[^']+'/,"curralVersion='8.21'").replace(/centralVersion='[^']+'/,"centralVersion='8.17'").replace(/windowsVersion='[^']+'/,"windowsVersion='7.10'")
for(const [nativeCentral,central,value] of [[false,false,'8.21'],[false,true,'8.17'],[true,true,'7.10']]){
 assert.equal(vm.runInNewContext(split+';displayedVersion()',{nativeCentral,central}),value)
}
assert.equal(JSON.parse(fs.readFileSync('src-tauri/tauri.conf.json')).version,expected)
assert(fs.readFileSync('src-tauri/Cargo.toml','utf8').includes('version = "'+expected+'"'))
