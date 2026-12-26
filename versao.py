"""Versões separadas. A entrega offline é comum às duas páginas."""
import re,sys,json
from pathlib import Path
base=Path(__file__).resolve().parent
def ler(f):return (base/f).read_text(encoding='utf-8')
def valor(f,p):
 v=re.findall(p,ler(f),re.M)
 if len(v)!=1:raise ValueError(f'{f}: esperado um valor de versão')
 return v[0]
def le():
 js='dist/nuvem.js'
 return {k:valor(js,k+r"='(\d+\.\d+)'") for k in ('appVersion','curralVersion','centralVersion','windowsVersion')}
def erros():
 v=le();e=[]
 if valor('dist/sw.js',r"version=prefix\+'([\d-]+)'").replace('-','.')!=v['appVersion']:e.append('cache diferente da entrega')
 if valor('teste-curral.py',r'CURRAL · TESTE ([\d.]+)')!=v['curralVersion']:e.append('prévia diferente do Curral')
 win=v['windowsVersion']+'.0'
 if json.loads(ler('src-tauri/tauri.conf.json'))['version']!=win or valor('src-tauri/Cargo.toml',r'^version = "([\d.]+)"')!=win:e.append('versão Windows divergente')
 for n in {v[k] for k in ('curralVersion','centralVersion','windowsVersion')}:
  if f'## Versão {n} ' not in ler('README.md'):e.append('README sem a versão '+n)
 return e
def troca(alvo,n):
 if alvo not in ('curral','central','ambos') or not re.fullmatch(r'\d+\.\d+',n):raise ValueError('Use curral, central ou ambos e um número como 1.32')
 v=le()
 par=lambda x:tuple(map(int,x.split('.')))
 nomes=[k+'Version' for k in ('curral','central') if alvo in (k,'ambos')]
 if any(par(n)<=par(v[k]) for k in nomes):raise ValueError('A versão deve avançar')
 a,b=par(v['appVersion']);cache=n if par(n)>(a,b) else f'{a}.{b+1}'
 js=ler('dist/nuvem.js')
 for k in nomes+['appVersion']:
  nova=cache if k=='appVersion' else n
  js=js.replace(f"{k}='{v[k]}'",f"{k}='{nova}'",1)
 (base/'dist/nuvem.js').write_text(js,encoding='utf-8')
 sw=ler('dist/sw.js').replace("version=prefix+'"+v['appVersion'].replace('.','-')+"'","version=prefix+'"+cache.replace('.','-')+"'",1)
 (base/'dist/sw.js').write_text(sw,encoding='utf-8')
 if 'curralVersion' in nomes:
  (base/'teste-curral.py').write_text(ler('teste-curral.py').replace('CURRAL · TESTE '+v['curralVersion'],'CURRAL · TESTE '+n),encoding='utf-8')
if __name__=='__main__':
 if len(sys.argv)==2:troca('curral',sys.argv[1])
 elif len(sys.argv)>2:troca(*sys.argv[1:])
 print(le())
 for msg in erros():print(msg)
 sys.exit(bool(erros()))
