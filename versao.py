"""Versão do sistema em um comando só. Sem número, confere se os cinco lugares estão iguais.

python3 versao.py        mostra e confere
python3 versao.py 1.32   troca em todos
"""
from pathlib import Path
import re,sys
base=Path(__file__).resolve().parent
# arquivo, padrão com um grupo só, como a versão aparece ali
LUGARES=[
 ('dist/nuvem.js',r"const appVersion='([\d.]+)'",'{v}'),
 ('dist/sw.js',r"version=prefix\+'([\d-]+)'",'{t}'),
 ('src-tauri/Cargo.toml',r'(?m)^version = "([\d.]+)"','{v}.0'),
 ('src-tauri/tauri.conf.json',r'"version": ?"([\d.]+)"','{v}.0'),
 ('teste-curral.py',r'CURRAL · TESTE ([\d.]+)','{v}'),
]
def le():
 r={}
 for f,p,_ in LUGARES:
  achou=re.findall(p,(base/f).read_text(encoding='utf-8'))
  if len(achou)!=1:raise ValueError(f'{f}: esperava a versão uma vez, achei {len(achou)}')
  r[f]=re.sub(r'^(\d+\.\d+)\.0$',r'\1',achou[0].replace('-','.'))
 return r
def troca(v):
 if not re.fullmatch(r'\d+\.\d+',v):raise ValueError('Use só dois números, como 1.32')
 for f,p,forma in LUGARES:
  t=(base/f).read_text(encoding='utf-8');m=re.search(p,t);novo=forma.format(v=v,t=v.replace('.','-'))
  (base/f).write_text(t[:m.start(1)]+novo+t[m.end(1):],encoding='utf-8')
def erros():
 r=le();v=set(r.values());e=[]
 if len(v)>1:e.append('versões diferentes: '+', '.join(f'{f} {x}' for f,x in r.items()))
 elif f'## Versão {next(iter(v))} ' not in (base/'README.md').read_text(encoding='utf-8'):e.append(f'README sem a seção da versão {next(iter(v))}')
 return e
if __name__=='__main__':
 if len(sys.argv)>1:troca(sys.argv[1])
 for f,v in le().items():print(f'{v:8}{f}')
 e=erros()
 for x in e:print('FALTA ·',x)
 sys.exit(bool(e))
