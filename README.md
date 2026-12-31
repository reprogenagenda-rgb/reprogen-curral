## Versão 1.55 · Nova fazenda pelo próprio sistema (Curral e Central Web)

- **Nova fazenda**, em Minhas fazendas: nome, município, estado e proprietário. Precisa de internet e da conta principal. Nome que já existe na conta não entra de novo, com ou sem a palavra Fazenda na frente. Criada, a tela já abre o cadastro do primeiro animal.
- **O lote digitado no cadastro vale no manejo.** Antes ficava só em Lote de Entrada, e o grupo aparecia como Sem lote reprodutivo. Vale também para o animal cadastrado antes desta versão. Na base importada, Lote de Entrada continua como está.
- **A lista de fazendas mostra o rebanho de hoje**: base, mais os cadastrados, menos mortes e vendas. Se a fazenda ainda não foi aberta no aparelho, a lista diz "na base".
- **Idade no cadastro**, opcional: ano do carimbo, idade em meses ou data de nascimento. Do carimbo se assume 1º de janeiro, e da idade em meses, o primeiro dia do mês. A data assumida fica marcada como estimada.
- **Município pela lista do IBGE**: escolhe o estado, digita o começo e toca no nome (`dist/municipios.json`, 5.571 municípios).
- **Tudo em caixa alta** na tela, menos e-mail e senha. O que é novo no cadastro também é gravado em caixa alta. Lote que já existe mantém a grafia do rebanho.
- Antes de publicar, aplicar na nuvem `supabase/migrations/20261231200000_curral_nova_fazenda.sql`.

## Versão 1.54 · Primeiro animal no Curral e na Central Web

Em Minhas fazendas, abra Fazendas sem animais com internet. Para propriedades vinculadas ao gestor, o primeiro brinco inicia a base sem alterar os manejos anteriores. A atualização de rebanho vinculado exige conferir a base vigente.

## Versão 1.53 · a resposta segue para o próximo animal (Curral e Central Web)

- **O que foi respondido em um animal já vem no próximo**, no D0 e no DG com ressincronização: protocolo, fabricante, indução, protocolo de indução e ordem da IATF. Trocou em um, a troca segue. Mudou no lote depois, vale o lote dali em diante.
- **CL "Não avaliada" se repete.** Com CL, Sem CL e ECC continuam em branco em cada matriz, porque são o achado daquela vaca. O dia da ressincronização também se repete.
- **Ordem da IATF sai do histórico da matriz**: a ordem gravada na última IATF mais uma ou, sem ela, a contagem de IATFs depois do último parto ou aborto, em até 200 dias. Sem histórico, segue a do animal anterior. A ordem que veio do histórico de uma vaca não passa para outra no D0 simples. A contagem nunca diminui a ordem escolhida no lote.
- **Vazia abre uma segunda tela**, em todo diagnóstico, com uma decisão só: *Novo protocolo* (quando o manejo tem D0), *Vai para o touro*, *Descarte* ou *Fica no rebanho*. O protocolo só aparece para quem vai ser protocolada. Ciclicidade não é pedida para descarte. O botão de confirmar diz o destino. O que fica gravado é o mesmo da 1.46: `Destino da matriz`, com Monta natural, Descarte ou Permanece no rebanho. O número da vaca fica no alto, e *Voltar* não perde nada.
- **Lógica biológica em um lugar só, `fisiologia.js`.** O que é impossível não grava. O que é estranho avisa com o número de dias, grava e fica para conferir.
  - **Impossível:** macho em DG, IATF, D0, ressincronização, retirada, parto ou aborto, no manejo, no lançamento rápido e na planilha importada. Não há *Registrar assim mesmo*. Se o cadastro estiver errado, *É fêmea* abre a correção do sexo e volta para o mesmo manejo. Muda o que a 1.47 permitia.
  - **Estranho:** IATF com menos de 8 ou mais de 12 dias do D0; IATF com menos de 18 dias da anterior ou 30 do parto; D0 com menos de 20 dias do parto; IATF, retirada ou aborto em fêmea com menos de 8 meses; prenhez com menos de 25 dias da IATF ou do parto; parto de vaca que deu vazia há menos de 270 dias ou prenha de IATF com menos de 270; aborto de vaca vazia ou inseminada há menos de 25 dias.
  - **Novilha precoce:** D0, IATF e diagnóstico são normais a partir de 8 meses. Antes o implante só abria com um ano.
  - Parto sem tempo fisiológico e D0 em prenha continuam com as regras próprias.
- **Agener entre os fabricantes**, agora em botões, com *Outro* para digitar. Indução e ordem também viram botões.
- **Protocolo em uma linha só.** Completo, fica resumido depois do CL e do ECC, com *Trocar*. A indução só aparece no resumo quando há. Faltando algo, abre antes deles. O vínculo da IA e o histórico ficam na primeira tela.
- **O lote novo já abre com o protocolo do último D0 da fazenda**, de até 60 dias, com a data para conferir.
- Sem mudança em banco, políticas, funções, WhatsApp, APK ou Windows (1.31). Para reverter, publique a base 1.52 (e5ecc02) com número e cache posteriores.

Execute `node teste-repete-respostas.cjs` e `node teste-fisiologia.cjs`.

## Versão 1.52 · candidata integrada (Curral e Central Web)

Integra os indicadores de concepção da 1.49, os intervalos reais de ressincronização da 1.50 e a correção de vínculo das crias estudada na 1.51. Na troca de brinco, a ficha usa o horário de nascimento da cria quando há uma origem única. Preserva os pesos individuais de gêmeos. ECC e ciclicidade começam em branco a cada nova matriz no D0.

