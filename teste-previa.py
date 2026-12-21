import threading,http.server,shutil
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory='previa',**kw)
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),H)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('google-chrome'))
 c=b.new_context(is_mobile=True,viewport={'width':360,'height':800},has_touch=True)
 p=c.new_page();p.set_default_timeout(9000)
 errors=[]
 p.on('pageerror',lambda e: (errors.append(str(e)),print('ERRO',str(e))))
 p.on('dialog',lambda d:d.accept())
 p.goto('http://127.0.0.1:'+str(server.server_port)+'/')
 p.get_by_text('Pronto para uso offline').wait_for()
 assert 'touro' not in p.locator('body').inner_text().lower()
 assert not p.locator('input[placeholder="Nome, registro ou código"]').count()
 p.get_by_text('Testar IATF').click()
 for q in ['Powerball','IFG12770']:
  p.locator('#v0').fill(q)
  p.get_by_text('Guardar offline',exact=True).first.click()
  p.get_by_text('✓ Disponível offline').first.wait_for()
 assert p.locator('#savedBullCount').inner_text()=='2'
 c.set_offline(True)
 p.reload()
 p.get_by_text('Testar IATF').click()
 p.get_by_text('Pré-cadastrados (2)').click()
 p.get_by_text('É este touro').first.click()
 assert p.locator('#v0Code').input_value()=='011AN02233'
 p.locator('#v0').fill('Powerball')
 assert p.locator('#v0Code').input_value()==''
 p.locator('#v1').fill('Simulado')
 p.get_by_text('Salvar e próximo').click()
 p.get_by_text('Resumo',exact=True).first.click()
 p.get_by_text('Encerrar sessão',exact=True).click()
 p.reload()
 assert 'touro' not in p.locator('body').inner_text().lower()
 p.get_by_text('Sessões e pendências').first.click()
 p.locator('button').filter(has_text='Encerrada').first.click()
 p.get_by_text('Completar touro · Powerball').click()
 c.set_offline(False)
 p.get_by_text('Buscar online').click()
 p.locator('#fixHits a').first.wait_for()
 p.get_by_text('É este touro').first.click()
 p.get_by_text('Salvar identificação').click()
 assert p.get_by_text('Completar touro · Powerball').count()==0
 with p.expect_download() as out:p.get_by_text('Exportar Concept Plus').click()
 assert out.value.suggested_filename.endswith('.xlsx')
 assert not errors,errors
 print('OK · pré-cadastro de dois touros, offline, nome pendente, reabertura, correção online e Excel')
 b.close()
