"""Porteira do sistema: uma conferência só, antes de guardar, de testar e de publicar.

python3 conferir.py            tudo: versão, montagem, nomes, dados privados e todos os testes
python3 conferir.py --rapido   sem os testes de navegador
python3 conferir.py --no-ar    compara o que está publicado com o que está aqui e abre as duas páginas
"""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import datetime,hashlib,os,re,shutil,subprocess,sys,tempfile,time
import versao
base=Path(__file__).resolve().parent
SITE='https://reprogenagenda-rgb.github.io/reprogen-curral/'
MONTADOS=['dist/index.html','dist/central.html']
PAGINAS=MONTADOS+['previa/index.html']
NAVEGADOR=['teste-curral.py','teste-previa.py','teste-bastao.py','teste-balanca.py','teste-mobile.py','teste-rapidos-ui.py','teste-cadastro-ui.py','teste-repro-ui.py','teste-alertas-ui.py','teste-identificacao-ui.py','teste-consolidacao-ui.py','teste-nova-fazenda-ui.py']
BASE114='98791540f0b747f612a986e9121247b0d0e1770b'
falhas=[]
def diz(ok,nome,detalhe=''):
 print(('✓ ' if ok else '✗ ')+nome+(' · '+detalhe if detalhe else ''),flush=True)
 if not ok:falhas.append(nome)
def roda(args,**env):
 r=subprocess.run(args,cwd=base,env={**os.environ,'PYTHONDONTWRITEBYTECODE':'1',**env},capture_output=True,text=True,encoding='utf-8',errors='replace')
 return r.returncode,(r.stdout+r.stderr).strip()
def fim(t,n=6):return '\n    '.join([l for l in t.split('\n') if l.strip() and not l.startswith('    at ')][-n:])[:1200]
def soma(f):p=base/f;return hashlib.sha256(p.read_bytes().replace(b'\r\n',b'\n')).hexdigest() if p.exists() else ''
def git(*a):return subprocess.run(['git',*a],cwd=base,capture_output=True,text=True,encoding='utf-8').stdout

def confere_versao():
 e=versao.erros();diz(not e,'Versão','; '.join(e) or str(versao.le()))
def confere_montagem():
 antes={f:soma(f) for f in MONTADOS};c,t=roda([sys.executable,'build.py'])
 if c:return diz(False,'Montagem',fim(t))
 velhos=[f for f in MONTADOS if soma(f)!=antes[f]]
 diz(not velhos,'Montagem',('estava velha e foi refeita: '+', '.join(velhos)+'. Rode de novo.') if velhos else 'a página é a mesma que as partes geram')
def ferramentas():
 pasta=Path(os.environ.get('REPROGEN_FERRAMENTAS') or Path.home()/'.cache'/'reprogen-ferramentas')
 if not (pasta/'node_modules'/'eslint').exists():
  pasta.mkdir(parents=True,exist_ok=True)
  r=subprocess.run([shutil.which('npm') or 'npm','install','--no-save','--no-audit','--no-fund','--prefix',str(pasta),'eslint@10.17.0','globals@17.15.1'],capture_output=True,text=True)
  if r.returncode:raise RuntimeError('não consegui instalar o conferidor de nomes: '+r.stderr[-300:])
 return str(pasta/'node_modules')
def confere_nomes():
 try:c,t=roda(['node','nomes.cjs',*PAGINAS],NODE_PATH=ferramentas())
 except RuntimeError as e:return diz(False,'Nomes',str(e))
 diz(not c,'Nomes',fim('\n'.join(l for l in t.split('\n') if 'nomes criados' not in l),12) if c else 'nenhuma função ou botão chama algo que não existe')
# O repositório é público. Nomes de cliente ficam fora dele: em privado/nomes.txt, um por linha, ou no segredo REPROGEN_PRIVADO.
SUSPEITOS=[('telefone',r'(?<!\d)(?:55)?\s?\(?9[1-9]\)?\s?9\d{4}-?\d{4}(?!\d)'),('chave da Meta',r'\bEAA[A-Za-z0-9]{30,}'),('chave da voz',r'\bgsk_[A-Za-z0-9]{20,}'),('senha do Supabase',r'\bsb_secret_[A-Za-z0-9_-]{10,}|\bsbp_[a-f0-9]{20,}'),('chave de acesso',r'\beyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}'),('chave do GitHub',r'\bgh[pousr]_[A-Za-z0-9]{30,}'),('chave privada','-----BEGIN [A-Z ]*PRIVATE KEY')]
INVENTADOS=re.compile(r'98888|97777|96666|90000|91111|12345')
def confere_privado():
 lista=base/'privado'/'nomes.txt';nomes=[n.strip() for n in ((lista.read_text(encoding='utf-8') if lista.exists() else '')+'\n'+os.environ.get('REPROGEN_PRIVADO','')).split('\n') if n.strip()]
 achados,antigos=[],[]
 for f in git('ls-files','-co','--exclude-standard').split('\n'):
  p=base/f
  if not f or not p.is_file() or p.suffix in('.png','.ico','.woff2') or f in('conferir.py','dist/catalogo.json','previa/catalogo.json','dist/municipios.json','dist/touros.js'):continue
  texto=p.read_text(encoding='utf-8',errors='ignore');publicado=None
  for n,l in enumerate(texto.split('\n'),1):
   for nome,rx in SUSPEITOS:
    for m in re.finditer(rx,l):
     if nome!='telefone' or not INVENTADOS.search(re.sub(r'\D','',m[0])):achados.append(f'{f}:{n} parece {nome}')
   for x in nomes:
    if x.lower() not in l.lower():continue
    # O que já estava público não barra a versão, mas continua aparecendo até sair.
    if publicado is None:publicado=set(git('show','origin/main:'+f).split('\n'))
    (antigos if l in publicado else achados).append(f'{f}:{n} tem nome da lista privada')
 achados=list(dict.fromkeys(achados));antigos=list(dict.fromkeys(antigos))
 diz(not achados,'Dados privados','\n    '.join(achados[:12]) if achados else 'sem telefone nem chave'+(f', e nenhum nome novo dos {len(nomes)} da lista' if nomes else '. Lista de nomes de cliente não informada'))
 if antigos:print('! Nome de cliente que já estava público · '+', '.join(x.split(' tem ')[0] for x in antigos))