Sem migração de dados ou alteração de servidor, Windows ou Android nativo. O modelo Concept Plus 2027 continua em avaliação. Para reverter, restaurar 909dae2 em ramo isolado, gerar versão e cache superiores, conferir a fila offline e obter autorização antes de distribuir.

## Versão 1.50 · candidata local: DG e novo protocolo (Curral e Central Web)

- Intervalo real da ressincronização sem arredondamento; vínculo da IA e monta natural opcionais.
- Bloqueio de implantação para macho, bezerra e prenha sem retificação; DG preservado.
- Sugestões de protocolo e fabricante do Concept Plus 2027; exportação anterior mantida.
- Sem alterações em banco, WhatsApp, APK ou Windows. Aguardando homologação.

## Versão 1.49 · concepção conferida em todas as fazendas (Central Web e Curral)

- **Concepção = prenhas ÷ inseminadas, nas IATFs que já têm DG.** A 1.40 tinha passado a dividir só pelos DG conclusivos. SDG, reavaliar, faltou no DG e campo em branco voltam ao denominador quando o DG da leva foi feito, e aparecem em *Pendências*.
- **Leva** é o lote inseminado no dia. O DG dela vale quando ao menos metade tem resultado anotado. Antes disso, aparece *Aguardando DG* ou *DG em andamento*, nunca 0%.
- **Quem não foi inseminada não entra.** Linha da ficha sem touro, com traço ou com recado no lugar do touro (faltou, pariu, não passou, prenha, descarte) fica fora da conta e à vista em *Sem inseminação, fora da conta*. IATF lançada no Curral sem touro continua contando, porque a vaca foi inseminada e só falta o nome.
- **0D também é lida como vazia na ficha do animal**, e 0B no cadastro conta como vazia na situação reprodutiva.
- **Vaca que já estava prenha no protocolo** (ficha com PRENHA e sem touro) não ganha mais uma inseminação que não houve, mas continua prenha, de origem desconhecida, e continua avisando antes do D0 e da IATF.
- **Lote e retiro saem da ficha da IATF**, não do pasto em que a vaca está hoje. Depois do DG, prenhas e vazias mudam de pasto, e a tela mostrava o mesmo lote com 100% e com 0%. Sem retiro no nome do lote, vale o retiro conhecido da maioria. Mês de parto sem ano, maior que o mês da IATF, é do ano anterior.
- **Mesmo touro com grafia diferente** só em ponto ou espaço conta como um. Nome diferente de verdade continua na tela de apelidos.
- *Concepção 1ª IATF* e *Concepção geral*, com prenhas e inseminadas, abrem a Visão geral, antes das gestações e dos destinos.
- Sem mudança em banco, políticas, funções, WhatsApp, APK ou Windows (1.31). Para reverter, publique a base 1.48 (909dae2) com número e cache posteriores.

A regra fica em `concepcao.js`, a mesma para o Curral e a Central. Execute `node teste-concepcao.cjs`, que compara com uma conta feita à parte em 3.000 fazendas sorteadas.

## Versão 1.48 · código 0B das planilhas (Curral e Central Web)

- **0B é vazia que foi para o touro.** Entra nas vazias da IATF e aparece com destino *Monta natural*. Antes era lido como sem diagnóstico, e a concepção saía maior do que a real. 0D continua vazia para descarte.
- **"Sem DG" no cadastro não atrapalha o DG novo.** O texto *SEM DG* ou *SDG* da lista de animais deixou de contar como diagnóstico sem data. A prenhez confirmada depois aparece com a IATF e o parto previsto.
- Sem mudança em banco, funções, WhatsApp, APK ou Windows (1.31). Nenhuma ficha é alterada: muda só a leitura.

Execute `node teste-codigo-0b.cjs`. Para reverter, publique a base 1.47 (2734cef) com número e cache posteriores.

## Versão 1.47 · nada trava o DG e um descarte só (Curral e Central Web)

- **DG de animal que saiu do rebanho.** O DG sem D0 usa o mesmo aviso dos outros manejos: *Está no rebanho* desfaz a saída, e *Registrar assim mesmo* grava o DG e deixa para conferir. Antes só havia *Voltar*, e a vaca com morte ou venda lançada por engano não passava.
- **Cadastro que não combina com DG** (macho, bezerra, sexo em branco, vendida na lista da fazenda ou nascimento depois do manejo). Avisa, permite *Registrar assim mesmo* e vira pendência: *Conferir sexo* ou *Conferir cadastro*. Quem está certo não vê aviso.
- **Descarte em uma lista só.** *Descarte sem DG* e vazia com destino *Descarte* aparecem juntos no resumo da sessão, no filtro *Destino da matriz*, no aviso do D0 e da IATF e no quadro *Destino das matrizes* da Central, que mostra quantas estão sem DG. O registro gravado não muda, o descarte sem DG continua sem virar vazia, e os já lançados entram na lista.
- O chip fica legível nos alertas de tela inteira, onde saía claro sobre o amarelo.
- Sem mudança em banco, políticas, funções, WhatsApp, APK ou Windows (1.31). Para reverter, publique a base 1.46 (086c204) com número e cache posteriores.

## Versão 1.46 · consolidação: gêmeos, cria sem brinco e destino da vazia (Curral e Central Web, publicada em 29/12/2026)

Junta a 1.43 (crias na consulta da matriz) e a 1.44 (DG direto) à Central 1.45 e recupera a 1.26, que estava só na página de teste.

