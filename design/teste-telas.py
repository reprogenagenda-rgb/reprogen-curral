"""Teste isolado da prévia. Executar com Python, Playwright e Chromium."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

pagina = Path(__file__).with_name("curral-telas.html").resolve().as_uri()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which("google-chrome") or which("chromium"))
    for w,h in [(360,800),(390,844),(800,1280),(1280,800)]:
        p=browser.new_page(is_mobile=True,has_touch=True,viewport=dict(width=w,height=h),locale='pt-BR')
        p.set_default_timeout(4000)
        erros=[]
        p.on("pageerror",lambda e:erros.append(str(e)))
        p.on("request",lambda r:erros.append(r.url) if not r.url.startswith("file:") else None)
        p.goto(pagina)
        p.evaluate("localStorage.setItem('rp.curral.teste','pendente')")
        p.context.set_offline(True)
        def abre(k):
            p.locator('[data-page="'+k+'"]').tap()
            p.wait_for_function("k=>location.hash==='#'+k",arg=k)
            p.wait_for_selector('#busca' if k=='rapidos' else '.form')
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        for k in ['manejo','consulta','sessoes']:
            p.locator('[data-page="'+k+'"]').tap()
            p.locator('dialog button').tap()
        abre('rapidos')
        p.fill('#busca','parto')
        assert p.locator('.choice:visible').count()==1
        abre('nascimento')
        assert not p.locator('[aria-pressed=true]').count()
        assert p.locator('#peso').input_value()=='' and 'Atlas' in p.inner_text('#touro')
        p.fill('#cria','001A')
        p.fill('#peso','32,5')
        p.get_by_text('Macho',exact=True).tap()
        p.set_viewport_size(dict(width=h,height=w))
        assert p.input_value('#peso')=='32,5'
        p.select_option('#matriz','1')
        assert p.is_visible('#raca') and p.input_value('#peso')==''
        assert 'Atlas' not in p.inner_text('#touro')
        p.fill('#raca','Nelore')
        assert p.inner_text('#grupo')=='Nelore'
        p.select_option('#matriz','0')
        assert p.input_value('#cria')=='001A' and not p.is_visible('#raca')
        assert p.inner_text('[aria-pressed=true]')=='Macho'
        abre('rapidos')
        abre('nascimento')
        assert p.input_value('#peso')=='32,5'
        p.click('[data-notice=salvar]')
        assert 'Nada foi gravado' in p.inner_text('dialog')
        p.locator('dialog button').tap()
        abre('rapidos')
        for k in ['nutricao','pesagem','lote','sanidade','aborto','desmama','venda','morte']:
            abre(k)
            abre('rapidos')
        assert p.evaluate("localStorage.getItem('rp.curral.teste')==='pendente' && localStorage.length===1")
        assert not erros,erros
        print('OK',w,h,'e rotação • navegação offline, rascunhos separados, IA, peso, armazenamento')
        p.close()
    browser.close()
