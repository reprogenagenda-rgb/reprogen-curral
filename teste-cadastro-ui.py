"""Cadastro direto no Curral: navegador, dados fictícios, sem nuvem."""
import http.server, shutil, threading, os, tempfile, subprocess, re
from pathlib import Path
from playwright.sync_api import sync_playwright
class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw):super().__init__(*a,directory='previa',**kw)
    def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(server.server_port)+'/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),args=['--no-sandbox'])
    for w,h in [(360,780),(390,844),(820,1180),(1180,820)]:
        c=browser.new_context(viewport={'width':w,'height':h},has_touch=w<1000,is_mobile=w<1000,locale='pt-BR')
        p=c.new_page();p.set_default_timeout(8000);errors=[];external=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('dialog',lambda d:d.accept())
        p.on('request',lambda r:external.append(r.url) if not r.url.startswith(url) else None)
        p.goto(url);p.get_by_text('Pronto para uso offline').wait_for()
        # Cadastro rápido enquanto offline. Chip via leitor (roteamento simulado).
        c.set_offline(True);p.reload();p.click('#quickOpen')
        p.get_by_role('button',name='Cadastrar animal',exact=True).click()
        assert p.locator('h1').text_content()=='Cadastrar animal'
        p.fill('#caTag','0098-Z');p.select_option('#caSex','FÊMEA');assert p.locator('#caPurpose').input_value()=='REPRODUÇÃO'
        p.fill('#caLot','Lote novo');p.fill('#caRace','Nelore');p.select_option('#caOrigin','Compra');p.fill('#caSource','Origem fictícia')
        assert p.evaluate("deliverChip('000000000000099',()=>{},'')===true")
        assert p.locator('#caChip').input_value()=='000000000000099'
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        if os.environ.get('REPROGEN_CADASTRO_IMAGENS') and w in (360,820,1180):
            p.screenshot(path=str(Path(os.environ['REPROGEN_CADASTRO_IMAGENS'])/f'Cadastro-{w}.png'),full_page=True)
        p.click('#caSave');assert p.get_by_text('Animal cadastrado',exact=True).is_visible()
        assert p.evaluate("sessions.length===1 && sessions[0].ops[0]==='Cadastro' && sessions[0].end && find('0098-Z')!==undefined")
        p.reload();p.locator('#quickOpen').wait_for();assert p.evaluate("find('0098-Z')!==undefined && sessions.length===1")
        p.get_by_role('button',name='Iniciar manejo').click()
        p.get_by_role('button',name='Cadastro de animais',exact=True).click()
        p.fill('#caTag','0099-Z');p.select_option('#caSex','MACHO');assert p.locator('#caPurpose').input_value()=='ENGORDA'
        p.fill('#caLot','Recria');p.fill('#caRace','Angus');p.click('#caSave')
        p.get_by_role('button',name='Cadastrar próximo').click()
        assert p.locator('#caTag').input_value()=='' and p.locator('#caChip').input_value()=='' and p.locator('#caLot').input_value()=='RECRIA'
        p.fill('#caTag','0099-Z');p.click('#caSave');assert p.get_by_text('já é de outro animal',exact=False).is_visible()
        p.fill('#caTag','0100-Z');p.click('#caSave');assert p.evaluate("sessions.length===3 && find('0100-Z')!==undefined")
        # Um manejo de Morte aberto, com registro, permanece idêntico durante cadastro rápido.
        p.evaluate("""()=>{const old={envio:'m-aberto',base:'',farm:rows[0][0],date:localDay(),ops:['Morte'],start:new Date().toISOString(),filters:{},expected:2,records:[{id:'0023',rfid:'000000000000003',values:{'Causa da morte':'Doença'},issues:[],time:new Date().toISOString()}]};put([old,...sessions]);rebuild();home()}""")
        before=p.evaluate('JSON.stringify(sessions[0])');p.click('#quickOpen');p.get_by_role('button',name='Cadastrar animal',exact=True).click()
        p.fill('#caTag','0101-Z');p.select_option('#caSex','?');p.click('#caSave')
        assert p.evaluate('JSON.stringify(sessions[0])')==before
        assert p.evaluate("sessions[1].ops[0]==='Cadastro' && sessions[1].end && rows[find('0101-Z')][1]===null")
        p.reload();p.locator('#quickOpen').wait_for();assert p.evaluate('JSON.stringify(sessions[0])')==before
        c.set_offline(False);p.reload();p.locator('#quickOpen').wait_for();assert p.evaluate('JSON.stringify(sessions[0])')==before
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not external,external
        assert not errors,errors
        print(f'OK · {w}×{h} cadastro rápido, sequência, leitor simulado, duplicidade, reabertura, fila e manejo preservado')
        c.close()
    # Instala a prévia 1.36, conserva uma fila antiga e atualiza a mesma origem.
    base='36e195962ecc04ee2d90ca8d7f16de5f8c331bb1'
    if subprocess.run(['git','cat-file','-e',base],capture_output=True).returncode:
        subprocess.run(['git','fetch','--depth=1','origin',base],check=True)
    with tempfile.TemporaryDirectory() as d:
        td=Path(d)
        for f in ['index.html','sw.js','manifest.webmanifest','icon192.png','icon512.png']:
            (td/f).write_bytes(subprocess.check_output(['git','show',base+':previa/'+f]))
        from functools import partial
        class Fresh(http.server.SimpleHTTPRequestHandler):
            def log_message(self,*a):pass
            def end_headers(self):
                self.send_header('Cache-Control','no-store')
                super().end_headers()
            def send_head(self):
                for key in ('If-Modified-Since','If-None-Match'):
                    if key in self.headers:del self.headers[key]
                return super().send_head()
        oldserver=http.server.ThreadingHTTPServer(('127.0.0.1',0),partial(Fresh,directory=d))
        threading.Thread(target=oldserver.serve_forever,daemon=True).start()
        u='http://127.0.0.1:'+str(oldserver.server_port)+'/'
        c=browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
        p=c.new_page();p.on('dialog',lambda d:d.accept());p.goto(u)
        p.get_by_text('Pronto para uso offline').wait_for()
        p.click('#quickOpen');p.get_by_role('button',name='Pesagem',exact=True).click()
        p.fill('#qeAnimal','0023');p.press('#qeAnimal','Enter');p.fill('#qeV0','350');p.click('#qeSave')
        before=p.evaluate('JSON.stringify(sessions)')
        for f in ['index.html','sw.js','manifest.webmanifest','icon192.png','icon512.png']:
            shutil.copyfile(Path('previa')/f,td/f)
        p.evaluate("""async()=>{const r=await navigator.serviceWorker.ready;await r.update()}""")
        # A troca acontece por conta própria. Pergunta de novo até o cache novo assumir: função assíncrona em wait_for_function não espera a resposta.
        novo=re.search(r"name='([^']+)'",Path('previa/sw.js').read_text()).group(1)
        for _ in range(150):
            if p.evaluate("""async nome=>{const r=await navigator.serviceWorker.ready,k=await caches.keys();if(r.installing||r.waiting||r.active?.state!=='activated'||!k.includes(nome)||k.some(x=>x.startsWith('rp-teste-')&&x!==nome))return false;const x=await (await caches.open(nome)).match('index.html');return !!x&&(await x.text()).includes('cadastroOpen')}""",novo):break
            p.wait_for_timeout(100)
        else:raise AssertionError('a versão nova não assumiu')
        p.reload();p.locator('#quickOpen').click();p.get_by_role('button',name='Cadastrar animal',exact=True).wait_for()
        assert p.evaluate('JSON.stringify(sessions)')==before
        c.set_offline(True);p.reload();p.locator('#quickOpen').click();p.get_by_role('button',name='Cadastrar animal',exact=True).click()
        p.fill('#caTag','NOVO-001');p.select_option('#caSex','MACHO');p.click('#caSave')
        assert p.evaluate("sessions.length===2 && JSON.stringify(sessions.slice(1))")==before
        print('OK · atualização 1.36→1.37, mesma origem/cache, fila antiga e cadastro offline')
        c.close();oldserver.shutdown()
    browser.close()
server.shutdown()