- **Matriz vazia com destino.** No diagnóstico, *Vazia* abre *Fica no rebanho*, *Monta natural* e *Descarte*. O destino fica em campo próprio (`Destino da matriz`). A situação reprodutiva continua Vazia, a vaca continua no rebanho e nada conta como cobertura. Sem escolha, o DG é salvo igual e o resumo mostra *sem destino definido*. Vale até o próximo diagnóstico, protocolo, inseminação, parto ou aborto. Marcada para descarte avisa no D0 e na IATF, sem impedir. O botão antigo, que descarta sem dar diagnóstico, passa a se chamar *Descarte sem DG*. O código 0D das fichas antigas é lido como vazia com destino descarte. O Concept Plus segue com 0 e 1.
- **Cria sem brinco entra no rebanho.** A identificação automática é mãe-ano-mês-dia, a mesma forma usada no JetBov e no servidor do WhatsApp, e aparece como *Cria da 3087*. Não vira pendência. A cria é achada pelo número da mãe no manejo, nos lançamentos rápidos e na consulta, e na morte o Curral pergunta quem morreu. O brinco definitivo entra depois em *É de uma cria sem brinco* ou em *Editar cadastro*, com o histórico junto, e não volta atrás.
- **Gêmeos no mesmo parto.** *São gêmeos? Lançar a 2ª cria* abre a segunda ficha, com brinco, sexo, peso e condição próprios. É um registro de parto com duas crias, cada uma com o próprio cadastro. Sem brinco, a segunda recebe `-2`. Partos da mesma mãe com até 3 dias de diferença contam um parto só, também quando dois aparelhos lançam o mesmo nascimento. Nesse caso, a repetição fica em *Atualizações de cadastro*, na Central, para conferir.
- **Lista nova da fazenda não duplica as crias.** Quando a lista traz as crias já com número, cada uma se junta à sua pela mãe, pelo sexo e pela data. Gêmeas do mesmo sexo se separam pelo peso ao nascer e, sem ele, pela ordem. Se só uma delas voltou, nada é juntado por palpite.
- **Ficha da matriz** mostra as duas crias do último parto, com peso e sexo de cada uma, no Curral e na Central. A lista *Crias no cadastro* fica só para as que não têm data de nascimento, sem repetir as outras. No parto, as perguntas da cria voltam a ficar antes do histórico. O peso ao nascer entra como primeiro peso da cria.
- **Central** mostra partos e crias por sessão e o quadro *Destino das matrizes vazias*.
- Sem mudança em banco, políticas, funções, WhatsApp, APK ou Windows (1.31). A 2ª cria usa campos novos no mesmo registro, e as versões antigas continuam lendo a primeira e o cadastro das duas.
- Crias sem brinco lançadas antes desta versão, ou pelo WhatsApp, continuam só no registro do parto.

O parto fica em `parto.js`, o destino em `destino.js` e a identificação em `identidade.js`. Execute `node teste-consolidacao.cjs`, `node teste-cria-sem-brinco.cjs` e `python3 teste-consolidacao-ui.py`. A prévia com Curral, Central e nuvem simulada sai de `python3 homologacao.py`.

Para reverter, publique a base 1.45 (c08d98a) com número e cache posteriores. Nunca limpe o armazenamento do aparelho com envios pendentes.

## Versão 1.45 · Fazendas na Central Web

- Abertura na lista da conta. O último rebanho continua disponível em Visão geral. O filtro Com fila local considera apenas o navegador atual. Não é uma consulta a outros aparelhos.
- Manejos recebidos são sessões encerradas com conteúdo, sem cadastros, correções e simulações. A fila inclui também envios de cadastro e correção. Recusas e confirmações locais em aberto aparecem em separado. Em modo offline confira a data da cópia.
- Curral 1.42 e Windows 1.31 mantidos. Cache compartilhado 1.45. Para reverter, restaurar a base 1.42 em nova entrega com cache posterior, sem apagar dados locais.

## Versão 1.43 · cria na consulta da matriz (Curral)

- Último parto com crias vinculadas por mãe, fazenda e data. Fichas anteriores disponíveis. Peso de nascimento só do evento identificado, sem estimativas.
- Central Web 1.42 e Windows 1.31 mantidos. Sem migração, alterações na fila ou no servidor.

## Versão 1.44 · DG direto (Curral)

- DG avulso por brinco ou chip, sem lote obrigatório ou total previsto. Exibe a situação registrada e conta as passagens. DG combinado com D0 mantém o protocolo.
- Candidata independente sobre 1.42. Central Web 1.42 e Windows 1.31 mantidos.

## Versão 1.42 · identificação visual e eletrônica (Curral e Central Web)

- Brinco em destaque, chip completo logo abaixo, menor e legível. Ausência conhecida e ausência de informação histórica são distintas.
- Apresentação em consultas, manejo, lançamentos rápidos, cadastro, pendências e relatórios. Não muda identificadores, dados, filas, regras, permissões nem integrações.
- Central Windows permanece na versão 1.31. Reversão: retornar à entrega 1.41, sem apagar o armazenamento local.

## Versão 1.41 (candidata local)

Retificação reprodutiva no manejo, conferência de idade e alertas diferenciados de som e vibração. Aguardar testes e aprovação funcional.

# REPROGEN · Central e Curral

