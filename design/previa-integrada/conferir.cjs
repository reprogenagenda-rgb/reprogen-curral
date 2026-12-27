const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const js=html.split('<script>')[1].split('</script>')[0];
assert(!/<(?:script|link|img|iframe)[^>]*\s(?:src|href)=/i.test(html));
assert(!/https?:\/\/|localhost|fetch\(|XMLHttpRequest|supabase|localStorage|indexedDB/i.test(html));
assert(html.includes("connect-src 'none'"));
const dom={getElementById:()=>({addEventListener(){}})};
const ctx=vm.createContext({document:dom,window:{addEventListener(){}}});
vm.runInContext(js.slice(0,js.lastIndexOf('window.addEventListener')),ctx);
vm.runInContext(`
if(!home().includes('Lançamentos rápidos')||!quick().includes('Nascimento')||!birth().includes('Não pesado'))throw Error('Abertura');
events.push({key:'SIM-001',id:'2451A',mom:'2451',sex:'Fêmea',date:'27/12/2026'});
write=false;online=true;
if(!queue().includes('disabled')||pending().length!==1||central(false).includes('2451A'))throw Error('Fila');
write=true;
for(let x of pending()){received.set(x.key,x);x.done=true}
if(pending().length!==0)throw Error('Confirmação');
for(let plataforma of [false,true]){
 let txt=central(plataforma);
 if(!txt.includes('2451A')||txt.split('SIM-001').length!==2||!txt.includes('Não pesado'))throw Error('Central');
}
`,ctx);
console.log('OK • arquivo autônomo, telas e estados simulados. Teste em navegador separado.');
