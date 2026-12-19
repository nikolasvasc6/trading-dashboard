# Segurança do Firebase: login e regras do banco

O dashboard agora pede login com Google antes de ler qualquer dado. Isso sozinho **não protege o
banco**: a `apiKey` está no HTML público, então quem quiser pode ler e gravar direto no Realtime
Database enquanto as regras estiverem abertas. A proteção de verdade vem das regras em
[`database.rules.json`](../database.rules.json), que só liberam leitura e escrita para o UID do dono.

Siga os passos na ordem. Até o passo 6 nada muda para o EA nem para o site.

## 1. Conferir e guardar as regras atuais

1. Abra o [Firebase Console](https://console.firebase.google.com/project/trading-dashboard-f3b3e/database/trading-dashboard-f3b3e-default-rtdb/rules)
   → Realtime Database → aba **Regras**.
2. Copie o texto que está lá e guarde (é o seu "desfazer").
3. As regras atuais têm `"trades": { ".indexOn": ["ticket"] }`, que o EA usa para achar
   operações pelo ticket. O modelo novo mantém esse índice.
4. Se aparecer algo como `".read": true` / `".write": true`, ou uma data em `now < ...`, o banco
   está aberto para qualquer pessoa hoje.
5. Na aba **Dados**, menu **⋮** → **Exportar JSON**. Guarde o arquivo como backup.

## 2. Ligar o login com Google

1. Console → **Authentication** → **Começar** (se ainda não estiver ativo).
2. Aba **Método de login** → **Google** → **Ativar** → escolha o e-mail de suporte → **Salvar**.
3. Aba **Configurações** → **Domínios autorizados** → **Adicionar domínio** →
   `nikolasvasc6.github.io` (o domínio do GitHub Pages; `localhost` já vem na lista).

## 3. Fazer o merge do PR e entrar uma vez

1. Faça o merge do PR. Em um ou dois minutos o GitHub Pages publica a versão nova.
2. Abra o dashboard e clique em **Entrar com Google** com a sua conta.
   Como as regras ainda estão abertas, os dados aparecem normalmente.

## 4. Pegar o seu UID

Console → **Authentication** → aba **Usuários**. Copie o valor da coluna **UID do usuário** da sua conta
(algo como `aBcD1234...`). Não é segredo, mas também não precisa ir para o repositório.

## 5. Resolver o EA do MT5 antes de trancar o banco

O EA grava no banco sem login. Depois do passo 6, essas gravações passam a ser recusadas e as
operações do MT5 param de chegar. Antes de publicar as regras, confira como o EA monta a URL:

- Se a URL termina em `.json` sem nada depois (ex.: `.../trades.json`), ele não se autentica.
- O jeito mais simples de autenticar é a **chave secreta do banco** (legado, mas ainda funciona):
  Console → ⚙ **Configurações do projeto** → **Contas de serviço** → **Chaves secretas do banco de
  dados** → **Mostrar**. No EA, acrescente `?auth=<CHAVE>` ao fim da URL
  (ex.: `.../trades.json?auth=<CHAVE>`). Essa chave ignora as regras, então trate como senha:
  fica só no parâmetro de entrada do EA no seu PC, **nunca** no repositório nem em print.
- Faça um teste: com a chave no EA, grave uma operação e veja se ela aparece no dashboard.

Se preferir deixar o EA para depois, pule o passo 6 por enquanto: o login já funciona, só o banco
continua aberto.

## 6. Publicar as regras novas

1. Abra [`database.rules.json`](../database.rules.json), troque as **duas** ocorrências de
   `COLE_AQUI_O_SEU_UID` pelo seu UID e copie o conteúdo inteiro.
2. Console → Realtime Database → **Regras** → cole por cima → **Publicar**.
3. (Opcional) Antes de publicar, use o **Simulador de regras** ("Rules Playground"): leitura em `/trades`
   sem autenticação deve ser **negada**; com "Autenticado" e o seu UID, **permitida**.

Não faça commit do arquivo com o seu UID: o modelo no repositório fica com o marcador.

## 7. Conferir

- No dashboard logado: os dados aparecem e dá para salvar uma operação.
- Numa janela anônima: aparece só a tela de login.
- Entrando com outra conta Google: aparece **Acesso negado** com o UID dessa conta.
- O EA continua gravando (se você fez o passo 5).

## Se algo der errado

Cole de volta as regras que você guardou no passo 1 e clique em **Publicar**. O site volta a
funcionar como antes na hora, com ou sem o login.
