import os,shutil,tempfile,threading,http.server
from playwright.sync_api import sync_playwright
root=tempfile.mkdtemp()
version=open('dist/nuvem.js').read().split("const appVersion='")[1].split("'")[0]
def deploy(old=False):
 shutil.copytree('dist',root,dirs_exist_ok=True)
 if old:shutil.copytree('old114',root,dirs_exist_ok=True)
 for f in ["sw.js","nuvem.js"]:
  stamp=1700000000 if old else 1800000000
  os.utime(os.path.join(root,f),(stamp,stamp))
class Handler(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,**kw,directory=root)
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
base='http://127.0.0.1:'+str(server.server_port)+'/'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('google-chrome'),args=['--no-sandbox'])
 for method in ['repair','normal','resume']:
  deploy(method!='resume')
  ctx=b.new_context(is_mobile=True,viewport=dict(width=360,height=800),has_touch=True)
  p=ctx.new_page();p.set_default_timeout(20000);p.on('pageerror',lambda e: print('error',e));p.on("console",lambda m:print(m.text[:120]));p.goto(base+'index.html')
  def check(ver):
   try:p.wait_for_function('document.querySelector("#appUpdate")?.innerText.includes("Versão '+ver+' · Atualizado")')
   except:print(p.locator('body').inner_text()[-250:]);raise
  check(version if method=='resume' else '1.14')
  p.evaluate("localStorage.setItem('teste','ok')")
  deploy()
  if method=='repair':
   p.goto(base+'atualizar.html');p.locator('#start').click();p.wait_for_function('!document.querySelector("#start").disabled',timeout=50000);print(p.locator('output').inner_text());assert p.locator('#links').is_visible();p.locator('a').first.click()
  elif method=='normal':
   p.locator('#email').fill('teste@exemplo.com');p.locator('#appUpdate button').click()
   p.get_by_text('Atualizar agora').wait_for()
   assert p.locator('#email').input_value()=='teste@exemplo.com'
   p.locator('#email').fill('');p.on('dialog',lambda d:d.accept());p.locator('#appUpdate button').click()
  else:
   p.evaluate("lastCheck=0;document.dispatchEvent(new Event('visibilitychange'))")
  check(version)
  ctx.set_offline(True)
  for file in ['central.html','index.html']:
   p.goto(base+file);assert version in p.locator('#appUpdate').inner_text();assert p.evaluate("localStorage.teste")=='ok'
  print('OK',method);ctx.close()
 b.close()
