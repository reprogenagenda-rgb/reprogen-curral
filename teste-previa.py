iniciar_iatf = '''() => {
function quickStart(){
 if(!sessions[0]||sessions[0].end){
 const now=new Date()
 const s={envio:crypto.randomUUID(),date:now.toLocaleDateString('sv-SE'),start:now.toLocaleTimeString('pt-BR'),farm:rows[0][0],team:'Teste',ops:['IATF'],filters:{},expected:rows.length,records:[]}
 if(!put([s,...sessions]))return
 }
 if(!sessions[0].guia)setGuide({modo:'usual'})
 work()
 if(sessions[0].ops.includes('IATF'))openRow(lookup.A001)
}
quickStart()
}'''
import threading,http.server,shutil,json
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory='previa',**kw)
 def do_GET(self):
  # Catálogo sintético exclusivo do teste. Nenhum nome, código de animal real ou cliente.
  if self.path.split('?')[0]=='/catalogo.json':
   catalog=[['CATALOGO TESTE','REPRO_TESTE_A','REG-A','COD-A','https://touros.altagenetics.com.br/teste-a','Raça simulada'],['CATALOGO TESTE','REPRO_TESTE_B','REG-B','COD-B','https://touros.altagenetics.com.br/teste-b','Raça simulada']]
   payload=json.dumps(catalog).encode()
   self.send_response(200);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(payload)));self.end_headers();self.wfile.write(payload);return
  super().do_GET()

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
 # Sessão individual de nascimento. Usa um perfil separado para não interferir na IATF.
 q=b.new_page(viewport={'width':360,'height':780},has_touch=True,locale='pt-BR')
 q.set_default_timeout(3000)
 q.on('pageerror',lambda e:errors.append(str(e)))
 q.goto(p.url.split('#')[0])
 q.get_by_text('Pronto para uso offline').wait_for()
 assert q.locator('#quickOpen').count()==1,'Falta o acesso rápido'
 q.context.set_offline(True)
 def nascimento():
  q.click('#quickOpen')
  q.click('#quickBirth')
  q.fill('#qbMother','0023')
  q.press('#qbMother','Enter')
  q.get_by_text('Fêmea',exact=True).first.click()
  assert q.evaluate('document.documentElement.scrollWidth<=innerWidth')
 nascimento()
 q.fill('#qbTag','A001')
 q.click('#qbSave')
 assert q.evaluate('sessions.length')==0
 q.fill('#qbTag','0023A')
 q.click('#qbSave')
 assert q.evaluate("sessions.length===1 && !!sessions[0].end && sessions[0].ops[0]==='Parto' && rows[find('0023A')][28]==='0023' && !sessions[0].records[0].values['Peso ao nascer (kg)']")
 q.reload()
 q.wait_for_selector('#quickOpen')
 assert q.evaluate("rows[find('0023A')][1]==='FÊMEA' && sessions.length===1")
 nascimento()
 q.fill('#qbTag','0023B')
 q.fill('#qbDate',q.evaluate("new Date(Date.now()-10*86400000).toISOString().slice(0,10)"))
 q.click('#qbSave')
 assert q.evaluate('sessions.length===1')
 q.close()
 print('OK · nascimento rápido offline, brinco repetido, recarga e intervalo entre partos')
 p.evaluate("rows[0][65]='Positivo';rows[0][67]='12/01/2026'")
 p.evaluate(iniciar_iatf)
 assert 'Positivo' not in p.locator('#result').text_content()
 for q in ['REPRO_TESTE_A','COD-B']:
  p.locator('#v0').fill(q)
  p.get_by_text('Guardar offline',exact=True).first.click()
  p.get_by_text('✓ Disponível offline').first.wait_for()
 assert p.locator('#savedBullCount').text_content()=='2'
 c.set_offline(True)
 p.reload()
 p.evaluate(iniciar_iatf)
 p.get_by_text('Pré-cadastrados (2)').click()
 p.get_by_text('É este touro').first.click()
 assert p.locator('#v0Code').input_value()=='COD-A'
 p.locator('#v0').fill('REPRO_TESTE_A')
 assert p.locator('#v0Code').input_value()==''
 p.locator('#v1').fill('Simulado')
 p.locator('#dgSave').click()
 p.locator('.brBack').click()
 p.get_by_text('Encerrar sessão',exact=True).click()
 p.reload()
 assert 'touro' not in p.locator('body').inner_text().lower()
 p.get_by_text('Sessões e pendências').first.click()
 p.locator('button').filter(has_text='Encerrada').first.click()
 p.get_by_text('Completar touro · REPRO_TESTE_A').click()
 c.set_offline(False)
 p.get_by_text('Buscar online').click()
 p.locator('#fixHits a').first.wait_for()
 p.get_by_text('É este touro').first.click()
 p.get_by_text('Salvar identificação').click()
 assert p.get_by_text('Completar touro · REPRO_TESTE_A').count()==0
 with p.expect_download() as out:p.get_by_text('Exportar Concept Plus').click()
 assert out.value.suggested_filename.endswith('.xlsx')
 assert not errors,errors
 print('OK · pré-cadastro de dois touros, offline, nome pendente, reabertura, correção online e Excel')
 c.set_offline(True)
 p.reload()
 p.get_by_text('Iniciar manejo',exact=True).click()
 p.click('#c0')
 assert not p.locator('#f65').count()
 p.locator('#c2').click()
 p.locator('#f65').select_option(index=1)
 p.locator('#c3').click()
 assert p.locator('#f65').is_visible()
 p.locator('#c3').click()
 assert not p.locator('#f65').count() and p.evaluate('!(65 in filters)')
 # O DG positivo deve ser posterior (ou do mesmo dia) à IA feita acima.
 p.evaluate("rows[0][65]='Positivo';rows[0][67]=localDay().split('-').reverse().join('/')")
 p.locator('#team').fill('Teste')
 for i,v in enumerate(['2026','PA','Municipio ficticio','Regional ficticia']):p.locator('#svc'+str(i)).fill(v)
 p.locator('#start').click()
 p.locator('#lot0').fill('Grupo 1')
 p.locator('#lot1').fill('5P')
 p.locator('#lot2').fill('Teste')
 for i,v in [(3,'Novo'),(4,'Nulípara'),(6,'NÃO')]:p.locator('#lot'+str(i)).select_option(v)
 p.get_by_text('Começar',exact=True).click()
 p.locator('#q').fill('A001')
 p.locator('#brGo').click()
 assert p.evaluate("reproState(rows[find('A001')],cycles(),sessions[0].date).status")== 'Prenha'
 assert p.get_by_text('Atenção: matriz prenha.',exact=True).is_visible()
 assert p.locator('#dgSave').is_disabled()
 p.evaluate('saveRow()')
 assert p.evaluate('sessions[0].records.length===0')
 p.get_by_text('Não é este').click()
 p.evaluate("rows[0][65]='';rows[0][67]=''")
 p.fill('#q','A001');p.click('#brGo')
 assert p.locator('#dgSave').is_enabled()
 p.locator('#brStrip button').nth(2).click()
 p.get_by_text('Usado 1x',exact=True).click()
 p.get_by_text('3,25',exact=True).click()
 p.get_by_text('Com CL',exact=True).click()
 p.locator('#dgSave').click()
 assert p.locator('#q').input_value()=='' and p.evaluate("document.activeElement.id==='q'")
 p.keyboard.type('A002')
 p.keyboard.press('Enter')
 assert 'Implante segue Usado 1x' in p.locator('#brNotes').text_content()
 for i,v in [(0,'5P'),(1,'Usado1x'),(2,''),(10,''),(12,'Grupo 1')]:assert p.locator('#v'+str(i)).input_value()==v,i
 assert not errors,errors
 print('OK · D0 offline, brinco limpo e em foco, lote preservado e implante repetido do anterior')
 p.get_by_text('Não é este').click()
 p.locator('.brBack').click()
 p.get_by_text('Encerrar sessão',exact=True).click()
 p.evaluate('setup();toggle(2)')
 p.locator('#team').fill('Teste')
 p.locator('#start').click()
 p.get_by_text('Começar',exact=True).click()
 p.evaluate("rows[0][65]='Positivo';rows[0][67]='12/01/2026'")
 p.locator('#q').fill('A001')
 p.locator('#brGo').click()
 p.get_by_text('Ver ficha completa').click()
 assert 'Positivo · 12/01/2026' in p.locator('#result').text_content()
 p.get_by_text('Voltar ao animal').click()
 assert p.locator('#v0').input_value()==''
 assert not errors,errors
 print('OK · DG somente no diagnóstico, sem herdar resultado antigo')
 p.get_by_role('button',name='Prenha',exact=True).click()
 p.locator('#dgSave').click()
 p.locator('.brBack').click()
 p.get_by_text('Encerrar sessão',exact=True).click()
 p.reload()
 p.get_by_text('Iniciar manejo',exact=True).click()
 p.get_by_text('DG + Ressincronização',exact=True).click()
 p.locator('#team').fill('Teste')
 p.locator('#start').click()
 p.locator('#lot0').fill('Grupo 1')
 p.locator('#lot1').fill('5P')
 p.locator('#lot3').select_option('Novo')
 p.get_by_text('Começar',exact=True).click()
 p.locator('#q').fill('A001')
 p.locator('#brGo').click()
 p.get_by_role('button',name='Permanece prenha',exact=True).click()
 assert not p.locator('#implantBody').is_visible()
 p.locator('#dgSave').click()
 p.locator('#q').fill('A002')
 p.locator('#brGo').click()
 p.get_by_role('button',name='Vazia',exact=True).click()
 assert p.locator('#implantBody').is_visible()
 p.get_by_text('Fica no rebanho',exact=True).click()
 assert not p.locator('#implantBody').is_visible()
 assert p.locator('#dgSave').text_content()=='Confirmar sem ciclicidade'
 p.get_by_text('Sem ciclar',exact=True).click()
 p.locator('#dgSave').click()
 p.locator('#q').fill('0023')
 p.locator('#brGo').click()
 p.get_by_role('button',name='Vazia',exact=True).click()
 p.get_by_text('3,25',exact=True).click()
 assert not p.get_by_text('Está ciclando?').is_visible()
 p.get_by_text('Com CL',exact=True).click()
 p.get_by_text('Confirmar DG e novo D0',exact=True).click()
 assert p.locator('#q').input_value()==''
 assert p.evaluate("sessions[0].records.map(z=>z.newD0)") == [False,False,True]
 assert p.evaluate("conceptRows(sessions[0]).slice(7).map(r=>r[7])")==['0023']
 assert p.evaluate("sessions[0].records[2].values['Ciclicidade DG']")=='SIM'
 assert p.evaluate("sessions[0].records[0].dgStage")=='final'
 assert not errors,errors
 print('OK · confirmação, só DG, novo D0 e exportação individual offline')
 b.close()
