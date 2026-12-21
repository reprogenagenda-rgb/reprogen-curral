from pathlib import Path
p=Path('dist')
html=p.joinpath('index.html').read_text()
html=html.replace('<style>', '<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon192.png"><style>'+Path('web.css').read_text()).replace('REPROGEN Campo · Demonstração','REPROGEN Curral')
html=html.split("if(typeof location!=='undefined'&&location.hash")[0]+"""</script><script src="config.js"></script><script src="touros.js"></script><script src="nuvem.js"></script></html>"""
html=html.replace("var s={date:", "var s={envio:crypto.randomUUID(),base:activeBase,date:").replace("if(put(next))summary(0)","if(put(next)){summary(0);sendPending()}")
html=html.replace("Dados fictícios</div>","'+(activeBase?'Base da conta':'Dados fictícios')+'</div>").replace("num(x[1])","num(x[1]||0)").replace("'<span class=\"pill\">Simulação</span>'","btn('Conta','account()')").replace("var s=sessions[0],ongoing", "var s=sessions[0],ongoing")
html=html.replace("(locationIsLocal()?", "(true?").replace("Os lançamentos ficam neste aparelho.<br>A base do MultBovinos permanece intacta.","A sessão vai à Central após o encerramento e a sincronização.").replace("Somente neste aparelho · ","Neste aparelho · ")
html=html.replace("show('home','<div", "show('home',toolsBar()+'<div")
assert "envio:crypto" in html and "sendPending()" in html
p.joinpath('index.html').write_text(html)
p.joinpath('central.html').write_text(html.replace('<small>CURRAL</small>','<small>CENTRAL</small>').replace('<title>REPROGEN Curral</title>','<title>REPROGEN Central</title>').replace('href="manifest.webmanifest"','href="central.webmanifest"'))
f=p/'central.html'
f.write_text(f.read_text().replace('</style>',Path('central112.css').read_text()+'</style>',1))
