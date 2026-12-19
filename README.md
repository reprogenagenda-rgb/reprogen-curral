# REPROGEN Curral

Protótipo de campo para Android e desktop. O exemplo usa oito animais fictícios. O aplicativo guarda os lançamentos no navegador do aparelho.

## Teste rápido

1. Baixe o ZIP do repositório em **Code → Download ZIP** e extraia os arquivos.
2. Abra `dist/index.html` no Chrome. Para testar a consulta sem gravar, selecione **Só consultar** e busque o brinco **A001**.
3. Volte ao início e escolha **Iniciar manejo**. Combine DG, pesagem e ECC. Preencha a equipe e inicie a sessão.
4. No resumo, confira as pendências e baixe o malote JSON antes de limpar os dados do navegador.

O cadastro de lotes em `dist/demo.html` é uma demonstração independente. A entrada e a consulta usam a base gerada na compilação. Não há sincronização com o MultBovinos ou o Supabase nesta versão.

## Desenvolvimento

Use Python 3.9 ou superior e Node.js 18 ou superior. Execute na raiz do projeto.

```sh
python3 build.py
node teste-entrada.cjs
node teste.cjs
```

Edite os arquivos de entrada na raiz. O gerador incorpora a marca, o código e a base em um HTML. O cadastro experimental utiliza também `dist/campo.js`.

## Base local

Para usar outra base, siga a estrutura de `exemplo.json` com os mesmos 72 cabeçalhos na mesma ordem e uma lista de linhas. Preserve o brinco e o RFID como texto. Use apenas uma propriedade por arquivo.

```sh
python3 build.py privado/base.json
```

A saída `privado/REPROGEN.html` contém os dados completos. Guarde-a em ambiente autorizado. Não envie arquivos de propriedades, credenciais ou malotes ao GitHub. A pasta privado está no .gitignore. O relatório Excel original precisa ser convertido para esse formato antes da geração.
