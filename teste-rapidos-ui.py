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
        assert [x.strip() for x in p.locator('#app button:visible').all_text_contents()] == ['Iniciar manejo','Consultar animal','Lançamentos rápidos','Sessões e pendências']
        assert p.locator('#app button:visible').last.evaluate('(b)=>b.getBoundingClientRect().bottom<=innerHeight')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        settings=p.locator('#app details').filter(has_text='Som e vibração')
        settings.locator('summary').click()
        assert [x.strip() for x in settings.locator('button:visible').all_text_contents()]==['Salvo','Pendência','Identificação','Divergência reprodutiva','Erro']
        assert settings.locator('input[type=checkbox]').count()==2
        settings.locator('summary').click()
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
            assert p.locator('h1').text_content()==kind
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
    # Um manejo já preenchido e uma sessão antiga da fila. Nada vai à rede.
    for w,h in [(360,780),(390,844),(820,1180),(1180,820)]:
        c=browser.new_context(viewport={'width':w,'height':h},has_touch=w<1000,is_mobile=w<1000)
        errors=[]
        def abrir():
            p=c.new_page()
            p.set_default_timeout(6000)
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.on('dialog',lambda d:d.accept())
            p.goto(url)
            p.locator('#quickOpen').wait_for()
            return p
        p=abrir()
        p.get_by_text('Pronto para uso offline').wait_for()
        c.set_offline(True)
        original,antiga=p.evaluate('''()=>{
          const s={envio:'aberto',start:new Date().toISOString(),date:localDay(),farm:rows[0][0],
            team:'Teste',ops:['Morte'],guia:{modo:'usual'},filters:{},expected:8,
            records:[{id:'A001',time:new Date().toISOString(),values:{'Causa da morte':'Doença'},issues:[]}]}
          put([s,{...s,envio:'fila',end:s.start,ops:['Pesagem'],records:[{id:'A002',values:{'Peso (kg)':'301'},issues:[]}]}])
          rebuild();home();return sessions
        }''')
        for kind in ['Venda','Desmama','Vacina','Vermífugo','Aborto','ECC','Pesagem','Morte','Nascimento']:
            p.click('#quickOpen')
            p.get_by_role('button',name=kind,exact=True).click()
            assert p.evaluate('page')==('quickBirth' if kind=='Nascimento' else 'quickEvent')
            assert p.evaluate('sessions')==[original,antiga]
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            p.get_by_role('button',name='Início').click()
        for kind,op in [('Morte','Morte'),('Nascimento','Parto')]:
            p.click('#quickOpen')
            p.get_by_role('button',name=kind,exact=True).click()
            if kind=='Morte':
                p.fill('#qeAnimal','A002');p.press('#qeAnimal','Enter')
                p.select_option('#qeV0','Doença')
                p.click('#qeSave')
            else:
                p.fill('#qbMother','0023');p.press('#qbMother','Enter')
                p.get_by_text('Fêmea',exact=True).first.click()
                p.fill('#qbTag','0023A');p.click('#qbSave')
            p.get_by_role('button',name='Conferir sessão',exact=True).click()
            assert p.evaluate('page')=='summary'
            assert p.get_by_text('Sessão encerrada',exact=True).is_visible()
            assert p.evaluate('sessions[1].ops')==[op]
            assert p.evaluate('sessions[0]')==original and p.evaluate('sessions.at(-1)')==antiga
            p.close()
            p=abrir()
            p.get_by_text('Continuar manejo',exact=True).click()
            assert p.evaluate("page==='work' && sessions[1].end && sessions[1].records.length===1")
            assert p.evaluate('sessions[0]')==original
            p.click('.brBack')
            assert p.evaluate('page')=='summary' and p.get_by_text('Continuar manejo',exact=True).is_visible()
            p.get_by_role('button',name='Início').click()
        assert p.evaluate('sessions.length')==4
        assert not errors,errors
        c.close()
        print('OK',w,h,'manejo, resumo, fila e duas reaberturas offline')
    browser.close()
