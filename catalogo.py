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
 p.goto(root+'/Busca/Raca/8',wait_until='domcontentloaded',timeout=25000)
 p.wait_for_timeout(4500)
 print('INFO',p.locator('select').evaluate_all("els=>els.slice(0,3).map(s=>[...s.options].slice(0,6).map(o=>[o.value,o.textContent.trim()]))"))
 breeds={}
 for sel in p.locator("select").all()[:2]:
  options=sel.locator('option').evaluate_all("e=>e.map(o=>[o.value,o.textContent.trim()])")
  for val,label in options:
   if re.search('zebu|leite',label,re.I):
    sel.select_option(value=val,timeout=3500,force=True)
    p.wait_for_timeout(2200)
    opts=p.locator('select option').evaluate_all("els=>els.map(o=>[o.value,o.textContent.trim()]).filter(a=>/nelore|gir|holand|guzer/i.test(a[1]))")
    print('INFO',opts[:20])
    for v,n in opts:
     if re.fullmatch('[0-9]+',v):breeds[v]=n
 for v,n in breeds.items():
  if re.search('nelore|gir leiteiro|girolando|holand',n,re.I):
   try:read(root+'/Busca/Raca/'+v)
   except Exception as e:print('INFO',str(e)[:80])
 b.close()
