# Trading Dashboard

Dashboard pessoal de trading: um único `index.html`, publicado no GitHub Pages a partir do `main`.
Faz parte do Plano de ação IA 2027 (ver a seção no fim).

## Arquitetura
- Tudo em `index.html` (HTML, CSS e JS juntos). Não dividir em vários arquivos sem pedido explícito.
- Não há build nem bundler; a página não usa npm (o npm é só para os testes, ver "Testes").
  Bibliotecas vêm de CDN com versão fixa:
  - Firebase Realtime Database e Firebase Auth, SDK modular 10.12.0 (gstatic).
  - Chart.js 4.4.1 (cdnjs).
- Dados no Firebase:
  - `accountsRegistry/<id>`: cadastro das contas.
  - Conta `default`: `trades` e `settings/initialBalance` na raiz.
  - Outras contas: `accounts/<id>/trades` e `accounts/<id>/settings`.
- Trades chegam de três formas: formulário "Nova Operação", importação de CSV da Bybit
  (`parseBybitCSV`) e um EA do MT5 que grava no Firebase. O código do EA não está neste repositório.
- `apiKey` do Firebase no HTML é normal num app web. A proteção dos dados depende das regras do
  Realtime Database, não de esconder a chave.
- Login com Google (Firebase Auth, popup). Nada é lido do banco antes do login: `startData()` só
  roda em `onAuthStateChanged` com usuário. O modelo das regras está em `database.rules.json`
  (com marcador no lugar do UID) e o passo a passo em `docs/seguranca-firebase.md`.

### Mapa do `index.html` (linhas aproximadas)
- `<style>` (topo até ~1800): os 5 temas como variáveis CSS (`carbon` padrão, `onyx`, `void`,
  `dusk`, `aurora` claro), depois os componentes.
- HTML (~1800 a ~2370): sidebar, topbar mobile e as abas `tab-principal`, `tab-operacoes`,
  `tab-calculadora`, `tab-diario`.
- `<script type="module">` (~2400 a ~2570): só o Firebase (login e banco). Expõe ao resto da página
  `window._fbPush`, `_fbRemove`, `_fbUpdate`, `_fbSetBalance`, `_fbSaveAccount`,
  `_fbDeleteAccount`, `window._subscribeToAccount`, `_authSignIn` e `_authSignOut`.
- `<script>` comum (~2575 a ~5250): lógica do app (estado global `trades`, `initialBalance`,
  render, gráficos, filtros, importação, calculadora, diário).
- Modais no fim do `<body>`: detalhe da operação, importar CSV, nova operação, conta, e a tela de
  login (`#auth-overlay`).

## Convenções do código
- Interface, comentários e mensagens de commit em português (pt-BR).
- Seções marcadas com `/* ── Nome ───── */`; blocos grandes com a moldura `═══`.
- Cores sempre por variável CSS (`var(--green)`, `var(--surface-2)`...). Cor nova entra nos 5 temas.
- Escrita no Firebase só pelas funções `window._fb*`. O script comum não importa o SDK.
- Depois de mudar dados, redesenhar com `renderAll()` (ou a função `render*` específica).
- Nova aba segue o padrão: `<div class="tab-view" id="tab-X">`, botão `btn-X` e `switchTab('X')`,
  e o rótulo em `tabLabels` para a topbar mobile.
- Handlers inline (`onclick="..."`) são o padrão do arquivo; manter o estilo ao redor.
- Chaves de `localStorage` com prefixo `td_` (já existem `td_theme`, `td_active_tab`,
  `td_accounts_cache`; `calc_*` são da calculadora).
- Fixar versão em qualquer biblioteca nova de CDN.

## Rodar localmente
```bash
python3 -m http.server 8000   # na raiz do repositório
# abrir http://localhost:8000
```
A página precisa de internet para carregar o Firebase e o Chart.js. Sem eles, abre sem dados
e sem gráficos.

## Como trabalhar neste projeto
- Mudanças cirúrgicas: alterar só o necessário, sem reescrever partes que funcionam.
- Entregar o arquivo completo e pronto para deploy, sem instruções fragmentadas.
- Validar antes de entregar: rodar `npm test` (ver "Testes") e, para mudanças visuais, abrir a
  página no mobile (largura de 400px) e no desktop.
- Nunca mudar caminhos do Firebase nem o formato dos dados sem migração para os dados existentes.
- Nunca colocar no repositório chaves de corretora, senhas ou tokens. O repositório é público.
- Trabalhar em branch e abrir pull request; o `main` é o que vai ao ar no GitHub Pages.
  Nada de "Upload files" direto no GitHub.

## Testes
- `npm install` e depois `npm test`. Roda `tests/smoke.test.mjs` num Chromium headless (Playwright).
- O teste serve o `index.html` com um Firebase falso em memória (`tests/fixtures/`, inclusive o
  login) e o Chart.js do `node_modules`. Não acessa a rede, o Google nem o banco real.
- Confere, no celular (400px) e no desktop (1280px): a página carrega sem erros no console,
  os KPIs batem com os trades de exemplo, não há rolagem horizontal e nada é gravado no banco ao abrir.
  Também confere que sem login só aparece a tela de entrada (sem ler o banco) e que uma conta
  recusada pelas regras vê "Acesso negado".
- O GitHub Actions roda o mesmo teste em todo pull request (`.github/workflows/test.yml`).
- Ao mudar a versão do Chart.js ou do Firebase no `index.html`, atualize também o `package.json`
  e as URLs interceptadas no teste.

## Ligação com o Plano de ação IA 2027
Este repositório é o projeto prático do T1 do plano
([página do plano](https://claude.ai/artifact/VprupoNcYKQ6QUZd249JYo), privada do dono).
O que o plano pede deste dashboard:
- **T1 (jan a mar):** Claude Code como ambiente principal. Toda mudança vira pedido, branch, PR,
  aprovação e deploy no Pages. Entregável: dashboard v2 feito com agentes.
- **T1, segurança:** a página pede login com Google. Falta o dono publicar as regras de
  `database.rules.json` no Console e autenticar o EA do MT5 (ver `docs/seguranca-firebase.md`).
- **T2 (abr a jun):** o enxame de trading lê e analisa os dados daqui só para pesquisa e revisão.
  Nenhum código deste repositório envia ordens a corretoras.
- **Regra de corte do plano:** recurso novo sem uso em 4 a 6 semanas é removido.
