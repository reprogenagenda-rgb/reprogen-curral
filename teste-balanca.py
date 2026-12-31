"""Balança no navegador, com porta Bluetooth simulada. Os textos seguem os formatos publicados pelos fabricantes."""
import threading,http.server,shutil,sys
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory='previa',**kw)
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),H)
threading.Thread(target=server.serve_forever,daemon=True).start()
BASE='http://127.0.0.1:%d/'%server.server_port
foto=sys.argv[1] if len(sys.argv)>1 else ''
FALSA='''(()=>{
 const enc=t=>Uint8Array.from(t,c=>c.charCodeAt(0));let ctl=null,quer=0
 const port={open:async()=>{port.readable=new ReadableStream({start(c){ctl=c}})},close:async()=>{port.readable=null},readable:null}
 window.manda=t=>ctl.enqueue(enc(t));window.desliga=()=>{const c=ctl;port.readable=null;c.close()}
 window.envia=(quadros,ms)=>new Promise(ok=>{let i=0;const f=setInterval(()=>{if(i>=quadros.length){clearInterval(f);ok()}else manda(quadros[i++])},ms)})
 Object.defineProperty(navigator,'serial',{configurable:true,value:MODO==='sem'?undefined:{requestPort:async()=>{if(window.nega){const e=Error('x');e.name='NotFoundError';throw e}return port},getPorts:async()=>MODO==='volta'?[port]:[]}})
 let ouvinte=null,caiu=null
 const c={properties:{notify:true},startNotifications:async()=>{},addEventListener:(n,f)=>{ouvinte=f}}
 const dev={gatt:{connect:async()=>({getPrimaryServices:async()=>[{getCharacteristics:async()=>[c]}],disconnect(){}})},addEventListener:(n,f)=>{caiu=f}}
 window.ble=t=>{for(let i=0;i<t.length;i+=20){const b=enc(t.slice(i,i+20));ouvinte({target:{value:new DataView(b.buffer)}})}};window.bleCai=()=>caiu()
 Object.defineProperty(navigator,'bluetooth',{configurable:true,value:MODO==='sem'?undefined:{requestDevice:async()=>dev}})
})()'''
P03=lambda kg,mexe=False:'\x02*'+('8' if mexe else '0')+'`'+str(kg).rjust(6)+'000000\r'
MARCAS={'Toledo P03':P03,'Toledo MGR com leitor':lambda kg,m=False:'\x02123456789012\r\n\x02'+' '*16+str(kg)+',0 kg G\r\n\x03','Digi-Tron':lambda kg,m=False:'A'+('%.2f'%kg).rjust(7,'0')+'\r','Tru-Test':lambda kg,m=False:'[%d.0]'%kg,'Indicador comum':lambda kg,m=False:('US' if m else 'ST')+',GS,+  %d.0kg\r\n'%kg,'Só o número':lambda kg,m=False:'%d\r\n'%kg}
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('google-chrome'),args=['--no-sandbox']);erros=[]
 def abre(modo='',vw=360,vh=780,op=4):
  c=b.new_context(is_mobile=True,viewport={'width':vw,'height':vh},has_touch=True);c.add_init_script(FALSA.replace('MODO',repr(modo)));p=c.new_page();p.set_default_timeout(6000)
  p.on('pageerror',lambda e:erros.append(str(e)));p.on('dialog',lambda d:d.accept());p.goto(BASE);p.locator('#ready').wait_for();p.evaluate("()=>{rows.forEach((r,i)=>r[4]='98200012345678'+i);rebuild()}")
  if modo=='volta':p.evaluate("localStorage.setItem('rp-balanca','serial')")
  p.get_by_text('Iniciar manejo').first.click();p.locator('#c%d'%op).click();p.locator('#start').click();p.locator('#way-chip').click();return p
 J=lambda p,x,a=None:p.evaluate(x,a)
 def liga(p):p.locator('#scBtn').click();p.get_by_text('Procurar balança',exact=True).click();p.get_by_text('Balança ligada, sem peso ainda').wait_for()
 comeca=lambda p:p.get_by_text('Começar',exact=True).click()
 def le(p,i):p.wait_for_timeout(450);p.keyboard.type('982 00012345678%d'%i,delay=5);p.keyboard.press('Enter');p.wait_for_timeout(100)
 envia=lambda p,q,ms=120:J(p,'([q,ms])=>envia(q,ms)',[q,ms])
 peso=lambda p:J(p,"$('v0')?.value");txt=lambda p:J(p,"$('scNow').textContent");regs=lambda p:J(p,"sessions[0].records.map(z=>[z.id,z.values['Peso (kg)'],z.pesoDe||''])")
 # 1. Cada formato: o animal sobe mexendo, o peso só entra parado, e o próximo só vale depois que a balança esvazia.
 for nome,q in MARCAS.items():
  p=abre();liga(p);envia(p,[q(0)]*3);assert '✓ Balança: 0 kg' in p.locator('#scBox').text_content(),(nome,p.locator('#scBox').text_content());comeca(p);le(p,1)
  envia(p,[q(k,True) for k in (120,300,470,430,460,445)]);assert peso(p)=='',(nome,peso(p));assert txt(p).startswith('balança: 445'),(nome,txt(p))
  envia(p,[q(452)]*12);assert (peso(p),txt(p))==('452','✓ da balança'),(nome,peso(p),txt(p));assert regs(p)==[]
  if foto and nome=='Toledo P03':p.screenshot(path=foto+'/b2 peso.png')
  p.locator('#dgSave').click();assert regs(p)==[['A002','452','Balança']],(nome,regs(p))
  envia(p,[q(452)]*4);le(p,2);envia(p,[q(452)]*12);assert (peso(p),txt(p))==('','espere a balança esvaziar'),(nome,peso(p),txt(p))
  envia(p,[q(k,True) for k in (200,20,6,150,380)]+[q(388)]*12);assert peso(p)=='388',(nome,peso(p));p.locator('#dgSave').click();assert regs(p)[1]==['0023','388','Balança'];p.context.close()
 q=MARCAS['Toledo P03']
 # 2. Quem digita manda: a balança não troca o peso, e o registro não diz que veio dela.
 p=abre();liga(p);envia(p,[q(0)]*2);comeca(p);le(p,1)
 for k in '450':p.locator('#capture .brKeys button').filter(has_text=k).first.click()
 envia(p,[q(452)]*12);assert (peso(p),txt(p))==('450','balança: 452');p.locator('#dgSave').click();assert regs(p)==[['A002','450','']];p.context.close()
 # 3. Balança que só manda o peso gravado, uma vez por animal.
 t=MARCAS['Tru-Test'];p=abre();liga(p);comeca(p);le(p,1);envia(p,[t(452)]);p.wait_for_timeout(1900);assert peso(p)=='452',peso(p);p.locator('#dgSave').click();le(p,2);p.wait_for_timeout(300);assert peso(p)=='';envia(p,[t(388)]);p.wait_for_timeout(1900);assert peso(p)=='388';p.context.close()
 # 4. O peso já parado entra quando o chip é lido depois. Balança que manda chip e peso juntos também abre o animal.
 p=abre();liga(p);envia(p,[q(0)]*2);comeca(p);envia(p,[q(452)]*12);le(p,1);assert peso(p)=='452';p.context.close()
 p=abre();liga(p);comeca(p);J(p,"manda('982000123456782,388.5\\r\\n')");p.wait_for_timeout(1900);assert (J(p,"rows[ask.j][8]"),peso(p))==('0023','388,5');p.context.close()
 # 5. Bastão e balança juntos: a leitura no meio da pesagem não mexe no peso.
 p=abre();liga(p);envia(p,[q(0)]*2);comeca(p);le(p,1);envia(p,[q(452)]*12);le(p,2);assert (peso(p),J(p,'ask.alerts'))==('452',['Leu outro chip. Confirme o A002.']);p.context.close()
 # 6. Desligou no meio: avisa, o peso que já estava fica, e dá para digitar.
 p=abre();liga(p);envia(p,[q(0)]*2);comeca(p);le(p,1);envia(p,[q(452)]*12);J(p,'desliga()');p.wait_for_timeout(200);assert (peso(p),txt(p))==('452','balança desligou');p.locator('#dgSave').click();assert regs(p)==[['A002','452','Balança']];p.context.close()
 # 7. Formato novo aparece na tela para o print. Cancelar a escolha não trava. Sem suporte, explica.
 p=abre();liga(p);J(p,"manda('KM3|P12|W4|52|X\\r\\n')");p.wait_for_timeout(100);t=p.locator('#scBox').text_content();assert 'formato novo' in t and 'KM3|P12' in t,t
 if foto:p.screenshot(path=foto+'/b3 formato novo.png')
 envia(p,[q(452)]*3);assert '✓ Balança: 452 kg' in p.locator('#scBox').text_content()
 if foto:p.locator('#scBox').scroll_into_view_if_needed();p.screenshot(path=foto+'/b1 ligada.png')
 p.context.close()
 p=abre();J(p,'()=>{window.nega=1}');p.locator('#scBtn').click()
 if foto:p.screenshot(path=foto+'/b0 procurar.png')
 p.get_by_text('Procurar balança',exact=True).click();p.get_by_text('Nenhuma balança escolhida').wait_for();p.get_by_text('Começar',exact=True).click();p.locator('#q').wait_for(state='attached');p.context.close()
 p=abre('sem');p.locator('#scBtn').click();assert 'Este aparelho não liga direto' in p.locator('#scBox').text_content();p.context.close()
 # 8. Bluetooth LE, que chega em pedaços de 20 letras. Balança já autorizada volta sozinha.
 p=abre();p.locator('#scBtn').click();p.get_by_text('Procurar em Bluetooth LE').click();p.get_by_text('sem peso ainda').wait_for();comeca(p);le(p,1);J(p,"async()=>{for(let i=0;i<14;i++){ble('ST,GS,+   452.0kg\\r\\n');await new Promise(r=>setTimeout(r,110))}}");assert peso(p)=='452';J(p,'bleCai()');assert txt(p)=='balança desligou';p.context.close()
 p=abre('volta');p.get_by_text('sem peso ainda').wait_for();p.context.close()
 # 9. Manejo sem peso não fala de balança. Desmama usa a mesma leitura.
 p=abre(op=2);assert p.locator('#scBtn').count()==0;p.context.close()
 p=abre(op=6);liga(p);envia(p,[q(0)]*2);comeca(p);le(p,1);envia(p,[q(212)]*12);assert J(p,"$('v'+fieldNames(sessions[0]).indexOf('Peso (kg)')).value")=='212';p.context.close()
 for w,h in [(360,640),(390,844)]:
  p=abre(vw=w,vh=h);liga(p);envia(p,[q(0)]*2);comeca(p);le(p,1);envia(p,[q(452)]*12);assert not J(p,'document.documentElement.scrollWidth>innerWidth')
  if foto:p.screenshot(path=foto+'/b4 %d.png'%h)
  p.context.close()
 assert not erros,erros[:3]
 print('OK · balança em 6 formatos, Bluetooth comum e LE, peso parado, animal anterior, digitado, queda e formato novo')
