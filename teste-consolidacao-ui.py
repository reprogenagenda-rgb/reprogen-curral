"""Consolidação 1.46 no navegador: Curral e Central com nuvem simulada, sem internet, e a troca da 1.45 para a versão nova.

Usa a mesma página da homologação (homologacao.py). Só dados inventados. Fotos opcionais em REPROGEN_FOTOS.
"""
import http.server,json,os,re,shutil,subprocess,tempfile,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
import homologacao,versao
FOTOS=os.environ.get('REPROGEN_FOTOS')
def servir(pasta):
    class H(http.server.SimpleHTTPRequestHandler):
        def __init__(s,*a,**k):super().__init__(*a,directory=str(pasta),**k)
        def log_message(s,*a):pass
        def end_headers(s):s.send_header('Cache-Control','no-cache');super().end_headers()
    sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=sv.serve_forever,daemon=True).start();return f'http://127.0.0.1:{sv.server_port}/'
def percurso(b,url,w,h):
    c=b.new_context(viewport={'width':w,'height':h},has_touch=w<1000,is_mobile=w<1000,locale='pt-BR');p=c.new_page();p.set_default_timeout(9000);erros=[];fora=[]
    p.on('pageerror',lambda e:erros.append(str(e)));p.on('request',lambda r:fora.append(r.url) if not r.url.startswith((url,'data:','blob:')) else None)
    def olha(nome):
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),nome+' passa da largura em '+str(w)
        if FOTOS:p.screenshot(path=f'{FOTOS}/{w}x{h}-{nome}.png',full_page=nome.endswith('+'))
    inicio=lambda:p.get_by_role('button',name='Início').click()
    def manejo(nome):
        inicio() if p.locator('#head button:has-text("Início")').count() else None
        p.get_by_role('button',name='Iniciar manejo').click();p.locator('button.choice',has_text=re.compile('^'+nome+'$')).click();p.click('#start');p.click('.brStart .brMain')
    def animal(n):p.fill('#q',n);p.click('#brGo');p.wait_for_selector('#capture')
    encerra=lambda:(p.click('.brBack'),p.get_by_role('button',name='Encerrar sessão').click())
    p.goto(url);p.get_by_role('button',name='Iniciar manejo').wait_for();hoje=p.evaluate('localDay()')
    # Sem internet: parto de gêmeos sem brinco, no lançamento rápido.
    p.click('#hmRede');p.click('#quickOpen');p.click('#quickBirth');p.fill('#qbMother','3087');p.locator('#qbMatches button').first.click()
    assert p.locator('#qbSecond').is_hidden();p.locator('#qbCalf1 .choice').nth(0).click();p.fill('#qbKg','28');p.click('#qbTwin');assert p.locator('#qbTag2').is_visible();p.locator('#qbCalf2 .choice').nth(1).click();p.fill('#qbKg2','26');olha('nascimento-gemeos+')
    p.click('#qbSave');p.get_by_text('Nascimento salvo').wait_for();assert '1 parto · 2 crias · gêmeos' in p.locator('#app').inner_text();olha('nascimento-salvo')
    assert p.evaluate("queue().length")==1
    # Fecha e abre sem internet. As crias continuam e a consulta mostra as duas.
    p.reload();p.get_by_role('button',name='Consultar animal').click();assert p.evaluate("queue().length")==1
    p.fill('#q','3087');t=p.locator('#result').inner_text();assert 'Crias do último parto · 2' in t and 'Cria da 3087' in t and 'Cria 2 da 3087' in t and f'3087-{hoje}-2' in t and '28 kg' in t and '26 kg' in t,t[:900];olha('ficha-gemeos+')
    p.get_by_role('button',name='Consultar ficha da cria').nth(1).click();t=p.locator('#result').inner_text();assert 'Cria 2 da 3087' in t and 'MACHO' in t.upper();olha('ficha-cria+')
    # O brinco definitivo entra pelo cadastro e o histórico continua.
    p.get_by_role('button',name='Editar cadastro').click();assert p.locator('#ed8').input_value()=='';p.fill('#ed8','9205');p.click('#edSave');p.wait_for_selector('#edSave',state='detached')
    assert p.evaluate("rows[find('9205')][28]")=='3087' and p.evaluate(f"find('3087-{hoje}-2')")is None
    # DG das vazias, com os três destinos, ainda sem internet.
    manejo('Diagnóstico de gestação')
    for n,i,texto in (('3081',1,'Monta natural'),('3083',2,'Descarte'),('3084',0,'Permanece no rebanho')):
        animal(n);assert p.locator('#destBox').is_hidden();p.locator('#dgButtons button').nth(1).click();assert p.locator('#destBox').is_visible()
        p.locator('[data-dest]').nth(i).click();p.locator('[data-k="Ciclicidade DG"] button').first.click();olha('dg-vazia');assert p.locator('#dgSave').inner_text()=='Confirmar';p.click('#dgSave');p.wait_for_selector('#brGo')
        z=p.evaluate('sessions[0].records.at(-1)');assert z['values']['Resultado']=='0 · Vazia' and z['values']['Destino da matriz']==texto and z['iaRef']
        assert p.evaluate(f"alive(rows[find('{n}')])")
    animal('3082');p.locator('#dgButtons button').nth(0).click();assert p.locator('#destBox').is_hidden();p.click('#dgSave');p.wait_for_selector('#brGo')
    encerra();t=p.locator('#app').inner_text();assert '1 no rebanho · 1 para monta natural · 1 para descarte' in t,t[:600];olha('resumo-dg+')
    # Parto de gêmeos com brincos, no manejo.
    manejo('Parto');animal('3088');
    if w<1000:assert p.evaluate("document.querySelector('#twBtn').getBoundingClientRect().bottom<=document.querySelector('#dgSave').getBoundingClientRect().top+1"),'a pergunta dos gêmeos fica à vista'
    olha('parto');q=lambda k:p.locator(f'#capture .brAsks:not(.brTwin) [data-k="{k}"]')
    q('Brinco da cria').locator('input').fill('9201');q('Peso ao nascer (kg)').locator('input').fill('30');q('Sexo da cria').get_by_role('button',name='Fêmea').click();q('Condição').get_by_role('button',name='Viva').click()
    p.click('#twBtn');assert 'sexo da 2ª cria' in p.locator('#dgSave').inner_text();p.fill('#tw-id','9202');p.fill('#tw-kg','27');p.locator('[data-tw=sexo]').nth(1).click();p.locator('[data-tw=estado]').nth(0).click();olha('parto-gemeos+');assert p.locator('#dgSave').inner_text()=='Confirmar'
    p.click('#dgSave');p.wait_for_selector('#brGo');assert '2 crias no rebanho' in p.locator('#brSaved').inner_text();assert p.evaluate("[rows[find('9201')][1],rows[find('9202')][1],rows[find('9202')][49],sessions[0].records.length].join()")=='FÊMEA,MACHO,27,1'
    encerra();inicio();assert p.evaluate('queue().length')==4
    # Volta a internet: a fila esvazia, e enviar de novo não duplica.
    antes=p.evaluate("HM.ler().linhas.length");p.click('#hmRede');p.wait_for_function('queue().length===0');n=p.evaluate("HM.ler().linhas.length");assert n==antes+4,(antes,n)
    p.evaluate("()=>{for(const s of allSessions())localStorage.removeItem(storeKey+s.envio)}");p.evaluate('sendPending()');p.wait_for_function('queue().length===0');assert p.evaluate("HM.ler().linhas.length")==n
    # Morte pelo lançamento rápido: a mãe leva à cria.
    p.click('#quickOpen');p.get_by_role('button',name='Morte',exact=True).click();p.fill('#qeAnimal','3092');p.press('#qeAnimal','Enter');assert 'Escolha a vaca ou a cria' in p.locator('#qeWarn').inner_text();olha('morte-cria');inicio()
    # 1.47: morte lançada por engano não trava o DG, e o descarte sem DG entra na mesma lista do descarte da vazia.
    p.click('#quickOpen');p.get_by_role('button',name='Morte',exact=True).click();p.fill('#qeAnimal','3085');p.press('#qeAnimal','Enter');p.locator('#qeV0').select_option(index=1);p.click('#qeSave');p.wait_for_function("!alive(rows[find('3085')])");inicio()
    manejo('Diagnóstico de gestação')
    p.fill('#q','T1');p.click('#brGo');p.get_by_text('Alerta: confira o animal').wait_for();assert 'Macho' in p.locator('#result').inner_text();olha('dg-macho');p.get_by_role('button',name='Corrigir').click()
    p.fill('#q','3085');p.click('#brGo');p.get_by_text('Alerta: saiu do rebanho').wait_for();b=p.get_by_role('button',name=re.compile('Está no rebanho'));assert b.is_visible() and p.get_by_role('button',name=re.compile('Registrar assim mesmo')).is_visible();olha('dg-saiu');b.click();p.wait_for_selector('#capture')
    p.get_by_role('button',name='Descarte sem DG').click();assert p.locator('#destBox').is_hidden();olha('dg-descarte');p.click('#dgSave');p.wait_for_selector('#brGo');assert p.evaluate("alive(rows[find('3085')])&&sessions[0].records.length===1")
    encerra();t=p.locator('#app').inner_text();assert '1 para descarte (1 sem DG)' in t,t[:600];olha('resumo-descarte');inicio();p.wait_for_function('queue().length===0')
    p.get_by_role('button',name='Consultar animal').click();p.locator('summary',has_text='Filtrar rebanho').click();p.select_option('#readDestino','Descarte');assert p.evaluate("matches.map(i=>rows[i][8]).sort().join()")=='3083,3085,3093';olha('filtro-descarte');inicio()
    # Central: fazendas, partos e crias, destino e ficha com as duas crias.
    p.locator('#hmModo button').nth(1).click();p.locator('.farmCard').nth(1).wait_for();t=p.locator('.farmGrid').inner_text();assert 'FAZENDA TESTE B' in t;olha('central-fazendas')
    p.get_by_role('button',name='Visão geral').click();x=p.locator('section.panel',has=p.get_by_role('heading',name='Destino das matrizes'));x.wait_for();assert re.search(r'permanece no rebanho\s+1\b[\s\S]*monta natural\s+2\b[\s\S]*descarte\s+3\b\s*1 sem dg',x.inner_text().lower()),x.inner_text();olha('central-visao+')
    # Concepção: 8 prenhas de 14 inseminadas na ficha. Descarte e faltou ficam fora, e o lote sem DG espera.
    x=p.evaluate("(()=>{const a=rpModel(inspected).a.filter(e=>e.id.startsWith('60')),m=metrics(a);return [m.ok.length,m.done.length,a.length,groupByKey(a,e=>e.bull).length].join()})()");assert x=='8,14,22,2',x
    t=p.locator('#repro').inner_text().lower();assert 'concepção geral' in t and 'sem inseminação, fora da conta · 2' in t;assert t.index('concepção geral')<t.index('gestações em acompanhamento');olha('central-concepcao+')
    # 1.54: quem está com o touro e falta diagnosticar.
    x=p.locator('#touroDG');b=p.locator('.ind button',has_text='Com touro, sem DG');assert int(re.search(r'\n(\d+)\n',b.inner_text())[1])>=3,b.inner_text();b.click();x.locator('summary',has_text='VACAS ENTOURADAS').click();t=x.inner_text();assert '56 dias' in t and '3094' in t and '3095' in t,t;olha('central-touro+')
    # 1.54: cada fazenda tem a sua estação, de uma data até a outra, e a escolha volta da nuvem.
    a=p.evaluate("(()=>{const h=new Date(),y=h.getMonth()<5?h.getFullYear()-1:h.getFullYear();return y})()");de,ate=f'{a}-06-01',f'{a+1}-03-31'
    x=p.locator('#estacaoV');x.locator('summary').click();assert 'padrão' in x.inner_text().lower();p.fill('#estacaoDeV',ate);p.fill('#estacaoAteV',de);x.get_by_role('button',name='Salvar período').click();assert 'Confira as datas' in x.inner_text()
    p.fill('#estacaoDeV',de);p.fill('#estacaoAteV',ate);x.get_by_role('button',name='Salvar período').click();p.wait_for_function("document.querySelector('#estacaoMsgV')?.innerText.includes('Gravado')");t=x.inner_text().lower();assert f'01/06/{a} a 31/03/{a+1}' in t and '· padrão' not in t,t;olha('central-estacao+')
    n=p.evaluate("HM.ler().linhas.filter(l=>l.dados.estacao).length");assert n==1,n;p.get_by_role('button',name='Atualizar dados').click();p.wait_for_function("loadedSessions&&inspected&&estacoesDe(inspected.h.fazenda).length===1&&document.querySelector('#estacaoV')")
    p.locator('nav').get_by_role('button',name='Fazendas').click();c1=p.locator('.farmCard',has=p.get_by_role('heading',name='FAZENDA TESTE',exact=True));c1.get_by_text(f'01/06/{a} a 31/03/{a+1}').first.wait_for();c2=p.locator('.farmCard',has=p.get_by_role('heading',name='FAZENDA TESTE B',exact=True));assert 'padrão' in c2.inner_text().lower(),c2.inner_text()
    k=c2.locator('details.estacao');k.locator('summary').click();k.locator('input').nth(0).fill(f'{a}-08-01');k.locator('input').nth(1).fill(f'{a+1}-01-31');k.get_by_role('button',name='Salvar período').click();p.wait_for_function("[...document.querySelectorAll('.farmCard')].some(c=>c.innerText.includes('Gravado'))");assert f'01/08/{a} a 31/01/{a+1}' in c2.inner_text() and f'01/06/{a}' in c1.inner_text();olha('central-estacao-fazendas+');p.locator('nav').get_by_role('button',name='Visão geral').click()
    p.get_by_role('button',name='Manejos do Curral').click();p.wait_for_function("document.querySelector('#totals')?.innerText.includes('parto')");assert p.locator('#totals').inner_text().count('1 parto · 2 crias · gêmeos')>=3;olha('central-manejos')
    p.locator('nav').get_by_role('button',name='Consultar animal').click();p.fill('#animalSearch','3087');p.wait_for_timeout(300);p.locator('#herdList button').first.click();p.wait_for_function("document.querySelector('#animalFile')?.innerText.includes('Crias do último parto · 2')");t=p.locator('#animalFile').inner_text();assert '9205' in t and '28 kg' in t and '26 kg' in t;olha('central-ficha+')
    # A outra fazenda tem uma 3087 própria, sem nada disso.
    p.locator('#hmModo button').nth(0).click();p.get_by_role('button',name='Minhas fazendas').click();p.get_by_role('button',name=re.compile('FAZENDA TESTE B')).click();p.get_by_role('button',name='Consultar animal').click();p.fill('#q','3087');t=p.locator('#result').inner_text();assert 'FAZENDA TESTE B' in t and 'Crias do último parto' not in t and p.evaluate("rows.length")==4
    assert not erros,erros;assert not fora,fora;c.close();print(f'OK · {w}×{h} gêmeos sem internet, destino da vazia, DG sem trava, um descarte só, sincronização, Central e fazendas separadas')
