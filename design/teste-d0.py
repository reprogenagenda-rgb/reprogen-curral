import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('google-chrome'))
 for width in [360,412,1280]:
  p=b.new_page(viewport=dict(width=width,height=820),is_mobile=width<600,has_touch=True)
  p.set_default_timeout(4000)
  errors=[]
  p.on('pageerror',lambda e: (errors.append(str(e)),print('ERRO',e)))
  p.goto(Path('design/d0.html').resolve().as_uri())
  def press(name):p.get_by_role('button',name=name,exact=True).click()
  def v(k):return p.locator('#'+k).input_value()
  def check():
   assert not errors,errors
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  check();press('Confirmar serviço e recolher');check()
  press('Usar neste lote e recolher');press('A001');check()
  press('3,25');press('Com CL');press('Salvar D0 e próxima matriz')
  assert p.locator('#total').inner_text()=='1'
  def ready():
   assert v('animal')=='' and p.locator('#animal').get_attribute('placeholder') is None
   assert p.evaluate("document.activeElement.id==='animal'")
   assert v('ecc')=='' and not p.locator('#individual').is_visible()
   assert not p.locator('#cyc .on').count()
  ready()
  assert v('batch')=='01' and v('g0')=='5' and v('s0')=='Fazenda Modelo'
  p.keyboard.type('A002')
  assert v('animal')=='A002'
  assert v('ecc')=='' and v('a2')=='Usado 1x' and v('a3')=='Angus × Nelore'
  p.locator('#a2').select_option('Usado 2x')
  press('3,00');press('Sem CL');press('Salvar D0 e próxima matriz')
  ready()
  press('B014');press('Salvar D0 e próxima matriz')
  assert p.locator('#total').inner_text()=='2'
  assert v('animal')=='B014'
  press('Trocar para o lote 02')
  assert v('a0')=='6' and v('a8')=='R30'
  press('2,75');press('Com CL');press('Salvar D0 e próxima matriz')
  assert p.locator('#total').inner_text()=='3'
  ready()
  assert v('batch')=='02' and v('g0')=='6'
  press('IATF');check()
  assert 'A001' in p.locator('#other').inner_text() and 'Usado 2x' in p.locator('#other').inner_text()
  press('D0');check()
  print('OK · prévia D0',width)
  p.close()
 b.close()
