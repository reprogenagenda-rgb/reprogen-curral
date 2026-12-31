"""Bastão no navegador: ele digita como teclado Bluetooth, em vários formatos. Animais fictícios da página de teste."""
import threading,http.server,shutil,sys
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory='previa',**kw)
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),H)
threading.Thread(target=server.serve_forever,daemon=True).start()
BASE='http://127.0.0.1:%d/'%server.server_port
C=lambda i:'98200012345678%d'%i   # A001 é o 0, A002 o 1, 0023 o 2
OUTRO='Leu outro chip. Confirme o A002.'
foto=sys.argv[1] if len(sys.argv)>1 else ''
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('google-chrome'),args=['--no-sandbox'])
 erros=[]
 def abre(vw=360,vh=780):
  c=b.new_context(is_mobile=True,viewport={'width':vw,'height':vh},has_touch=True);p=c.new_page();p.set_default_timeout(6000)
  p.on('pageerror',lambda e:erros.append(str(e)));p.on('dialog',lambda d:d.accept())
  p.goto(BASE);p.locator('#ready').wait_for();p.evaluate("()=>{rows.forEach((r,i)=>r[4]='98200012345678'+i);rebuild()}");return p
 def manejo(op,comeca='chip',**k):
  p=abre(**k);p.get_by_text('Iniciar manejo').first.click();p.locator('#c%d'%op).click();p.locator('#start').click();p.locator('#way-usual').wait_for()
  if comeca:p.locator('#way-'+comeca).click();p.get_by_text('Começar',exact=True).click();p.locator('#q').wait_for(state='attached')
  return p
 def le(p,t,fim=('Enter',),ms=8):
  p.keyboard.type(t,delay=ms)
  for f in fim:p.keyboard.press(f)
  p.wait_for_timeout(120 if fim else 480)
 J=lambda p,x:p.evaluate(x)
 aberto=lambda p:J(p,"ask&&$('capture')?rows[ask.j][8]:null")
 regs=lambda p:J(p,"sessions[0].records.map(z=>[z.id,z.values['Peso (kg)']??null])")
 formas=[(C(1),('Enter',),8),('982 000123456781',('Enter',),8),('982.000123456781',('Enter',),8),('LA 982 000123456781',('Enter',),8),('LA'+C(1),('Tab',),8),('0'+C(1),('Enter',),8),('10000000'+C(1),('Enter','Enter'),8),(C(1),(),8),(C(1),('Enter',),150)]
 # 1. Todo formato abre o animal certo, no número usual e no ID eletrônico.
 for modo in ['chip','usual']:
  for t,fim,ms in formas:
   p=manejo(4,modo);le(p,t,fim,ms);assert aberto(p)=='A002',(modo,t,fim,aberto(p));assert regs(p)==[],t;p.context.close()
 # 2. Animal aberto com o peso digitado: o chip não entra no peso, não salva e avisa quando é outro.
 for outro in [False,True]:
  for t,fim,ms in formas:
   if outro:t=t[:-1]+'2'
   for espera in [900,0]:
    if not espera and t.startswith('0'):continue
    p=manejo(4);le(p,C(1));p.wait_for_timeout(450);p.keyboard.type('450',delay=60);p.wait_for_timeout(espera);le(p,t,fim,ms)
    e=(aberto(p),J(p,"$('v0').value"),J(p,'ask?.alerts'),regs(p));assert e==('A002','450' if espera or not t.startswith('1') else e[1],[OUTRO] if outro else [],[]),(t,fim,ms,espera,e);p.context.close()
 # 3. Quem digita no teclado de verdade segue igual: peso e Enter salvam, brinco e Enter abrem.
 p=manejo(4,'usual');p.keyboard.type('A002',delay=70);p.keyboard.press('Enter');p.wait_for_timeout(450);assert aberto(p)=='A002'
 p.keyboard.type('450',delay=70);p.keyboard.press('Enter');p.wait_for_timeout(200);assert regs(p)==[['A002','450']],regs(p);p.context.close()
 # 4. Aparelho que não avisa as teclas: o Confirmar tira o chip do peso antes de salvar.
 p=manejo(4);le(p,C(1));J(p,"()=>{$('v0').value='450982 000123456782';paintOk()}");p.locator('#dgSave').click();assert (regs(p),J(p,"$('v0').value"),J(p,'ask.alerts'))==([],'450',[OUTRO]);p.locator('#dgSave').click();assert regs(p)==[['A002','450']];p.context.close()
 # 5. DG com o botão selecionado: o espaço e o Enter do bastão não apertam o botão nem salvam.
 p=manejo(2);le(p,C(1));p.locator('#dgButtons button').first.click();antes=J(p,"$('v0').value");le(p,'982 000123456782',('Enter','Enter'));assert (aberto(p),J(p,"$('v0').value"),regs(p),J(p,'ask.alerts'))==('A002',antes,[],[OUTRO]),(antes,J(p,"$('v0').value"))
 # Observação: a leitura sai do texto, o que a pessoa escreveu fica.
 J(p,"toggleMore(true)") if J(p,"!!document.querySelector('.brMore')") else None
 o=J(p,"'v'+fieldNames(sessions[0]).indexOf('Observação')");p.locator('#'+o).evaluate("e=>{for(let d=e.closest('details');d;d=d.parentElement.closest('details'))d.open=true}");p.locator('#'+o).click();p.keyboard.type('vaca 12',delay=60);p.wait_for_timeout(450);le(p,C(1));assert J(p,"$('%s').value"%o)=='vaca 12';assert J(p,'ask.alerts')==[];p.context.close()
 # 6. Testar bastão, no início do manejo.
 p=manejo(4,None);assert p.locator('#rdBtn').is_hidden() and p.locator('#rdBox').is_hidden()
 p.locator('#way-chip').click();p.locator('#rdBtn').click();assert 'Passe o bastão em um brinco' in p.locator('#rdBox').text_content()
 if foto:p.locator('#rdBox').scroll_into_view_if_needed();p.screenshot(path=foto+'/1 esperando.png')
 le(p,'8000F58000000001');assert 'não como chip' in p.locator('#rdBox').text_content() and '8000F58000000001' in p.locator('#rdBox').text_content()
 if foto:p.screenshot(path=foto+'/2 formato errado.png')
 le(p,'982 000123456781');t=p.locator('#rdBox').text_content();assert 'está funcionando' in t and '982 000 123 456 781' in t and 'É o A002' in t,t
 if foto:p.screenshot(path=foto+'/3 funcionando.png')
 le(p,'982000999999999',());assert 'Ainda sem animal' in p.locator('#rdBox').text_content();assert J(p,"$('prLot').value")=='';assert p.locator('#gate.brStart').count()
 p.get_by_text('Começar',exact=True).click();assert J(p,"guide(sessions[0]).modo")=='chip';le(p,C(1));assert aberto(p)=='A002'
 if foto:p.wait_for_timeout(450);p.keyboard.type('450',delay=60);p.wait_for_timeout(500);le(p,'982 000123456782');p.screenshot(path=foto+'/4 outro chip.png')
 p.context.close()
 # Passar o bastão sem tocar em nada já marca o ID eletrônico e mostra o resultado.
 p=manejo(4,None);le(p,C(1));assert p.locator('#way-chip').get_attribute('aria-pressed')=='true' and 'está funcionando' in p.locator('#rdBox').text_content();p.context.close()
 # 7. Consultar animal lê sem tocar na caixa, um atrás do outro, e chip sem animal pede o brinco.
 p=abre();p.get_by_text('Consultar animal').first.click();p.wait_for_timeout(200)
 for i,n in [(1,'A002'),(2,'0023'),(0,'A001')]:
  le(p,'982 00012345678%d'%i);assert p.locator('#cardBox h2').text_content()==n;p.wait_for_timeout(420)
 le(p,'982000999999999');assert 'Chip sem animal' in p.locator('#result').text_content() and J(p,'document.activeElement.id')=='linkId';p.wait_for_timeout(420)
 # 8. No cadastro aberto, o chip vai para o campo do chip, mesmo com o cursor em outro.
 le(p,C(1));J(p,"openEditor(1)");p.locator('#ed8').click();p.wait_for_timeout(450);le(p,'LA 982 000999999999');assert (J(p,"$('ed4').value"),J(p,"$('ed8').value"))==('982000999999999','A002');p.context.close()
 # 9. Aviso na tela: Enter do bastão não escolhe nenhuma opção.
 p=manejo(4,'usual');J(p,"()=>{$('q').value='2';search()}");p.wait_for_timeout(100);h=J(p,"$('result').innerHTML");assert 'brAlert' in h,h[:80];p.locator('.brAlert button').last.focus();le(p,'982 000123456782',('Enter','Enter'));assert J(p,"$('result').innerHTML")==h and regs(p)==[];p.context.close()
 assert not erros,erros
 print('OK · bastão em 9 formatos, peso protegido, teste do bastão, consulta, cadastro e avisos')
