"""Regressão visual: brinco e chip exato, em telas reais, sem nuvem."""
import http.server,threading,shutil,json,os
from pathlib import Path
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),H)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}'
def identity(p,container,tag,chip):
 box=p.locator(container).first
 label=box.locator('.idChip').first
 assert label.count(),f'{container}: chip não imediatamente visível para {tag}'
 assert label.text_content()==chip,(container,label.text_content(),chip)
 vis=box.locator('.idVisual, h1.num').first
 assert tag in vis.text_content()
 assert vis.bounding_box()['y']<label.bounding_box()['y'],container
 assert float(label.evaluate('(e)=>parseFloat(getComputedStyle(e).fontSize)'))<float(vis.evaluate('(e)=>parseFloat(getComputedStyle(e).fontSize)')),container
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),container
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('google-chrome'))
 for w,h in [(360,780),(390,844),(820,1180),(1180,820)]:
  c=b.new_context(viewport={'width':w,'height':h},has_touch=w<1000)
  c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
  p=c.new_page();p.set_default_timeout(4000)
  p.goto(url+'/previa/')
  p.get_by_text('Pronto para uso offline').wait_for()
  p.get_by_text('Consultar animal',exact=True).first.click()
  p.fill('#q','0023')
  identity(p,'#result .fTop','0023','000000000000003')
  if os.environ.get('QA_IMAGENS'):p.screenshot(path=Path(os.environ['QA_IMAGENS'])/f'Curral-{w}.png')
  p.evaluate("rows[find('A001')][4]=null")
  p.fill('#q','A001')
  identity(p,'#result .fTop','A001','Sem chip cadastrado')
  p.fill('#q','0023')
  p.reload()
  p.get_by_text('Consultar animal',exact=True).first.click()
  p.fill('#q','0023')
  identity(p,'#result .fTop','0023','000000000000003')
  p.get_by_role('button',name='Início').click()
  c.set_offline(True)
  p.click('#quickOpen')
  p.get_by_role('button',name='Morte',exact=True).click()
  p.fill('#qeAnimal','0023')
  identity(p,'#qeMatches button','0023','000000000000003')
  p.press('#qeAnimal','Enter')
  identity(p,'#qeMatches .panel','0023','000000000000003')
  p.get_by_role('button',name='Voltar aos lançamentos rápidos').click()
  p.get_by_role('button',name='Nascimento',exact=True).click()
  p.fill('#qbMother','0023')
  p.press('#qbMother','Enter')
  identity(p,'#qbForm .panel','0023','000000000000003')
  p.get_by_role('button',name='Início').click()
  p.evaluate("""() => {
   const s={envio:crypto.randomUUID(),date:localDay(),start:'10:00',farm:rows[0][0],team:'Teste',ops:['Pesagem'],filters:{},expected:rows.length,records:[]};
   put([s,...sessions]);work();openRow(find('0023'))
  }""")
  identity(p,'#capture .brWho','0023','000000000000003')
  assert p.evaluate('sessions[0].records.length===0')
  # Central real: base exclusivamente sintética e nenhuma requisição externa.
  c.set_offline(False)
  web=c.new_page()
  web.goto(url+'/dist/central.html')
  web.evaluate("""async (base)=>{
   central=true;updateMode();try{await dashboard()}catch{}
   inspected={h:{fazenda:base[1][0][0],criado:'2026-12-19'},animals:base[1]};
   herdDashboard();deskNav('find')
  }""",json.loads(Path('exemplo.json').read_text()))
  web.fill('#animalSearch','0023')
  identity(web,'#animalFile .animalPaper','0023','000000000000003')
  identity(web,'#herdList .item','0023','000000000000003')
  if os.environ.get('QA_IMAGENS'):web.screenshot(path=Path(os.environ['QA_IMAGENS'])/f'Central-{w}.png')
  c.close()
  print(f'OK · {w}×{h}, ficha, sem chip, reabertura')
 b.close()
server.shutdown()
