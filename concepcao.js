// Concepção · uma leitura só do DG e da inseminação, para o Curral e a Central.
// Concepção = prenhas ÷ inseminadas, nas IATFs que já têm DG. Sem DG não vira vazia, e quem não foi inseminada não entra.
function semAcento(v){return key(String(v??'')).normalize('NFD').replace(/[\u0300-\u036f]/g,'')}
// prenhe · vazia · descarte (0D, vazia para descarte) · pendente (SDG, reavaliar, faltou no DG) · '' (nada lançado).
// 0B é vazia que foi para o touro. Traço e "SEM DG" são campo vazio.
function dgLeitura(v){
 const s=semAcento(v)
 if(!s||/^-+$|^SEM DG$/.test(s))return ''
 if(/^0\s*D\b|DESCART/.test(s))return 'descarte'
 if(/^0\s*B?\b|^(DG )?(VAZI|NEGATIV)|^(NAO|N) (ESTA )?PRENH/.test(s))return 'vazia'
 if(/^1\b|^(DG |PERMANECE )?(PRENH|POSITIV|GESTA)/.test(s))return 'prenhe'
 return 'pendente'
}
// Situação para a ficha do animal. Descarte sem código de DG não dá diagnóstico, e SDG é sem diagnóstico.
function dgSituacao(v){const s=semAcento(v);return /^DESCART/.test(s)?'A conferir':s==='SDG'?'Sem DG':{prenhe:'Prenha',vazia:'Vazia',descarte:'Vazia',pendente:'A conferir'}[dgLeitura(v)]||'Sem DG'}
// Na ficha, fêmea sem touro não foi inseminada. A coluna do touro também recebe recado: faltou, pariu, não passou, prenha.
const touroVazio=/^(0+|NI|ND|NA|SNT|SEMTOURO)?$/
// Aqui houve inseminação e falta só o nome do touro: conta, como touro não informado.
const touroSemNome=/^(NAOINFORMADO|TOURONAOINFORMADO|AIDENTIFICAR|PENDENTE|DESCONHECIDO|INDEFINIDO|SEMINFORMACAO)$/
const touroRecado=/\b(FALTOU|FALTA|PARIU|PARIDA|PASSOU|VEIO|INSEMINOU|INSEMINADA|DESCART\w*|PRENH\w*|VAZIA|REAVALIAR|POSSIVEL|ABORT\w*|MORREU|MORTA|VENDIDA|APTA|SDG)\b/
function foiInseminada(touro){const s=semAcento(touro);return /\?/.test(s)||!touroVazio.test(s.replace(/[^A-Z0-9]/g,''))&&!touroRecado.test(s)}
function semNomeTouro(touro){const c=semAcento(touro).replace(/[^A-Z0-9]/g,'');return !c||touroSemNome.test(c)||!foiInseminada(touro)}
// Linha da ficha com o touro ainda em revisão: vale o que estava escrito.
function inseminadaNaFicha(row){return foiInseminada(row.bull||(row.bullReview==='pending'?row.originalBull:''))}
// Uma leva é o lote inseminado no dia. O DG dela vale quando ao menos metade já tem resultado anotado:
// um DG avulso não transforma o resto do lote em vazia.
function fechaLevas(events){
 const levas=new Map()
 for(const e of events){const k=e.d+'|'+(e.leva??'');if(!levas.has(k))levas.set(k,[]);levas.get(k).push(e)}
 for(const a of levas.values()){
  const com=a.filter(e=>e.result).length,feita=com>0&&com*2>=a.length
  for(const e of a){
   e.feita=feita;e.done=['prenhe','vazia','descarte'].includes(e.result)
   e.status=e.done?e.result:feita||e.result==='pendente'?'pendente':'aguarda'
  }
 }
 return events
}
// O mesmo touro escrito com ponto, espaço ou sem eles é um touro só. Fica a grafia mais usada.
function juntaTouros(events){
 const nomes=new Map(),code=v=>semAcento(v).replace(/[^A-Z0-9]/g,'')
 for(const e of events){const k=code(e.bull);if(!nomes.has(k))nomes.set(k,new Map());const n=nomes.get(k);n.set(e.bull,(n.get(e.bull)||0)+1)}
 for(const e of events)e.bull=[...nomes.get(code(e.bull))].sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1))[0][0]
 return events
}
