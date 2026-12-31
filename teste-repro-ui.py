"""Fluxo real da 1.39 em prévia privada, sem conexão ou registros reais."""
import http.server,shutil,threading
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw):super().__init__(*a,directory='previa',**kw)
    def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),H)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),args=['--no-sandbox'])
    for width in (360,800):
        c=b.new_context(viewport={'width':width,'height':900},is_mobile=True,has_touch=True)
        p=c.new_page();p.set_default_timeout(9000);errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)));p.on('dialog',lambda d:d.accept())
        p.goto('http://127.0.0.1:'+str(server.server_port)+'/')
        p.get_by_text('Pronto para uso offline').wait_for();c.set_offline(True)
        p.evaluate('''()=>{const farm=rows[0][0],date=localDay(),past=new Date(Date.now()-84*864e5).toISOString().slice(0,10),now=new Date().toISOString(),r=rows[find('0023')];const z={id:r[8],rfid:r[4],time:now,values:{Touro:'Modelo Alfa'},issues:[]};const ia={envio:'ia-teste',base:'',farm,date:past,start:past,end:past,team:'Equipe teste',ops:['IATF'],filters:{},expected:1,records:[z]};const dg={...ia,envio:'dg-teste',date,start:now,end:now,ops:['DG final'],records:[{...z,values:{Resultado:'1 · Prenhe'},issues:['Vincular IATF'],iaRef:''}]};put([dg,ia]);rebuild();summary(0)}''')
        p.locator('summary').filter(has_text='Vincular IATF').first.click()
        p.get_by_role('button',name='0023 · Corrigir').click()
        assert p.locator('#iaRef').input_value()=='ia-teste'
        assert p.locator('#iaRef option').count()==3
        p.get_by_role('button',name='Salvar correção').click()
        p.get_by_text('Nenhuma pendência.').wait_for()
        assert p.evaluate("sessions.find(t=>t.envio==='dg-teste').records[0].iaRef==='' && cycles().find(t=>t.envio==='dg-teste').records[0].iaRef==='ia-teste'")
        p.reload();p.locator('#quickOpen').wait_for()
        assert p.evaluate("cycles().find(t=>t.envio==='dg-teste').records[0].issues.length===0")
        p.click('#quickOpen');p.get_by_role('button',name='Diagnóstico de gestação',exact=True).click();p.fill('#qeAnimal','0023');p.press('#qeAnimal','Enter')
        p.locator('.reproSnapshot').wait_for();p.locator('.reproSnapshot summary').first.click()
        p.get_by_text('Inseminações · 1').wait_for();p.get_by_text('Partos · 0').wait_for()
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not errors,errors
        print(f'OK · {width}px, histórico clicável, correção imutável e reabertura offline')
        # Dois DG independentes da IA, um com idade e outro sem idade.
        for tag,age in [('A001','84'),('A002','')]:
            p.reload();p.locator('#quickOpen').wait_for()
            p.click('#quickOpen');p.get_by_role('button',name='Diagnóstico de gestação',exact=True).click()
            p.fill('#qeAnimal',tag);p.press('#qeAnimal','Enter')
            p.select_option('#qeV0',label='Prenha') if p.locator('#qeV0 option').filter(has_text='Prenha').count() else p.select_option('#qeV0',value='1 · Prenhe')
            p.select_option('#iaRef','natural')
            if age:p.fill('#qgestAge',age)
            else:assert 'idade opcional' in p.locator('#qgestPreview').text_content()
            p.click('#qeSave')
            assert p.evaluate("sessions[0].records[0].issues.includes('Conferir idade gestacional')") is False
        p.reload();p.locator('#quickOpen').wait_for()
        p.evaluate('readOnly()');p.get_by_text('Filtrar rebanho',exact=True).click()
        p.select_option('#readRepro','Prenha')
        assert p.evaluate("matches.map(j=>rows[j][8]).sort()") == ['0023','A001','A002']
        p.fill('#q','A001');assert p.locator('.frState').text_content().startswith('Prenha')
        assert '84 dias' in p.locator('.reproSnapshot').text_content()
        p.fill('#q','A002');assert 'Sem previsão' in p.locator('.reproSnapshot').text_content()
        p.fill('#q','');p.select_option('#readRepro','');p.select_option('#f1','MACHO')
        assert p.evaluate("matches.map(j=>rows[j][8]).sort()") == ['C008','T01']
        p.select_option('#readRepro','Prenha');assert p.evaluate('matches.length')==0
        p.fill('#q','A001');assert 'fora dos filtros' in p.locator('#result').text_content()
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not errors,errors
        print(f'OK · {width}px, monta natural com e sem idade, filtros combinados e consulta offline')
        c.close()
    b.close()
