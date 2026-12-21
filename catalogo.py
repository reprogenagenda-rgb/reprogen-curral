import shutil,json,re
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('google-chrome'))
 p=b.new_page()
 p.route('**/*',lambda r:r.abort() if r.request.resource_type in ('image','media','font') else r.continue_())
 root='https://touros.altagenetics.com.br'
 def read(url):
  p.goto(url,wait_until='domcontentloaded',timeout=25000)
  p.locator('a[ng-bind="item.CODE"]').first.wait_for(timeout=17000)
  rows=p.locator('tr').evaluate_all("""rr=>rr.map(r=>['NOME','REGISTRO','CODE'].map(k=>r.querySelector('a[ng-bind="item.'+k+'"]')?.textContent.trim()).concat([r.querySelector('a[ng-bind="item.NOME"]')?.getAttribute('href')])).filter(a=>a.every(Boolean))""")
  print('INFO',url,len(rows))
  for n,r,c,u in rows:
   if re.fullmatch('/Busca/Touro/[0-9]+(/[a-zA-Z0-9_-]+)?',u) and max(map(len,[n,r,c]))<100 and all(v not in ['-','0'] for v in [r,c]):
    print('data',json.dumps([n,r,c,u],ensure_ascii=False))
 read(root+'/Busca/Raca/8')
 opts=p.locator('select option').evaluate_all("els=>els.map(o=>[o.value,o.textContent.trim()]).filter(a=>/nelore|gir|holand|brangus|angus/i.test(a[1]))")
 print('INFO',opts[:30])
 for val,name in opts:
  if name.lower() in ['nelore','nelore po','girolando','gir leiteiro','brangus','holandês'] and re.fullmatch('(number:)?[0-9]+',val):
   try:read(root+'/Busca/Raca/'+val.split(':')[-1])
   except Exception as e:print('INFO',str(e)[:70])
 b.close()
