# REPROGEN Curral e Central

[Abrir Curral](https://reprogen-curral.sinpri-irituia.chatgpt.site/) · [Abrir Central](https://reprogen-curral.sinpri-irituia.chatgpt.site/#central)

Central no GitHub Pages (atualiza sozinha a cada envio para main): [Abrir Central](https://reprogenagenda-rgb.github.io/reprogen-curral/central.html). O workflow central-pages.yml roda os testes e copia os arquivos de dist para o ramo gh-pages.

Versão piloto. O exemplo contém oito animais fictícios. Use a mesma conta nos dois ambientes, em dispositivos de confiança. A primeira entrada exige internet. Se o cadastro solicitar confirmação, confira o e-mail e retorne à tela de entrada.

1. No Android, abra o Curral no Chrome e selecione Instalar Curral ou use o menu do navegador.
2. Teste Só consultar com o brinco A001. Para lançar, escolha Iniciar manejo e selecione as atividades.
3. Encerre a sessão e confira o contador de envios. Se faltar rede, abra o Curral ao reconectar e use Sincronizar.
4. Na Central, atualize a lista. Filtre por fazenda, brinco ou lote e abra uma sessão para ver detalhes e baixar JSON. Os indicadores contam lançamentos, inclusive simulações. O percentual considera somente DG com resultado conclusivo.
5. Para carregar outra base, use Importar rebanho na Central. No Curral, abra Minhas fazendas, selecione a propriedade e baixe sua versão mais recente. Cada rebanho tem uma cópia local e um histórico próprio. Use nomes diferentes por propriedade. Encerre o manejo antes da troca.

O histórico local e o último rebanho baixado permanecem no aparelho ao sair. Evite abas simultâneas durante a coleta. A Central recebe pacotes fechados por conta. O histórico de lançamentos ainda não altera o cadastro de origem. A demonstração separada dist/demo.html de cadastro de lotes e animais é local e não sincroniza.

## Desenvolvimento

Use Node 20+ e Python 3. Execute na raiz do repositório.

```sh
python3 build.py
node teste-entrada.cjs
node teste-nuvem.cjs
node teste.cjs
python3 -m http.server 8000 --directory dist
```

Abra http://localhost:8000/ para o teste. O teste de nuvem simula o transporte. Para uma instância própria, aplique a migração em supabase/migrations e publique a função curral-api com verificação de JWT no destino via Auth e PostgREST. Use a opção --no-verify-jwt no gateway para permitir o login. Configure dist/config.js com a URL da função, configure o redirecionamento de e-mail no Supabase e incremente a versão do cache em dist/sw.js após mudanças. A publicação web inclui index.html, central.html, config.js, nuvem.js, manifest.webmanifest, sw.js e os dois ícones PNG.

## Importação privada

O JSON segue exemplo.json com 72 cabeçalhos na mesma ordem e uma lista de linhas. Preserve brinco e RFID como texto, únicos por arquivo. Use uma propriedade por arquivo. Converta planilhas antes da importação. Nunca envie dados reais ou chaves de serviço ao repositório.

Para gerar uma cópia local autônoma com dados privados, execute `python3 build.py privado/base.json`. O arquivo privado/REPROGEN.html contém dados completos e deve permanecer em local protegido.

## Consulta e acompanhamento

Na Central, escolha uma fazenda. O painel de cadastro mostra a versão importada e permite filtrar sexo, lote de IA, localidade, último DG e disponibilidade de pesagens. O painel de sessões tem filtros próprios. O último DG importado não comprova a situação atual.

Busque o brinco ou RFID e escolha o animal para ver a ficha e imprimir. A curva usa peso inicial, desmama, penúltimo e último pesos com datas válidas e os pesos das sessões sincronizadas da mesma fazenda com identificação compatível. Datas com valores divergentes ficam fora do cálculo. O ganho médio diário considera o intervalo entre as duas últimas medições válidas. O histórico pressupõe brincos únicos e estáveis por fazenda. Abra as seções adicionais que deseja incluir antes de imprimir.

No Curral, os campos repetidos podem ser recolhidos. Confira os valores do grupo antes de salvar o próximo animal.

Execute também `node teste-central.cjs` para verificar o painel e o cálculo de desempenho.

Na Visão geral, o painel reprodutivo mostra a situação das fêmeas por estação (julho a junho), a taxa de prenhez acumulada por rodada, a concepção por lote e por touro. Ele combina o cadastro importado com o IATF e o DG lançados no Curral; o registro mais recente vale. O cadastro guarda só a última cobertura e o primeiro e o último DG; por isso, uma nova cobertura depois de uma vazia conta como rodada vazia. O touro aparece quando a IATF é lançada no Curral. Execute `node teste-painel.cjs` para verificar esses cálculos.

## Central no computador

Abra https://reprogen-curral.sinpri-irituia.chatgpt.site/central.html no Edge ou Chrome e use Instalar Central. O Curral continua com instalação separada. Entre pela primeira vez com internet e selecione cada fazenda em Fazendas. Confira a indicação de cópia salva. As sessões são baixadas ao abrir ou atualizar a Central. Em caso de falha de rede, a tela indica a data da última cópia. Reabra com a sessão mantida para consultar offline. Use Atualizar ao voltar à rede. Os registros de campo continuam no Curral.

A versão web usa IndexedDB. O aplicativo Tauri usa SQLite para as cópias da Central, em central.sqlite3 no diretório de dados locais do aplicativo. Cada instalação tem armazenamento próprio. São cópias locais sem criptografia adicional, não são backups. Use um perfil pessoal do sistema em máquina protegida. Sair encerra o acesso pela interface e preserva as cópias. A exclusão dos dados do navegador pode remover as cópias locais. O relatório individual pode ser impresso pelo navegador.

### Preparação do Windows

Em Windows x64 com Rust MSVC, ferramentas de compilação C++, WebView2, Python e Node, execute na raiz:

```sh
python -m pip install pillow
python build.py
node teste-desktop.cjs
python desktop.py
npx --yes @tauri-apps/cli@2 build --bundles nsis
```

O instalador de teste é gerado em src-tauri/target/release/bundle/nsis. Não há assinatura digital configurada. Use dados fictícios para homologar instalação, consulta sem rede, troca de conta, impressão e remoção. O empacotamento copia apenas arquivos estáticos de uma lista explícita. Nunca coloque dados da fazenda em desktop-dist.
