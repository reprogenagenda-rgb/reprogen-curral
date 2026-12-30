"""Gera a demonstração ou um arquivo privado local com o mesmo esquema."""
from pathlib import Path
import json,sys,hashlib
base=Path(__file__).resolve().parent
def read(name):
    return (base/name).read_text(encoding='utf-8')
private=len(sys.argv)>1
raw=Path(sys.argv[1]).read_text(encoding='utf-8') if private else read('exemplo.json')
cols,rows=json.loads(raw)
if not rows or cols!=json.loads(read('exemplo.json'))[0]:
    raise ValueError('Confira as 72 colunas e a ordem do modelo.')
farm=rows[0][0]
ids=set()
for row in rows:
    if len(row)!=len(cols) or not farm or row[0]!=farm or not isinstance(row[8],str) or not row[8].strip():
        raise ValueError('Confira a propriedade, as colunas e o brinco de cada animal.')
    for value in [row[8],row[4]]:
        if value is None or value=='': continue
        if not isinstance(value,str) or value.strip().upper() in ids:
            raise ValueError('Identificador repetido ou fora do formato de texto.')
        ids.add(value.strip().upper())
code=read('entrada.js').replace('IDENTIDADE',read('identidade.js')+'\n'+read('concepcao.js')+'\n'+read('importacao.js')+'\n'+read('estacao.js')+'\n'+read('parto.js')+'\n'+read('destino.js')+'\n'+read('brete.js')+'\n'+read('bastao.js')+'\n'+read('balanca.js')+'\n'+read('ficha-reprodutiva.js')+'\n'+read('consulta.js')+'\n'+read('rapidos.js')+'\n'+read('cadastro.js'),1)
if private:
    code=code.replace('rp-modelo-sessoes-1','rp-local-'+hashlib.sha256(raw.encode()).hexdigest()[:16]).replace('Dados fictícios','Base local')
dest=base/('privado/REPROGEN.html' if private else 'dist/index.html')
dest.parent.mkdir(exist_ok=True)
html=read('entrada.html').replace('ESTILOBRETE',read('brete.css'),1).replace('MARCA',read('marca.svg')).replace('LOGICA',code).replace('DADOS',json.dumps([cols,rows],ensure_ascii=False).replace('<',r'\u003c'),1)
dest.write_text(html,encoding='utf-8')
if not private:
    import subprocess
    subprocess.run([sys.executable,'web.py'],cwd=base,check=True)
