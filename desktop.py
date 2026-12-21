"""Empacota somente arquivos estáticos públicos."""
import shutil,struct,os
from pathlib import Path
root=Path(__file__).resolve().parent
out=root/'desktop-dist'
out.mkdir(exist_ok=True)
src=root/'dist'
files=['touros.js','config.js','nuvem.js','icon192.png','icon512.png','central.webmanifest']
for name in files: shutil.copyfile(src/name,out/name)
js=out/'nuvem.js'
build=int(os.environ.get('GITHUB_RUN_NUMBER','0'))
js.write_text(js.read_text(encoding='utf-8').replace('windowsBuild=0',f'windowsBuild={build}',1),encoding='utf-8')
shutil.copyfile(src/'central.html' ,out/'index.html')
if set(p.name for p in out.iterdir())!=set(files+['index.html']):raise ValueError("Arquivo extra em desktop-dist")
from PIL import Image
icon=root/'src-tauri/icons/icon.ico'
icon.parent.mkdir(exist_ok=True)
Image.open(src/'icon512.png').convert('RGBA').save(icon,format='ICO',sizes=[(32,32),(64,64),(128,128),(256,256)])