# Adianta o relógio também dentro das páginas simuladas dos testes, que têm um relógio próprio.
RELOGIO='''const vm=require('vm'),codigo='{const D=Date,mais='+Number(process.env.DIAS)*864e5+';globalThis.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()+mais)}static now(){return D.now()+mais}}}',cria=vm.createContext
vm.runInThisContext(codigo)
vm.createContext=(o={},...a)=>{const tinha=Object.hasOwn(o,'Date'),c=cria(o,...a);if(!tinha)vm.runInContext(codigo,c);return c}
const novo=vm.runInNewContext;vm.runInNewContext=(s,o={},...a)=>novo(codigo+';'+s,o,...a)'''
def confere_testes():
 testes=sorted(p.name for p in base.glob('teste*.cjs'));ruins=[]
 with tempfile.TemporaryDirectory() as d:
  rel=Path(d)/'relogio.cjs';rel.write_text(RELOGIO)
  casos=[(t,{'TZ':z}) for t in testes for z in ('UTC','America/Belem')]+[(t,{'TZ':'America/Belem','DIAS':'200','NODE_OPTIONS':f'--require "{rel.as_posix()}"'}) for t in testes]
  with ThreadPoolExecutor(4) as ex:res=list(ex.map(lambda c:roda(['node',c[0]],**c[1]),casos))
 for (t,e),(c,s) in zip(casos,res):
  if c:ruins.append(f"{t} ({'daqui a 200 dias' if 'DIAS' in e else e['TZ']})\n    {fim(s)}")
 diz(not ruins,'Testes de regra','\n    '.join(ruins) if ruins else f'{len(testes)} grupos, em dois fusos e com a data 200 dias à frente')
 # A regra do parto é conferida também no servidor do WhatsApp, onde a pasta dele existir (privado/servidor.txt).
 parto=next((s for (t,e),(c,s) in zip(casos,res) if t=='teste-parto.cjs' and not c),'')
 if parto:print('\n'.join(('✓ Regra do parto · '+l[5:]) if l.startswith('OK · ') else l for l in parto.strip().split('\n')),flush=True)
def confere_navegador():
 antes=soma('previa/index.html');velho=base/'old114';criou=not velho.exists()
 if criou:
  velho.mkdir()
  if not git('cat-file','-t',BASE114).strip():git('fetch','--depth=1','origin',BASE114)
  for f in('nuvem.js','sw.js'):(velho/f).write_text(git('show',f'{BASE114}:dist/{f}'),encoding='utf-8')
 try:
  for t in NAVEGADOR:
   ini=time.time();c,s=roda([sys.executable,t]);diz(not c,t,fim(s) if c else f'{time.time()-ini:.0f} s')
   if t=='teste-curral.py' and not c:diz(soma('previa/index.html')==antes,'Página de teste','a mesma que as partes geram' if soma('previa/index.html')==antes else 'estava velha e foi refeita. Rode de novo.')
 finally:
  if criou:shutil.rmtree(velho,ignore_errors=True)
def no_ar(espera=0):
 import urllib.request
 arquivos=['index.html','central.html','nuvem.js','sw.js','config.js','catalogo.json','municipios.json','manifest.webmanifest','central.webmanifest','atualizar.html'];limite=time.time()+espera
 while True:
  ruins=[]
  for f in arquivos:
   try:t=urllib.request.urlopen(urllib.request.Request(SITE+f+'?c='+str(time.time()),headers={'Cache-Control':'no-cache'}),timeout=30).read()
   except Exception as e:ruins.append(f'{f}: {e}');continue
   if hashlib.sha256(t).hexdigest()!=soma('dist/'+f):ruins.append(f+' diferente')
  if not ruins or time.time()>limite:break
  time.sleep(15)
 diz(not ruins,'No ar',', '.join(ruins) if ruins else f'{len(arquivos)} arquivos iguais aos daqui, versão '+next(iter(versao.le().values())))
 if ruins:return
 from playwright.sync_api import sync_playwright
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),args=['--no-sandbox'])
  for f in('index.html','central.html'):
   c=b.new_context(viewport={'width':390,'height':844},ignore_https_errors=False);p=c.new_page();e=[];p.on('pageerror',lambda x:e.append(str(x)))
   try:p.goto(SITE+f,timeout=60000);p.locator('#app').wait_for(timeout=20000);p.wait_for_timeout(1500);ok=bool(p.locator('#app').inner_text().strip()) and not e
   except Exception as x:ok=False;e.append(str(x).split('\n')[0])
   diz(ok,'Abrir '+f,'; '.join(e[:3]) or 'sem erro');c.close()
if __name__=='__main__':
 op=set(sys.argv[1:]);ini=time.time()
 if '--no-ar' in op:no_ar(600 if '--esperar' in op else 0)
 else:
  for f in(confere_versao,confere_montagem,confere_nomes,confere_privado,confere_testes):f()
  if '--rapido' not in op:confere_navegador()
 print(f"\n{'TUDO CERTO' if not falhas else 'NÃO PASSOU: '+', '.join(falhas)} · {time.time()-ini:.0f} s")
 sys.exit(bool(falhas))
