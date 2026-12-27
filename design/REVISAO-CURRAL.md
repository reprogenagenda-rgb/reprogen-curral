# Curral • Revisão de interface de 26/12/2026

**Escopo** — Avaliação de telas no celular e no tablet. Abrir `design/curral-telas.html` em um navegador, inclusive sem rede, depois de baixar. O arquivo é independente. Não substituir o index.html do aplicativo.

## Origem e parecer prévio

Base do repositório em 1ff4465ac0cc297b404de82e6951273cdc749e56, ramo de publicação em 901b6f19c80c52ada104f555bac39461a2435031. Curral 1.32 e Central Web 1.31. A prévia original marcava Fêmea antes de uma escolha, perdia o peso ao voltar e não cobria a matriz sem IA vinculada. A evolução foi isolada para preservar integralmente o aplicativo, o cache e as sessões.

## Como conferir

1. Confira os quatro atalhos do início. Em Lançamentos rápidos, pesquise por parto e toque em Nascimento.
2. A matriz fictícia 2451 tem IA vinculada. Confira o touro e o grupo da cria. Preencha o brinco 001A, o sexo e o peso e gire a tela.
3. Selecione a matriz 0182. Confira se o touro anterior desapareceu e se os campos individuais estão vazios. Informe o grupo racial apenas se conhecido. Retorne à 2451 e confira os valores.
4. Deixe o peso vazio. Nenhuma média deverá ser apresentada enquanto as referências estiverem pendentes.
5. Toque em salvar. A mensagem informa que a prévia não enviou nada. Recarregar ou fechar a página apaga os rascunhos transitórios.

## Verificação técnica

- No diretório do projeto, executar `python3 design/teste-telas.py` com Playwright e Chromium. O teste usa páginas descartáveis e uma chave fictícia de controle. Confere os atalhos, a busca, a rotação, o isolamento das matrizes, a ausência de pedidos externos e a preservação do armazenamento em 360, 390, 800 e 1280 px.
- A base passou em `python3 conferir.py`. Na candidata, repetir a parte de regras com `python3 conferir.py --rapido` e os testes de navegador teste-curral.py, teste-previa.py, teste-bastao.py, teste-balanca.py e teste-mobile.py. O primeiro gera a página usada pelos testes seguintes.
- A página não lê dados do rebanho. Todos os exemplos são fictícios. Voz, salvamento, consulta aos registros reais e estimativas científicas continuam fora da prévia. Os testes de periféricos usam simulação.
- O arquivo HTML possui SHA-256 `2af803847c05abe0c94b1193c1f39ed91c2b91f80c6aac7e1c854b8fd195c65a`.

Na revisão, a bateria de regras e os cinco testes de navegador terminaram sem falhas. As quatro larguras do teste da prévia passaram. Os arquivos de distribuição permaneceram idênticos.

## Decisão

Manter em revisão. Não publicar no aplicativo nem no GitHub Pages. Exigir antes de uma versão operacional a homologação científica das referências de peso, testes nos aparelhos físicos, nova regressão e autorização expressa. Para descartar esta proposta basta fechar a revisão sem integrar o ramo. Nenhum dado de fazenda precisa ser revertido.
