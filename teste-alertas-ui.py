import threading,http.server,shutil
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory='previa',**kw)
 def log_message(self,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('google-chrome'))
 for op in ['D0','IATF']:
  c=b.new_context(viewport={'width':360,'height':800},is_mobile=True,has_touch=True)
  p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('dialog',lambda d:d.accept())
  p.goto('http://127.0.0.1:'+str(sv.server_port)+'/');p.get_by_text('Pronto para uso offline').wait_for();c.set_offline(True)
  p.evaluate("""op=>{const r=rows[find('A001')],day=new Date(Date.now()-40*864e5).toISOString().slice(0,10);r[65]='Positivo';r[67]=day.split('-').reverse().join('/');const s={envio:crypto.randomUUID(),date:localDay(),start:new Date().toISOString(),farm:r[0],team:'Teste',ops:[op],filters:{},expected:1,records:[]};put([s]);setGuide({modo:'usual'});work();openRow(find('A001'))}""",op)
  assert p.locator('#dgSave').is_disabled(),op
  p.evaluate('saveRow()');assert p.evaluate('sessions[0].records.length')==0
  p.select_option('#reproReason','Novo DG confirmou vazia');p.check('#reproConfirmed')
  assert p.locator('#dgSave').is_enabled()
  if op=='IATF':p.fill('#v0','REPRO_TESTE');p.fill('#v1','OPERADOR_TESTE')
  p.click('#dgSave')
  assert p.evaluate('sessions[0].records.length')==1
  assert p.evaluate("sessions[0].records[0].issues.includes(reproReviewIssue)")
  assert p.evaluate("rows[find('A001')][65]")=='Positivo'
  p.evaluate("sessions[0].end=new Date().toISOString();put(sessions)")
  assert p.evaluate("reproState(rows[find('A001')],cycles(),localDay()).status")==('Vazia' if op=='D0' else 'Aguardando DG')
  p.reload();p.locator('#quickOpen').wait_for();assert p.evaluate("sessions[0].records[0].values['DG na retificação']")=='Vazia'
  assert not errors,errors
  print('OK',op,'retificação, histórico original, pendência e reabertura')
  c.close()
 # IA 84 dias e idade incompatível 50, exige confirmação explícita ou opção de monta natural.
 c=b.new_context(viewport={'width':800,'height':900},has_touch=True,is_mobile=True);p=c.new_page();p.on('dialog',lambda d:d.accept());p.goto('http://127.0.0.1:'+str(sv.server_port)+'/');p.get_by_text('Pronto para uso offline').wait_for();c.set_offline(True)
 p.evaluate("""()=>{const r=rows[find('A001')],date=new Date(Date.now()-84*864e5).toISOString().slice(0,10),now=new Date().toISOString();put([{envio:'teste-ia',farm:r[0],date,start:date,end:date,team:'Teste',ops:['IATF'],filters:{},expected:1,records:[{id:r[8],rfid:r[4],values:{Touro:'TESTE'},time:date}]}]);home()}""")
 p.click('#quickOpen');p.get_by_role('button',name='Diagnóstico de gestação',exact=True).click();p.fill('#qeAnimal','A001');p.press('#qeAnimal','Enter');p.select_option('#qeV0','1 · Prenhe');assert p.locator('#iaRef').input_value()=='teste-ia'
 p.fill('#qgestAge','50');assert '34 dias depois' in p.locator('#qgestPreview').text_content();p.click('#qeSave');assert p.evaluate('sessions.length')==1
 p.select_option('#iaRef','natural');p.click('#qeSave');assert p.evaluate('sessions.length')==2;assert p.evaluate("sessions[0].records[0].iaRef")=='natural'
 print('OK DG idade incompatível, bloqueio de vínculo direto, origem natural')
 b.close()
