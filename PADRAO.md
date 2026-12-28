# REPROGEN Curral | Padrão de evolução

Válido para o projeto reprogenagenda-rgb/reprogen-curral. Cada mudança deve deixar um registro de auditoria com a revisão de partida, os testes, os limites da validação e a decisão de publicação.

## 1. Conferir antes de editar

- Conferir a versão no ramo principal e na publicação, o identificador do commit, os arquivos locais alterados e as entregas pendentes. Preservar os trabalhos em andamento.
- Identificar o caminho completo dos dados, da captura no brete ou importação até a Central e a consulta offline. Separar dados de cadastro, manejos, fichas e cálculos.
- Definir o que o operador precisa ver e quais erros seriam críticos. Reproduzir o problema com dados fictícios. Rodar `python3 conferir.py` na base intacta e registrar os resultados por etapa. Descrever qualquer limitação da cópia local.
- Falha anterior, teste indisponível e regressão devem ficar separados. Não desabilitar verificações para liberar uma entrega.

## 2. Desenhar e isolar

Usar um ramo teste/ a partir da revisão conferida. Primeiro apresentar uma simulação navegável para avaliação em 360 px e tablet. Manter informações essenciais na frente e recolher os detalhes. Evitar novas perguntas no manejo. Preservar a regra vigente de parto e as pendências no resumo.

Cada função entra no arquivo do seu assunto. Montar os arquivos de distribuição com `python3 build.py`. Manter o funcionamento offline e os formatos existentes. Registrar a versão no README e usar `python3 versao.py NUMERO`. Confirmar que a numeração ainda está livre.

Não incluir nomes ou dados de clientes, telefones, credenciais, arquivos privados ou cópias de produção. Usar apenas dados fictícios nos testes e demonstrações. Mudanças que gravam na nuvem ou apagam dados precisam de autorização específica. Antes de migrar dados testar cópia e restauração em ambiente descartável.

## 3. Conferir depois de editar

Repetir a mesma bateria na candidata. Criar um teste para cada defeito corrigido, com resultado esperado explícito. Comparar totais e tempos em condições equivalentes.

| Área | Conferência |
|---|---|
| Identidade | Fazenda, conta, chip, zeros à esquerda, troca de brinco e número repetido em outra propriedade |
| Manejo | D0, retirada, IA, DG inicial e final, ressincronização, nascimentos, saídas e reabertura |
| Dados | Importação, exportação, edições, duplicidade, conflitos, histórico e sessões pendentes |
| Dispositivo | Tela de 360 px, tablet, atualização sobre a versão anterior, internet intermitente e uso offline |
| Integrações | Separar testes simulados dos realizados em bastão, balança, Android, Windows e servidor de WhatsApp |
| Reprodução | DG em branco permanece pendente. D0 não conta como IA. Não inferir touro pela última cobertura. Conferir repasse, perda e parto posterior. |

## 4. Decidir e publicar

Entregar versão, revisão, alterações, prévia, testes executados, falhas, lacunas e reversão. Manter isolada se houver risco crítico ou falta de autorização. Disponibilizar a candidata navegável por link privado direto no celular, sem depender de baixar HTML, com dados fictícios para teste funcional de Tomaz antes do envio definitivo ao GitHub. A homologação automatizada não substitui sua aprovação funcional. Tomaz aprova cada publicação separadamente. Confirmar janela fora de manejo e a preservação de envios pendentes.

Após autorização, atualizar a base se necessário, repetir a conferência completa, acompanhar os fluxos de compilação e verificar os destinos. Rodar `python3 conferir.py --no-ar` e testar abertura, consulta e atualização. Orientar a abrir online e atualizar o rebanho antes do campo.

Se houver regressão, suspender a distribuição. Reverter o commit da alteração em ramo isolado, gerar uma versão de correção com cache novo e repetir os testes e a aprovação. Preservar os dados locais e nunca orientar limpeza de armazenamento com envios pendentes.
