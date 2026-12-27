# REPROGEN • Prévia integrada de 27/12/2026

Pacote completo do desenho interativo para avaliação privada. Referência de produto em 26/12, main 1ff4465, Curral 1.32, Central Web 1.31 e Windows 1.31.0. Não há nova versão de produção. Esta pasta não contém código do servidor, dados de clientes nem o Piloto 07.

## Uso

Abra index.html em navegador com JavaScript. O arquivo funciona sozinho. O visualizador de código do GitHub pode exibir apenas o texto. Use o link privado recebido no chat para testar no celular.

1. Entre em Lançamentos rápidos e Nascimento. Teste a matriz 0182 sem IA e a 2451 com IA. Selecione o sexo, preencha o brinco 2451A e salve sem informar peso.
2. Na fila, selecione Somente consulta e toque em Offline. O envio continua bloqueado com uma pendência.
3. Escolha Consulta e lançamentos. Toque em Sincronizar. Abra Central e alterne para Windows x64. Ambos devem mostrar o mesmo registro SIM-001.
4. Recarregue para reiniciar. Não use dados reais. Só o percurso de nascimento simula o envio. Outros procedimentos servem para avaliar o desenho.

## Preparação do GitHub

Extraia a pasta design/previa-integrada na raiz de uma cópia de revisão autorizada e confira se esse caminho está livre. Se já existir, compare sem sobrescrever. Não envie o ZIP como aplicativo. Não substitua dist, previa, main ou gh-pages. Nenhum arquivo anterior deve ser excluído. Para desfazer, remova apenas a pasta acrescentada nessa cópia ou reverta seu commit de teste.

Na pasta desta prévia execute sha256sum -c SHA256SUMS e node conferir.cjs. O segundo comando confere estados em memória com uma interface simulada. Antes de qualquer envio, siga PADRAO.md, confira a base e a revisão inteira, o destino e a autorização. Este pacote não autoriza envio público. A simulação não comprova permissões reais, sincronização de servidor nem funcionamento de um instalador Windows.
