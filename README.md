# Cripto-Amigo

Sorteio de amigo secreto com um toque crypto: adicione os nomes, sorteie quem
presenteia quem (ninguém tira a si mesmo), receba um desafio e baixe o seu
arquivo secreto em HTML estilizado (abre bonito no navegador do celular, sem internet) ou em PDF.

## Atalhos e uso

- Digite um nome e pressione **`Enter`** (ou toque em **Adicionar**) para incluí-lo na lista.
- Com pelo menos 2 nomes, toque em **Sortear** e depois no seu nome para baixar o arquivo — ou em **Baixar todos** para baixar um `.zip` com um arquivo por pessoa (HTML ou PDF, conforme o formato escolhido).
- Toque em **Editar mensagem** (botão flutuante) para personalizar o texto dos arquivos: os botões **(amigo secreto)** e **(desafio)** inserem os trechos no cursor, substituídos na hora do download. No menu lateral do editor dá para adicionar/remover desafios, que são sorteados para cada participante. Texto e desafios ficam salvos no navegador (localStorage). No editor também dá para escolher o formato dos arquivos (**HTML** ou **PDF**, gerados em JS puro) e ligar o **destaque** que colore e põe em negrito o amigo secreto (laranja) e o desafio (verde) nos arquivos.

## PWA (instalável, funciona offline)

O site é um PWA completo: `manifest.json`, service worker (`sw.js`), um único
ícone (`criptoicon.svg`, usado também como favicon e no logo) e botão
**Instalar app** no topo quando o navegador oferece a instalação.

Service worker e instalação exigem HTTPS (ou `localhost`). Para testar localmente:

```bash
python3 -m http.server 8000
# abra http://localhost:8000
```

Depois do primeiro carregamento, o app abre offline e pode ser instalado na
tela inicial do celular (com o tema escuro/laranja "moeda cripto").

## SEO e deploy na Vercel

O projeto é estático (HTML/CSS/JS na raiz), então a Vercel publica sem build.
As configurações de produção estão em `vercel.json` (URLs limpas, `sw.js` e
`manifest.json` sem cache e headers de segurança).

```bash
# opção A: importar o repositório em vercel.com/new (sem mudar build settings)
# opção B: CLI
npm i -g vercel && vercel --prod
```

SEO já configurado no `index.html`: título/descrição otimizados, canonical,
Open Graph/Twitter com `og-image.png` (1200×630), dados estruturados
schema.org (`WebApplication`), um único `<h1>`, `robots.txt` liberando tudo
e `criptoicon.svg` como ícone.

Depois do deploy, para o Google indexar mais rápido:

1. Defina o domínio de produção e troque os `"./"`/`og-image.png` relativos do
   `index.html` pelas URLs absolutas (canonical, `og:url`, `og:image`).
2. Crie um `sitemap.xml` na raiz só com a URL da home e descomente a linha
   `Sitemap:` do `robots.txt` já com esse domínio.
3. Em [Google Search Console](https://search.google.com/search-console),
   adicione a propriedade, envie o sitemap e use "Solicitar indexação" na URL.

## Responsivo

Layout mobile-first: alvos de toque de 54px, botões empilhados e fonte de
16px no campo (sem zoom automático no iOS) em telas pequenas, com ajustes
extras abaixo de 480px e 340px.
