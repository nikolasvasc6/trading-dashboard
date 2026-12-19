# Trading Dashboard

Dashboard pessoal de trading: um único `index.html`, publicado no GitHub Pages.

## Arquitetura
- Tudo em `index.html` (HTML, CSS e JS juntos). Não dividir em vários arquivos sem pedido explícito.
- Dados no Firebase Realtime Database (SDK modular 10.12.0, importado do gstatic).
  - `accountsRegistry/<id>`: cadastro das contas.
  - Conta `default`: `trades` e `settings/initialBalance` na raiz.
  - Outras contas: `accounts/<id>/trades` e `accounts/<id>/settings`.
- Gráficos com Chart.js 4.4.1 (cdnjs).
- Trades chegam por um EA do MT5 e por importação de CSV da Bybit.
- Temas visuais salvos no localStorage. Modo de privacidade borra os valores financeiros.

## Como trabalhar neste projeto
- Mudanças cirúrgicas: alterar só o necessário, sem reescrever partes que funcionam.
- Entregar o arquivo completo e pronto para deploy, sem instruções fragmentadas.
- Validar antes de entregar: abrir a página num navegador headless, conferir erros no console
  e testar no mobile (largura de 400px) e no desktop.
- Nunca mudar caminhos do Firebase nem o formato dos dados sem migração para os dados existentes.
- Nunca colocar no repositório chaves de corretora, senhas ou tokens. O repositório é público.
- Trabalhar em branch e abrir pull request; o `main` é o que vai ao ar no GitHub Pages.
