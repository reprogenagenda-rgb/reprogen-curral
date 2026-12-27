"""Homologação real em Chromium, com a prévia local, sem rede e só dados fictícios."""
import http.server, shutil, threading
from playwright.sync_api import sync_playwright

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw):
        super().__init__(*a,directory='previa',**kw)
    def log_message(self,*a):
        pass

server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(server.server_port)+'/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),args=['--no-sandbox'])
    for width,height in [(360,620),(360,800),(800,1000)]:
        c=browser.new_context(viewport={'width':width,'height':height},has_touch=True,is_mobile=True)
        p=c.new_page()
        p.set_default_timeout(6000)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('dialog',lambda d:d.accept())
        p.goto(url)
        p.get_by_text('Pronto para uso offline').wait_for()
        assert [x.strip() for x in p.locator('#app button').all_inner_texts()] == ['Iniciar manejo','Consultar animal','Lançamentos rápidos','Sessões e pendências']
        assert p.locator('#app button').last.evaluate('(b)=>b.getBoundingClientRect().bottom<=innerHeight')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        for label in ['Consultar animal','Sessões e pendências','Iniciar manejo']:
            p.get_by_role('button',name=label).click()
            assert p.locator('#quickOpen').count()==0
            p.reload()
            p.locator('#quickOpen').wait_for()
        c.set_offline(True)
        p.reload()
        p.locator('#quickOpen').click()
        for kind in ['Morte','Venda','Pesagem','Desmama','Vacina','Vermífugo','Aborto','ECC']:
            p.get_by_role('button',name=kind,exact=True).click()
            assert p.evaluate("page==='quickEvent' && sessions.length===0"),kind
            assert p.locator('h1').inner_text()==kind
            assert p.locator('#start').count()==0
            p.fill('#qeAnimal','0023')
            p.press('#qeAnimal','Enter')
            p.locator('#qeSave').wait_for()
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),kind
            p.get_by_role('button',name='Voltar aos lançamentos rápidos').click()
        p.get_by_role('button',name='Nascimento',exact=True).click()
        assert p.evaluate("page==='quickBirth' && sessions.length===0")
        p.get_by_role('button',name='Início').click()
        p.locator('#quickOpen').click()
        p.get_by_role('button',name='Pesagem',exact=True).click()
        p.fill('#qeAnimal','0023');p.press('#qeAnimal','Enter')
        p.fill('#qeV0','350')
        p.click('#qeSave')
        assert p.evaluate("sessions.length===1 && sessions[0].ops[0]==='Pesagem' && sessions[0].end && sessions[0].records[0].id==='0023'")
        p.get_by_role('button',name='Novo lançamento').click()
        p.get_by_role('button',name='Morte',exact=True).click()
        p.fill('#qeAnimal','0023');p.press('#qeAnimal','Enter')
        p.select_option('#qeV0','Doença')
        p.click('#qeSave')
        assert p.evaluate("sessions.length===2 && sessions[0].ops[0]==='Morte' && !alive(rows[find('0023')])")
        p.reload();p.locator('#quickOpen').wait_for()
        assert p.evaluate("sessions.length===2 && !alive(rows[find('0023')])")
        assert not errors,errors
        print(f'OK · {width}px, nove rotas, reabertura offline e saída do rebanho')
        c.close()
    browser.close()