def troca(b):
    """1.48 no ar com um manejo na fila: a versão nova entra e a fila continua."""
    base='909dae2cb65c29b0477d71a67dbd4b0540ba2b88'
    if subprocess.run(['git','cat-file','-e',base],capture_output=True).returncode:subprocess.run(['git','fetch','--depth=1','origin',base],check=True)
    with tempfile.TemporaryDirectory() as d:
        def publica(antiga):
            for f in ('index.html','central.html','nuvem.js','sw.js','config.js','manifest.webmanifest','central.webmanifest','icon192.png','icon512.png','catalogo.json','atualizar.html'):
                (Path(d)/f).write_bytes(subprocess.check_output(['git','show',base+':dist/'+f]) if antiga else Path('dist',f).read_bytes())
                # O servidor local compara a data em segundos inteiros: as duas entregas precisam de datas distantes.
                os.utime(Path(d)/f,(1700000000,)*2 if antiga else (1800000000,)*2)
        publica(True);url=servir(d);cols,_=json.loads(Path('exemplo.json').read_text(encoding='utf-8'));vaca=[None]*72;vaca[0],vaca[1],vaca[8],vaca[13],vaca[14]='FAZENDA TESTE','FÊMEA','3087','Multípara','NELORE';env='00000000-0000-4000-8000-00000000000a'
        c=b.new_context(viewport={'width':360,'height':780},has_touch=True,is_mobile=True,locale='pt-BR');nuvem={'ok':False,'posts':[]}
        def rede(r):
            u=r.request.url
            if r.request.method=='POST':
                nuvem['posts'].append(json.loads(r.request.post_data)['envio']);return r.fulfill(status=201 if nuvem['ok'] else 503,json={})
            x=[{'envio':env,'fazenda':'FAZENDA TESTE','animais':1,'criado':'2026-12-01T10:00:00Z'}] if 'fazendas' in u else [{'envio':env,'titular':'teste','dados':[cols,[vaca]]}] if 'rebanho' in u or 'titular' in u else []
            r.fulfill(json=x)
        c.route(re.compile(r'supabase\.co'),rede);p=c.new_page();p.set_default_timeout(20000);erros=[];p.on('pageerror',lambda e:erros.append(str(e)));p.on('dialog',lambda x:x.accept())
        p.add_init_script("localStorage.setItem('rp.auth.1',JSON.stringify({user:{id:'teste',email:'teste@teste'},access_token:'simulado',expires_at:9e12}))")
        p.goto(url+'index.html');p.get_by_role('button',name=re.compile('FAZENDA TESTE')).click();p.get_by_role('button',name='Iniciar manejo').wait_for();p.get_by_text(re.compile('Versão 1.48 · Atualizado')).wait_for()
        p.click('#quickOpen');p.get_by_role('button',name='Pesagem',exact=True).click();p.fill('#qeAnimal','3087');p.press('#qeAnimal','Enter');p.fill('#qeV0','430');p.click('#qeSave');p.get_by_role('button',name='Início').click();fila=p.evaluate('queue().map(s=>s.envio)');assert len(fila)==1
        publica(False);nova=versao.le()['curralVersion'];p.wait_for_function('!checking');p.evaluate('checkApp()');p.get_by_text('Atualizar agora').wait_for();p.get_by_text('Atualizar agora').click();assert 'sincronize os manejos' in p.locator('#appUpdate').inner_text(),'com envio na fila, o botão pede para sincronizar'
        # Mesmo fechando e abrindo antes de sincronizar, a versão nova abre com a fila inteira, inclusive sem internet.
        p.reload();p.get_by_text(re.compile('Versão '+re.escape(nova))).wait_for();assert p.evaluate('queue().map(s=>s.envio)')==fila;c.set_offline(True);p.reload();p.get_by_text(re.compile('Versão '+re.escape(nova))).wait_for();assert p.evaluate("[queue().length,rows[find('3087')][8],typeof twinPanel].join()")=='1,3087,function'
        assert p.evaluate("caches.keys().then(k=>k.filter(x=>x.startsWith('rp-curral-')).join())")=='rp-curral-'+versao.le()['appVersion'].replace('.','-')
        c.set_offline(False);nuvem['ok']=True;p.evaluate('sendPending()');p.wait_for_function('queue().length===0');assert nuvem['posts'][-1]==fila[0]
        p.goto(url+'central.html');p.get_by_text(re.compile('Versão '+re.escape(versao.le()['centralVersion']))).first.wait_for();assert not erros,erros;c.close()
    print('OK · atualização da 1.48 com envio na fila, uso offline, cache novo e Central')
if __name__=='__main__':
    if FOTOS:Path(FOTOS).mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory() as d,sync_playwright() as pw:
        homologacao.gerar(d);url=servir(d);b=pw.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),args=['--no-sandbox'])
        for w,h in((360,640),(360,780),(390,844),(820,1180),(1180,820)):percurso(b,url,w,h)
        troca(b);b.close()
