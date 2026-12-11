# Cripto-Amigo

Sorteio de amigo secreto com um toque crypto: adicione os nomes, sorteie quem
presenteia quem (ninguém tira a si mesmo), receba um desafio e baixe o seu
arquivo secreto em `.txt`.

## Atalhos e uso

- Digite um nome e pressione **`Enter`** (ou toque em **Adicionar**) para incluí-lo na lista.
- Com pelo menos 2 nomes, toque em **Sortear** e depois no seu nome para baixar o arquivo — ou em **Baixar todos** para baixar um `.zip` com um `.txt` por pessoa.

## PWA (instalável, funciona offline)

O site é um PWA completo: `manifest.json`, service worker (`sw.js`), ícones em
`icons/` (192, 512, maskable e Apple touch) e botão **Instalar app** no topo
quando o navegador oferece a instalação.

Service worker e instalação exigem HTTPS (ou `localhost`). Para testar localmente:

```bash
python3 -m http.server 8000
# abra http://localhost:8000
```

Depois do primeiro carregamento, o app abre offline e pode ser instalado na
tela inicial do celular (com o tema escuro/laranja "moeda cripto").

## Responsivo

Layout mobile-first: alvos de toque de 54px, botões empilhados e fonte de
16px no campo (sem zoom automático no iOS) em telas pequenas, com ajustes
extras abaixo de 480px e 340px.