| Aplicativo | Acesso oficial |
|---|---|
| Central na nuvem | [Abrir a Central](https://reprogenagenda-rgb.github.io/reprogen-curral/central.html) |
| Central para Windows x64 | [Instalador mais recente](https://github.com/reprogenagenda-rgb/reprogen-curral/releases/latest) |
| Curral para celular ou tablet | [Abrir e instalar o Curral](https://reprogenagenda-rgb.github.io/reprogen-curral/index.html) |

Use a mesma conta nos dois aplicativos. A primeira entrada exige internet. A Central baixa os cadastros e as fichas de IATF da fazenda selecionada. No Curral, baixe cada rebanho antes de ir a campo.

**Antes de trocar de aplicativo ou aparelho**, encerre os manejos e confira os envios pendentes. Exporte os dados locais das versões antigas antes de removê-las. Os dados guardados em outro endereço não migram automaticamente.

## Padrão de código · em partes, entrega em pacote

Decidido em 25/12/2026. O código é escrito em partes, por assunto, e vai para o ar em poucos arquivos, para funcionar sem internet.

- **Versões independentes.** Use `python3 versao.py curral 1.32` para o campo ou `python3 versao.py central 1.32` para a Central Web. O comando sem argumentos confere os dois, o cache e o Windows. Para atualizar as duas telas juntas use ambos. Em seguida rode build.py e teste-curral.py.
- As páginas compartilham a entrega offline. O identificador appVersion avança a cada entrega, mesmo se só uma tela mudar. O login e as sessões permanecem no mesmo endereço. Não alterar o contrato de dados sem testar os clientes anteriores.
- O Windows permanece na sua versão até uma entrega própria. Manter windowsVersion, Cargo e Tauri coerentes. A compilação do instalador é acionada pela versão nativa ou manualmente.
- **Conferir tudo:** `python3 conferir.py` antes de guardar e de publicar. Verifica versão, montagem, função ou botão que chama algo que não existe, dado privado, regras em dois fusos e com a data 200 dias à frente, e as telas no navegador. `--rapido` pula o navegador.
- **Conferir o que está no ar:** `python3 conferir.py --no-ar`.
- O GitHub roda a mesma conferência em todo ramo `teste/`. Na publicação, se algo falhar, nada vai para o ar.
- Nomes de cliente ficam em `privado/nomes.txt`, fora do GitHub.
- **Regra do parto, igual no Curral e no WhatsApp:** `casos-parto.cjs` tem a lista de casos e as fazendas sorteadas, com a resposta certa calculada à parte. `teste-parto.cjs` passa a lista nos dois. O caminho do servidor fica em `privado/servidor.txt`; sem ele, só o Curral é conferido e a tela avisa. Regra que muda aqui muda lá, na mesma entrega.

**Próxima etapa, depois da 1.31 e da 1.26:** dividir `dist/nuvem.js` por assunto com o resultado montado idêntico, e deixar as regras da reprodução em um lugar só para Curral, Central e WhatsApp.

## Versão 1.32 · Curral · Consulta automática por finalidade

Consulta automática por brinco ou chip, sem fotos ou seleção manual. Abaixo de 365 dias sem desmama, prioriza crescimento na ausência de eventos reprodutivos. Fêmeas seguem reprodução, salvo engorda explícita. Machos seguem engorda, salvo reprodução ou reprodutor. A finalidade não altera o cadastro nem registra uma saída. Ver consulta.js.

Ficha individual de leitura com IA, touro, DG, previsão e histórico. Atualize o rebanho para receber os avisos de duplicidade. Ver PADRAO.md.

## Versão 1.31 · Bastão em qualquer formato e balança ligada direto

O bastão entra pelo Bluetooth como um teclado (modo HID). O Curral junta as teclas rápidas e transforma a leitura em um chip só.

- Aceita 15 números com espaço, ponto, letras na frente (LA, BR), zeros na frente e o formato ISO longo. Funciona com Enter, com Tab, com dois Enter ou sem nada no fim, e também com bastão lento.
- **O chip nunca entra no peso.** Com o animal aberto, a leitura sai do campo, o que a pessoa digitou fica e nada é salvo sozinho. Se for o chip de outro animal, aparece o aviso. O **Confirmar** confere de novo antes de gravar.
- O espaço e o Enter do bastão não apertam o botão que ficou selecionado nem escolhem opção em aviso.
- No início do manejo, com **ID eletrônico** marcado, **Testar bastão** mostra o último chip lido, a hora e o animal. Se vier em outro formato, mostra o que chegou e o que ajustar. Passar o bastão nessa tela já marca o ID eletrônico.
- **Consultar animal** lê sem tocar na caixa. Com o cadastro aberto, o chip vai para o campo do chip.
- O navegador não informa se o Bluetooth está conectado. Quem confirma é a leitura.

**Balança eletrônica.** No início da Pesagem ou da Desmama, **Ligar balança** conecta por Bluetooth comum, Bluetooth LE ou cabo (9600). O Curral só escuta: não manda comando para a balança.

- O peso entra sozinho quando para de mexer e a pessoa confirma. O que foi digitado nunca é trocado.
- Depois de confirmar, o próximo peso só vale quando a balança esvazia. Assim o peso de um animal não passa para o outro.
- Lê os formatos publicados pela Toledo (P03 e MGR 4000 Campo) e pela Digi-Tron, o peso entre colchetes da Tru-Test e o texto comum com ou sem kg, ST e US. Balança que manda chip e peso juntos também abre o animal.
- Formato desconhecido aparece na tela, para o print, e não vira peso. Coimma, Beckhauser, Açôres, Valfran e Gallagher ainda precisam desse print: o formato delas não é público.
- O registro guarda `pesoDe: 'Balança'` quando o peso veio dela.
- Funciona no Chrome do Android 137 ou mais novo e no Chrome ou Edge do computador. O aplicativo do tablet usa WebView, que não tem essa ligação.
- Nenhuma balança de verdade foi testada ainda.
- **Parto com cria corrigida duas vezes:** a data que deixou de valer é a que estava escrita na hora de cada correção. Antes, mudar a mãe e depois o nascimento da mesma cria podia aceitar ou barrar um parto por engano.

- **Sessão sem animal não vai para a nuvem.** Aberta e encerrada vazia, fica só no aparelho. Se tiver mudança de cadastro ou pedido de edição, vai normalmente.
- **Aplicativo do tablet, 1.8.0:** abre o endereço do GitHub, o mesmo do celular. Antes de trocar, envie o que estiver pendente no aplicativo antigo, porque os dados do aparelho ficam presos ao endereço.

Os testes com o navegador ficam em `teste-bastao.py` e `teste-balanca.py`.

## Versão 1.30 · Parto só com o tempo fisiológico da matriz

- **Não aceita parto com menos de 270 dias do anterior**, porque não cabe outra gestação. Até 3 dias é o mesmo parto, de gêmeos. Também não aceita mãe com menos de 15 meses. É a única exceção à regra de que nada impede o manejo.
- **A tela mostra o motivo**: há quantos dias pariu, a data e a cria daquele parto. O parto anterior vem do cadastro, das crias no rebanho e dos partos lançados em outro aparelho ou pelo WhatsApp.
- **Pede a edição na hora**: *É outra vaca* volta para o número; *Corrigir o parto anterior* abre o cadastro da cria no nascimento, com a mãe logo abaixo; *Corrigir o último parto* e *Corrigir o nascimento* abrem o da vaca. *Último parto* passa a ser um campo de Editar cadastro das fêmeas. A data antiga deixa de valer em todos os lugares. Corrigido, a mesma vaca é conferida de novo.
- ***Pedir edição*** guarda o pedido na sessão, sem lançar o parto. Aparece no resumo do Curral e na sessão recebida na Central. Sai sozinho quando o parto entra.
- Na Central, em WhatsApp, o parto não aceito fica em *Precisam de edição*, separado do que não foi entendido.
- Parto já registrado antes desta versão continua como está e pode ser corrigido.

As funções são `earlyBirth` e `birthAlert`, no `brete.js`. A conta é a mesma do servidor do WhatsApp. Execute `node teste-brete.cjs` e `node teste-central.cjs`.

## Versão 1.29 · Aviso de peso impossível para a idade

- **Peso que não combina com o animal aparece no botão**, com o motivo: *Confirmar com 500 kg aos 3 meses* ou *Confirmar com 687 kg, antes 487 kg*. Entra nas informações pendentes. Nunca impede de salvar.
- **Pela idade**, quando há nascimento no cadastro: acima de 60 kg mais 1,8 kg por dia de vida, ou abaixo de 60 kg depois de 6 meses, 100 kg depois de 1 ano e 180 kg depois de 2 anos.
- **Pelo último peso:** subiu mais de 30 kg mais 2,5 kg por dia, ou caiu mais de 30% em até 180 dias.
- Continua valendo o limite geral: abaixo de 15 kg ou acima de 1.300 kg; ao nascer, abaixo de 10 kg ou acima de 80 kg.

A conta está em `oddForAnimal`, no `brete.js`, e é a mesma do servidor do WhatsApp. Execute `node teste-brete.cjs`.

## Versão 1.28 · Entradas do WhatsApp com aviso e confirmação, e cadastro de quem lança

- **Aviso em todas as telas da Central.** Quando chega lançamento pelo WhatsApp, aparece uma faixa no topo, com a quantidade, quem mandou e a hora. O menu mostra o contador. A Central busca sozinha enquanto está aberta.
- **Tela WhatsApp, logo depois da Visão geral.** Na aba *Entradas*, cada lançamento é um cartão com o tipo, o número do animal, o que foi entendido e a frase que a pessoa mandou, por texto ou áudio.
- **Nada entra no rebanho sem confirmação.** Quem mandou confirma na própria conversa, ou o responsável confirma na Central. *Recebido* tira do aviso. *Descartar* e *Desfazer* pedem certeza.
- **Mensagem não entendida também aparece**, com a pergunta que o sistema fez.
- **Aba *Pessoas*:** nome, celular com DDD, fazendas e o que cada um pode lançar (parto, morte, venda, aborto e peso). O número é a identidade da pessoa. Remover vale na hora e não apaga o que já foi lançado.
- A tela mostra quais fazendas já gravam. Nas outras, o cadastro é aceito e a gravação espera a liberação, feita só no servidor.
- Precisa de internet. Entradas e celulares não ficam guardados no aparelho.

As funções começam em `startWa` e `openTeam`, no `dist/nuvem.js`. As tabelas e a função que confirma estão em `supabase/migrations/20261224170000_whatsapp_operadores.sql`. Cada conta vê e muda só o que é dela. Execute `node teste-central.cjs`.

## Versão 1.27 · O Curral recebe os lançamentos feitos fora do aparelho

- Ao baixar ou reabrir a fazenda com internet, o Curral traz também morte, venda, pesagem, parto, aborto e os demais manejos enviados por outro aparelho. Antes só vinham D0, IATF, diagnóstico e mudanças de cadastro.
- Animal morto ou vendido em outro celular sai da contagem e gera o aviso *Saiu do rebanho*, igual ao que já acontecia na Central.
- Sessão sem animal e sem mudança de cadastro continua de fora.
- A versão 1.26 não foi publicada.

O filtro fica em `fieldCycles`, no `dist/nuvem.js`. Execute `node teste-ciclo.cjs`.

## Versão 1.25 · Morte e Venda tiram o animal do rebanho

- **Dois manejos novos, Morte e Venda.** Vão sempre sozinhos na sessão. A morte pede a causa. A venda pede o destino, o comprador e o peso, que é opcional. Destino e comprador já vêm iguais no próximo animal.
- **Venda dentro da pesagem.** Na Pesagem e na Desmama, cada animal traz os botões *Fica* e *Vender*, logo acima de Confirmar. Não precisa escolher nada antes. No primeiro *Vender*, o Curral pede destino, comprador e preço, tudo opcional, e guarda para os próximos. A opção *Vender os próximos também* já deixa os seguintes marcados. A linha com os dados da venda, abaixo dos botões, abre a mesma tela para trocar deste animal em diante. O peso da balança é o peso da venda.
- **Preço por quilo, por arroba ou por cabeça**, informado uma vez. A arroba usa 15 kg de carcaça e o rendimento informado, que começa em 50%. Cada venda guarda o preço, a unidade e o rendimento daquele dia. Se o preço mudar no meio, o Curral pergunta se vale também para os já vendidos.
- **O resumo soma a venda:** animais, quilos, média, arrobas e valor, separados por comprador quando há mais de um. Marcou errado, é só abrir o animal e tocar em *Fica*.
- **O animal sai da contagem e não some.** A base importada não muda. A ficha, a consulta e a Central mostram a data e o motivo da saída, com todo o histórico.
- **Alerta em todos os manejos.** Quem já saiu e volta a ser digitado gera o aviso *Saiu do rebanho*. Dá para dizer que foi engano, e o animal volta, ou registrar assim mesmo, e fica para conferir. Nada bloqueia. Manejo com data anterior à saída não gera aviso.
- **Voltar ao rebanho** também está na ficha do animal, no Curral e na Central.
- **Peso fora do normal** (abaixo de 15 kg ou acima de 1.300 kg; ao nascer, abaixo de 10 kg ou acima de 80 kg) aparece no botão, por exemplo *Confirmar com 2.558 kg*, e entra nas informações pendentes.
- **Menu da Central** volta a mostrar todos os itens em telas de 1.000 a 1.200 de largura, como tablet deitado e janela menor no Windows.
- Taxas de concepção e prenhez não mudam: a matriz vendida ou morta continua nas IATFs em que participou.

## Versão 1.24 · Troca de número pelo final e letras do rebanho automáticas

- Em **Mudou de número**, o animal é achado também pelos algarismos finais do número antigo, e a tela mostra o antigo e o novo antes de confirmar.
- **Consultar animal** também acha por qualquer parte do número, para não cadastrar como novo quem já existe.
- Quando pelo menos 80% do rebanho usa as mesmas letras na frente do número, o animal novo e o número novo já vêm com elas. Dá para escolher só os algarismos.

## Versão 1.23 · Na IATF, o animal já abre com as respostas do anterior

- Touro, inseminador, partida, cio e GnRH já vêm marcados como no animal anterior. Se for igual, basta confirmar. Se mudar, o próximo segue o novo. Com o GnRH em **Em todas**, uma exceção não passa para o próximo.
- Porteira e observação continuam em branco, porque são de cada animal. Nos outros manejos, peso, ECC, CL e resultado do DG também não se repetem.
- Touro salvo só pelo nome é completado uma vez no resumo e vale para todas as matrizes da sessão com aquele nome.
- A sessão aberta mostra a data quando não é de hoje. No resumo, dá para corrigir a data ou apagar a sessão enquanto ela não foi encerrada.

## Versão 1.22 · Nenhum manejo trava por falta de informação e GnRH marcado uma vez para o lote

- No início da IATF, a tela pergunta como marcar o GnRH: **Em todas**, **Só sem cio** ou **Igual à anterior**. Em todas, cada animal já abre com GnRH marcado. Em **Só sem cio**, a resposta do cio marca com ou sem GnRH. Nos dois casos dá para trocar no animal.
- Corrigir um animal que já passou mantém o que foi gravado nele. O resumo da sessão conta quantas receberam, quantas não receberam e quantas ficaram sem marcar.
- Nenhuma resposta é obrigatória para seguir. O botão mostra o que falta (**Confirmar sem CL e ECC**) e um toque salva. O que faltou fica nas pendências da sessão e pode ser completado depois. O Enter do teclado ou do bastão não salva animal incompleto.
- A sessão começa mesmo sem o responsável, que vem preenchido com o do último manejo do aparelho.
- A tela do número mostra só **salvo** e **Desfazer**. As pendências ficam no resumo da sessão, somadas por informação e com a lista por animal. No D0, **Completar o protocolo do lote** preenche o que ficou em branco em quem já passou.

## Versão 1.21 · Números parecidos ao digitar, busca pelo final do brinco e DG com parto previsto

- Enquanto o número é digitado, até quatro parecidos aparecem entre a caixa e o teclado, com a parte digitada em destaque. Vêm primeiro os do lote que ainda não passaram, depois os que já passaram e por fim os de outros lotes. Um toque abre o animal, com o mesmo alerta de lote. No ID eletrônico a busca é pelos seis últimos números do chip.
- Digitar o final do brinco encontra o animal. Se houver só um com três ou mais algarismos, ele abre e o número inteiro aparece para conferir. Se houver vários, o aplicativo pergunta, com os do lote do manejo primeiro. O ID secundário exato também é aceito.
- Número parecido com o de um animal do rebanho nunca vira cadastro novo sem confirmação.
- O **Tipo** do cadastro (Reprodução, Engorda) deixa de ser trocado pela categoria. A categoria da matriz fica no histórico e volta nos manejos seguintes. Bases que já trazem categorias nesse campo continuam como antes.
- No DG, a tela mostra os dias desde a IATF, o touro, o DG anterior e o parto previsto (290 dias, como na Central). A previsão some se o resultado for Vazia e não aparece para raças de búfalo.

## Versão 1.20 · Tela do brete em todos os manejos

D0, IATF, diagnósticos, pesagem, ECC, desmama, parto, ressincronização, aborto, vacina, vermífugo e retirada usam a mesma sequência: número, animal, **Confirmar**, próximo. Só mudam as perguntas de cada manejo.

- No início, a fazenda marca **Número usual** ou **ID eletrônico** e o lote do manejo. A marcação aparece na caixa do número e pode mudar a qualquer momento. O bastão funciona nas duas.
- Animal de outro lote, ou sem lote, abre um alerta com som e vibração. As opções são passar para o lote do manejo, manter, escolher outro ou corrigir o número. **Fazer igual com os próximos** repete a decisão para quem vier do mesmo lote. Sem lote escolhido no início, não há alerta.
- O nome do lote, no alto, permite trocar o lote de qualquer animal. A troca grava o lote de IA e o lote reprodutivo no cadastro. **Manter** conta o animal como de fora e registra o resultado no lote dele.
- Categoria e raça vêm do cadastro e podem ser trocadas ali. Quando faltam, os manejos de fêmeas repetem o animal anterior e completam o cadastro. O implante repete sempre o anterior. Se o cadastro importado usa outra classificação, a categoria do D0 fica só no D0.
- Número fora do rebanho mostra os parecidos e permite cadastrar ou informar que o animal mudou de número. Chip sem animal pede o número usual e liga os dois.
- Tudo é gravado junto no **Confirmar**. **Desfazer** devolve o registro e o cadastro. No D0, CL e ECC são obrigatórios. Nos demais, um segundo toque salva com pendência.
- Em telas largas, a ficha completa fica ao lado.

A lógica fica em brete.js e o visual em brete.css. Execute `node teste-brete.cjs`.

## Versão 1.20 · Cadastro do animal na própria ficha

O brinco visual é a identidade do animal. O chip de 15 números se liga a ele. Toda ficha, no Curral, na Central e nos manejos, tem o botão **Editar cadastro**.

- Uma tela só reúne brinco visual, chip, SISBOV, ID secundário, nome, sexo, raça, categoria, nascimento, pelagem, mãe, pai e lote. O que muda fica destacado com o valor anterior. Troca de brinco ou de chip pede o motivo.
- Com a tela aberta, o bastão preenche o chip. Chip de outro animal pode ser passado para este. Apagar o chip registra a perda ou o vínculo errado.
- Animal novo usa a mesma tela.
- O histórico acompanha o animal. O chip e o número antigos continuam localizando a ficha e não podem ser usados em outro animal. A cria segue a mãe que mudou de número.
- Chip lido sem animal pergunta o brinco visual. Brinco fora do rebanho permite cadastrar. No parto, a cria com brinco entra ligada à mãe.
- No Curral, vale sem internet. A mudança segue com a sessão aberta ou em um pacote de cadastro, enviado ao voltar ao início ou em Sincronizar. Na Central, exige internet.
- Se dois aparelhos trocarem o mesmo animal sem rede, vale a primeira. A segunda fica em **Consultar animal › Atualizações de cadastro**, na Central, onde **Revisar e incluir na base oficial** gera a nova versão do rebanho.

A lógica fica em identidade.js. Execute `node teste-identidade.cjs`.

## Versão 1.19 · DG + Ressincronização

Com internet, abra **Minhas fazendas** e selecione a fazenda para baixar as sessões e fichas disponíveis. Confira a data do histórico. No novo manejo, toque em **DG + Ressincronização** e informe os padrões do lote. Leia a matriz uma vez e confira a data e o touro da IATF. Em caso de dúvida, deixe o vínculo pendente. Dias desde a IATF são informativos.

- **Prenha** ou **Permanece prenha** registra apenas o DG. **Reavaliar** mantém a pendência. **Descarte** não equivale a diagnóstico negativo.
- **Vazia** abre o D0. Se não houve implante, escolha **Só DG**. Após positivo anterior, o padrão é **Só DG** até confirmar a conduta.
- Confira a ordem sugerida quando há D0 anterior vinculado. Sem ordem conhecida, preencha o padrão do lote ou a ficha individual. Confira a etapa inicial ou final antes de salvar.
- O Excel de IATFs vinculadas apresenta o ciclo examinado. O Excel de novos D0 contém somente as matrizes implantadas. O histórico preserva os exames intermediários.

## Versão 1.17

No D0, preencha o serviço, defina o lote e o protocolo e toque em **Começar**. Ajustes na ficha de uma matriz valem para ela. Ao salvar, a caixa do número volta vazia. Confira categoria e ordem manualmente.

Abra uma sessão por etapa. Confira os vínculos entre D0, retirada, IATF e diagnósticos antes de exportar a ficha Concept Plus. Mantenha as sessões no mesmo aparelho durante o ciclo. Na IATF, guarde os touros antes de sair da rede. Se lançar só o nome, confira **Sessões e pendências** e complete a identificação antes de sincronizar.

## Primeiros passos

1. No Android, abra o Curral no Chrome e selecione Instalar Curral ou use o menu do navegador.
2. Teste Consultar animal com o brinco A001. Para lançar, escolha Iniciar manejo e selecione as atividades.
3. Encerre a sessão e confira o contador de envios. Se faltar rede, abra o Curral ao reconectar e use Sincronizar.
4. Na Central, atualize a lista. Filtre por fazenda, brinco ou lote e abra uma sessão para ver detalhes e baixar JSON. Os indicadores contam lançamentos, inclusive simulações. O percentual dessa tela considera somente DG com resultado conclusivo. A concepção da Visão geral é prenhas ÷ inseminadas (versão 1.49).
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

A Visão geral combina as fichas da conta com os manejos enviados pelo Curral. A concepção considera inseminações com touro nas datas com diagnóstico. A prenhez acumulada considera fêmeas únicas. Acompanhe o lote original por rodada e o volume por mês. Execute 'node teste-painel.cjs' para verificar os cálculos.

## Central no computador

Abra https://reprogenagenda-rgb.github.io/reprogen-curral/central.html no Edge ou Chrome e use Instalar Central. O Curral continua com instalação separada. Entre pela primeira vez com internet e selecione cada fazenda em Fazendas. Confira a indicação de cópia salva. As sessões são baixadas ao abrir ou atualizar a Central. Em caso de falha de rede, a tela indica a data da última cópia. Reabra com a sessão mantida para consultar offline. Use Atualizar ao voltar à rede. Os registros de campo continuam no Curral.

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

## Versão 1.33 · Curral · Nascimento rápido

Lançamentos rápidos abre o parto individual sem sessão em andamento. O registro cria uma sessão encerrada no aparelho e usa a fila existente. O peso pode ficar sem valor. Teste offline em teste-previa.py. Central e Windows mantêm suas versões. Sem validação em aparelhos físicos ou servidor real.

## Versão 1.34 · Curral · Fila de envio e conta de consulta

- Se a nuvem recusar um manejo com HTTP 400, 403, 413 ou 422, os seguintes continuam na fila de envio. A recusa e o motivo ficam no aparelho e aparecem em **Sessões e pendências**. A próxima sincronização tenta enviar o manejo novamente.
- Queda de rede, sessão inválida, limite de requisições e erro do servidor interrompem a tentativa atual. Só a confirmação da nuvem retira um manejo da fila.
- Ao abrir um rebanho de outro titular, a tela inicial avisa que a conta é de consulta. O registro local continua disponível. Se uma base antiga não tiver o titular, o Curral completa esse dado quando houver internet.
- Uma recusa registrada não impede a atualização. O Curral ainda protege o manejo aberto, a edição em andamento e os envios que aguardam confirmação.
- A Central Web e o Windows permanecem na 1.31. A correção usa as permissões atuais e dispensa migração e novo APK.

A partir da raiz, rode `node teste-fila.cjs` e `node teste-fila-interface.cjs`. Os cenários usam rebanho e respostas da nuvem fictícios.

## Versão 1.35 · Curral · Lançamentos individuais (candidata)
- Morte, venda, pesagem, desmama, vacina, vermífugo, aborto e ECC abrem ficha individual, não o início do manejo coletivo. Nascimento conserva a ficha própria.
- Identificação e confirmação explícitas; cada registro gera uma sessão já encerrada com um animal e usa a fila da 1.34. Cancelar não cria sessão. Animais que já saíram exigem conferência no histórico antes de novo lançamento rápido.
- A prévia usa exclusivamente dados fictícios, sem conexão ao servidor. A candidata requer homologação móvel, offline e de regressão antes de publicação. Sem alterações no contrato de nuvem, Central ou APK.

## Versão 1.36 · Curral · Atalhos durante o manejo (em teste)
- Sobre a 1.33, inclui a fila da 1.34 e as fichas individuais da 1.35. O manejo continua aberto no primeiro lugar. Cada lançamento rápido confirmado cria uma sessão encerrada separada e abre seu próprio resumo.
- O envio seleciona só as sessões encerradas, conforme as regras existentes. Uma troca de titular, conta, fazenda ou dados invalida a ficha em edição. Nenhuma permissão de nuvem foi ampliada.
- A Central Web e o Windows continuam na 1.31. A página compartilhada foi remontada. Sem alteração em APK, esquema ou serviço. Não aplicar em produção sem homologação.

## Versão 1.37 · Curral · Cadastro direto de animais

- Novo atalho Cadastrar animal em Lançamentos rápidos e Cadastro de animais em Novo manejo. Entrada individual ou em sequência no mesmo rebanho já baixado, sem exigir manejo reprodutivo.
- Usa identificação existente, ficha de 72 campos e pacote Cadastro encerrado. Preserva manejo aberto e fila anterior; os campos de origem, finalidade e lote são informados sem deduzir estação, parto ou peso.
- Bloqueia identificação repetida, chip de outro animal, datas inválidas e cadastro direto em conta reconhecida como somente consulta. A Central já recebe o mesmo contrato. Nenhuma mudança de WhatsApp ou de nuvem. Rebanho inicialmente vazio exige evolução separada do contrato.

## Versão 1.39 — candidata: resumo e pendências
- Quadro reprodutivo compartilhado, com histórico de IAs, partos e demais eventos recolhido; distingue dias desde a IA de idade gestacional. Mantém data e touro da última IA separados da monta natural.
- O DG determina o vínculo por identidade, ciclo, resultado anterior e lote. Casos ambíguos ficam para revisão, sem seleção de diversas IAs.
- Correções de pendências suportadas em sessões locais encerradas são pacotes separados com dados anteriores, responsável, horário e conflito de concorrência; a sessão original é preservada. A Central interpreta os pacotes recebidos. Não há migração no banco. A edição direta pela Central e a revisão de registros históricos reais ficam para validação própria.
- Dados do serviço D0 em branco podem ser completados em toda a sessão. Não altera informações já preenchidas.

## Versão 1.38 · Candidata — controle gestacional

- Diagnóstico positivo por IA vinculada, monta natural ou origem desconhecida; idade em dias ou meses, duração configurável, concepção e previsão estimadas.
- Registro no manejo e no lançamento individual; usa o mesmo contrato de sessões JSON, armazenamento e fila offline. Não modifica o serviço WhatsApp nem exige migração SQL.
- Central separa as gestações em acompanhamento do denominador da IATF e consulta o histórico antes de prever partos. As datas estimadas não são serviços de IA.
- Importador conserva anotações de ordem zero sem criar serviços artificiais, e identifica fêmea/DG pelo cabeçalho quando presente.
- Não publicar nem gravar dados reais até a autorização específica, e validar as divergências de data e identidade antes de reimportar.

## Versão 1.40 · Candidata prioritária

Estado reprodutivo independente dos complementos, filtros de consulta, finalidade e proteção D0. Em avaliação, sem publicação.
