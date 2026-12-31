"""Fazenda criada do zero: navegador com a nuvem simulada e dados fictícios. Nada sai da máquina."""
import http.server,json,re,shutil,threading,time,uuid,urllib.parse
from functools import partial
from playwright.sync_api import sync_playwright
class Quieto(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),partial(Quieto,directory='dist'))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
UID='11111111-1111-4111-8111-111111111111'
pacotes,vazias,rede,gestor,criadas=[],[],[True],[True],[]
def nuvem(route):
    r=route.request;u=urllib.parse.unquote(r.url);cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'*'}
    if not rede[0]:return route.abort()
    def ok(d):route.fulfill(status=200,headers=cors,content_type='application/json',body=json.dumps(d))
    if r.method=='OPTIONS':return route.fulfill(status=204,headers=cors)
    b=r.post_data_json if r.method=='POST' and r.post_data else None
    if '/token' in u:return ok({'access_token':'t','refresh_token':'r','expires_at':int(time.time())+9999,'user':{'id':UID,'email':'teste@exemplo.com'}})
    if 'rp_inicio_listar' in u:return ok([v for v in vazias if not any(p['fazenda']==v['nome'] for p in pacotes)] if gestor[0] else None)
    if 'rp_inicio_criar' in u:
        criadas.append(b)
        if any(v['nome'].lower()==b['p_nome'].lower() for v in vazias):return ok({'erro':'Já existe uma fazenda com esse nome nesta conta.'})
        v={'id':str(uuid.uuid4()),'nome':b['p_nome'],'municipio':b['p_municipio'],'estado':b['p_estado']};vazias.append(v);return ok({'id':v['id'],'nome':v['nome']})
    if 'rp_inicio_geridas' in u:return ok([v['nome'] for v in vazias])
    if 'rp_inicio_primeiro' in u:
        n=next(v['nome'] for v in vazias if v['id']==b['p_id']);l=[None]*72;e=str(uuid.uuid4())
        # Como a 1.54 gravava: só Lote de Entrada. A tela tem de fazer valer assim mesmo.
        for k,x in {0:n,1:b['p_sexo'],4:b['p_chip'],8:b['p_brinco'],10:b['p_nascimento'],14:b['p_raca'],44:b['p_lote'],45:'NASCIMENTO ESTIMADO' if b['p_estimado'] else ''}.items():l[k]=x or None
        pacotes.append({'titular':UID,'envio':e,'tipo':'rebanho','fazenda':n,'dados':[b['p_colunas'],[l]]});return ok(e)
    if 'rp_curral_fazendas' in u:return ok([{'envio':p['envio'],'fazenda':p['fazenda'],'criado':'2026-12-31T12:00:00Z','animais':len(p['dados'][1])} for p in pacotes if p['tipo']=='rebanho'])
    if 'rp_curral_pacotes' in u:
        if b:pacotes.append({**b,'titular':UID});return route.fulfill(status=201,headers=cors,body='')
        L=list(reversed(pacotes));m=re.search(r'envio=eq\.([\w-]+)',u)
        for t in('sessao','rebanho'):
            if 'tipo=eq.'+t in u:L=[p for p in L if p['tipo']==t]
        if m:L=[p for p in L if p['envio']==m[1]]
        o=re.search(r'offset=(\d+)',u);o=int(o[1]) if o else 0
        return ok(L[o:o+100])
    return ok([])
def abre(b,w,h,pagina='index.html'):
    c=b.new_context(viewport={'width':w,'height':h},has_touch=w<1000,is_mobile=w<1000,locale='pt-BR',timezone_id='America/Belem',service_workers='block')
    c.route('**/municipios.json',lambda r:(time.sleep(.8),r.continue_()))
    c.route('**/*supabase.co/**',nuvem);p=c.new_page();p.set_default_timeout(9000);p.erros=[]
    p.on('pageerror',lambda e:p.erros.append(str(e)));p.on('dialog',lambda d:d.accept())
    p.goto(url+pagina);p.fill('#email','teste@exemplo.com');p.fill('#pass','simulado');p.locator('#access button').first.click()
    p.get_by_role('button',name='Nova fazenda',exact=True).wait_for();return c,p
