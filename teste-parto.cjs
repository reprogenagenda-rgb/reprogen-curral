// Regra do parto: os mesmos casos no Curral e, onde a pasta do servidor existir, no WhatsApp.
const fs=require('fs'),path=require('path'),{curral,servidor,passar}=require('./regra-parto.cjs')
const guia=path.join(__dirname,'privado','servidor.txt'),pasta=process.env.REPROGEN_SERVIDOR||(fs.existsSync(guia)?fs.readFileSync(guia,'utf8').trim():'')
;(async()=>{
 console.log('OK · Curral: '+passar('Curral',curral()))
 if(!pasta)return console.log('! WhatsApp não conferido aqui: o servidor não está neste computador')
 for(const f of ['casos-parto.cjs','regra-parto.cjs'])if(fs.readFileSync(path.join(__dirname,f),'utf8')!==fs.readFileSync(path.join(pasta,f),'utf8'))throw Error('O servidor do WhatsApp está com outra lista: copie '+f)
 console.log('OK · WhatsApp: '+passar('WhatsApp',await servidor(pasta)))
})().catch(e=>{console.error(e.message);process.exit(1)})