largura=lambda p:p.evaluate('document.documentElement.scrollWidth<=innerWidth')
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),args=['--no-sandbox'])
    for w,h in [(360,780),(390,844),(1180,820)]:
        pacotes.clear();vazias.clear();criadas.clear();rede[0]=gestor[0]=True
        c,p=abre(b,w,h);caixa=p.locator('#inicioFazenda');nome='FAZENDA FICTÍCIA NOVA'
        # Conta comum não vê o formulário.
        gestor[0]=False;p.get_by_role('button',name='Nova fazenda',exact=True).click();caixa.get_by_text('Esta conta não cria fazendas').wait_for();gestor[0]=True
        p.get_by_role('button',name='Nova fazenda',exact=True).click();caixa.locator('[name=nome]').wait_for()
        assert caixa.locator('[name=estado]').input_value()=='PA' and largura(p)
        criar=caixa.get_by_role('button',name='Criar fazenda');criar.click();caixa.get_by_text('Informe o nome e o município').wait_for();assert not criadas
        caixa.locator('[name=nome]').fill('  Fazenda   Fictícia Nova ');caixa.locator('[name=municipio]').press_sequentially('igarape a')
        caixa.locator('#nfCidades button').first.wait_for();assert caixa.locator('#nfCidades button').all_text_contents()==['Igarapé-Açu'];assert largura(p)
        caixa.locator('#nfCidades button').click();assert caixa.locator('[name=municipio]').input_value()=='Igarapé-Açu' and caixa.locator('#nfCidades button').count()==0
        # Município que não é do estado não passa.
        caixa.locator('[name=municipio]').fill('Campinas');criar.click();caixa.get_by_text('Escolha o município na lista de PA').wait_for();assert not criadas
        caixa.locator('[name=municipio]').fill('igarape-acu')
        # Queda da rede no meio: não perde o digitado nem afirma que criou.
        rede[0]=False;criar.click();caixa.get_by_text('Criação não confirmada').wait_for();assert not criadas and caixa.locator('[name=municipio]').input_value()=='igarape-acu';rede[0]=True
        criar.click();caixa.get_by_text(nome+' foi criada').wait_for();assert criadas[0]['p_nome']==nome and criadas[0]['p_municipio']=='Igarapé-Açu' and largura(p)
        form=caixa.locator('form');assert form.count()==1 and form.locator('[name=brinco]').is_visible()
        form.locator('[name=brinco]').fill('001');form.locator('[name=sexo]').select_option('FÊMEA');form.locator('[name=lote]').fill('Matrizes')
        form.locator('#ini0Year').fill('1890');form.get_by_role('button').click();caixa.get_by_text('Confira o ano do carimbo').wait_for();assert not pacotes
        form.locator('#ini0Year').fill('2023');form.get_by_role('button').click()
        caixa.get_by_text('Primeiro animal salvo').wait_for();p.locator('#herds').get_by_text('1 animal na base').wait_for();assert pacotes[0]['dados'][1][0][10]=='01/01/2023'
        # O mesmo nome é recusado com o motivo.
        p.get_by_role('button',name='Nova fazenda',exact=True).click();caixa.locator('[name=nome]').fill(nome);caixa.locator('[name=municipio]').fill('Castanhal');caixa.get_by_role('button',name='Criar fazenda').click();caixa.get_by_text('Já existe uma fazenda').wait_for()
        p.locator('#herds').get_by_text(nome).click();p.get_by_role('button',name='Iniciar manejo').wait_for()
        # Sem sinal: cadastra, reabre a lista e encontra o total certo.
        rede[0]=False;c.set_offline(True);p.get_by_role('button',name='Iniciar manejo').click();p.get_by_role('button',name='Cadastro de animais',exact=True).click()
        for tag,sexo in [('002','FÊMEA'),('003','MACHO')]:
            p.fill('#caTag',tag);p.select_option('#caSex',sexo);p.fill('#caLot','matrizes' if sexo=='FÊMEA' else 'Recria');p.fill('#caYear','2024' if sexo=='FÊMEA' else '');p.click('#caSave');p.get_by_role('button',name='Cadastrar próximo').click()
        assert p.evaluate("rows.length===3&&queue().length===2")
        assert p.evaluate("rows.map(r=>r[10]).join()")=='01/01/2023,01/01/2024,'
        assert p.evaluate("rows.map(reproductiveLot).join()")=='MATRIZES,MATRIZES,RECRIA'
        p.evaluate('dirty=false;setup()');assert p.get_by_text('Sem lote reprodutivo').count()==0
        p.evaluate('chooseFarm()');p.locator('#herds').get_by_text('3 animais · No aparelho').wait_for()
        p.get_by_role('button',name='Nova fazenda',exact=True).click();caixa.get_by_text('Conecte-se para criar uma fazenda').wait_for()
        # Um registro de morte sai da conta.
        p.evaluate("put([{envio:crypto.randomUUID(),base:activeBase,farm:rows[0][0],date:localDay(),ops:['Morte'],start:'a',end:new Date().toISOString(),filters:{},expected:1,records:[{id:'003',rfid:null,values:{},issues:[],time:new Date().toISOString()}]},...sessions]);rebuild();chooseFarm()")
        p.locator('#herds').get_by_text('2 animais · No aparelho').wait_for()
        rede[0]=True;c.set_offline(False);p.evaluate('sendPending()')
        for _ in range(60):
            if p.evaluate('queue().length')==0:break
            p.wait_for_timeout(100)
        assert len(pacotes)==4,len(pacotes)
        # Outro aparelho: antes de abrir diz que é a base, depois mostra o total.
        c2,q=abre(b,w,h);q.locator('#herds').get_by_text('1 animal na base').wait_for();q.locator('#herds').get_by_text(nome).click();q.get_by_role('button',name='Iniciar manejo').wait_for()
        assert q.evaluate("rows.length===3&&rows.map(reproductiveLot).join()==='MATRIZES,MATRIZES,RECRIA'")
        q.evaluate('chooseFarm()');q.locator('#herds').get_by_text('2 animais · No aparelho').wait_for()
        c3,k=abre(b,1180,820,'central.html');k.locator('#herds').get_by_text('2 animais · Disponível offline').wait_for();assert largura(k)
        for x in(p,q,k):assert not x.erros,x.erros
        for x in(c,c2,c3):x.close()
        print(f'OK · {w}×{h} fazenda criada, primeiro animal, cadastro sem sinal, lote no manejo, contagem, outro aparelho e Central')
    b.close()
server.shutdown()
