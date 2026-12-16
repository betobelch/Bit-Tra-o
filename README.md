# Portfólio do Roberto (Bit & Traço)

Site estático de uma página, em português e inglês, com tema claro/escuro e um fundo animado
("design vira código"): à esquerda, curvas suaves com pontos de ancoragem como no Figma; à direita,
as mesmas curvas encaixadas em uma grade e transformadas em pixels.

Não tem build nem dependências. São só HTML, CSS e JavaScript.

## Ver no computador

```bash
python3 -m http.server 8230
# abra http://127.0.0.1:8230
```

(Também funciona abrindo o `index.html` direto no navegador.)

## O que ainda é provisório

Tudo abaixo foi proposto como exemplo e precisa da sua aprovação antes de publicar:

| O quê | Onde mudar |
|---|---|
| Domínio próprio (planejado: **bitetraco.com.br**) | ainda não foi comprado. Por enquanto o site usa o endereço grátis **any.bittracos.workers.dev**, que está em `index.html` (canonical e tags de compartilhamento), `robots.txt` e `sitemap.xml`. Veja "Quando comprar o domínio" |
| Textos em português e inglês | `index.html` (atributos `data-i18n`) e `assets/js/i18n.js` (objeto `EN`) |

Já definidos: nome **Bit & Traço**, formulário no Formspree (`FORM_ENDPOINT` em `assets/js/main.js`), e-mail **bittracos@gmail.com** (`index.html`, `id="email-addr"`),
Instagram **@bit_tracos** (contato e rodapé) e a inicial **R** no lugar de foto (`#sobre`).
Não há CNPJ nem MEI no rodapé porque ainda não existem.

Preços, prazos de pagamento e garantias não aparecem na página, de propósito.

## Como funciona

- **Idiomas:** o português está no HTML. O inglês vem de `assets/js/i18n.js`. A escolha fica salva no navegador;
  sem escolha salva, o site abre em português, qualquer que seja o idioma do navegador.
- **Tema:** botão no topo. Sem escolha salva, segue o tema do sistema. `assets/js/theme-init.js` roda antes da
  página aparecer para o tema não "piscar".
- **Fundo animado:** `assets/js/bg.js` (canvas). Move-se sozinho, tem botão de pausa e começa pausado
  para quem pediu "reduzir movimento" no sistema.
- **Projetos:** vitrine com abas (setas, Home e End trocam de aba). Sem JavaScript, os sete projetos aparecem
  um embaixo do outro. Para adicionar um projeto, copie um bloco `<article class="case" id="case-N">` no `index.html`
  e as chaves `caseN.*` no `i18n.js`; a aba é criada sozinha, com o título (`<h3>`) do card como nome.
- **Cores:** variáveis no começo de `assets/css/styles.css`. O laranja é `#FF5A1F`. No tema claro, textos
  em laranja usam `#C23B00` porque o laranja puro não tem contraste suficiente sobre branco (3,1:1).
- **Fontes:** TeX Gyre Adventor (texto) e Latin Modern Mono (detalhes), em `assets/fonts/`, com a licença
  em `assets/fonts/LICENSES.txt`.
- **Segurança:** a página usa uma política de conteúdo (CSP) restrita, sem scripts ou estilos inline, e
  monta mensagens com `textContent`.

## Formulário (Formspree)

O endereço do formulário (`https://formspree.io/f/moejlkky`) já está em `FORM_ENDPOINT`, em `assets/js/main.js`, e o domínio
`formspree.io` está liberado em `connect-src` na política de conteúdo (CSP) do `index.html`. Os testes simulam o envio;
nenhuma mensagem real foi mandada. **Depois de publicar, faça um envio de teste** e confira que a mensagem chegou
em bittracos@gmail.com (o Formspree pode pedir uma confirmação na primeira vez).
O plano gratuito tem limite de envios por mês; confira o limite atual no site do Formspree.

**Anti-spam:** o formulário tem um campo-isca (`_gotcha`, fora da tela). Se um robô preencher, o site finge que
enviou e não manda nada. O Formspree também ignora envios com esse campo preenchido; a documentação dele só
descreve isso para formulários HTML comuns, por isso o site não depende disso.

## Publicar no Cloudflare

O site está no Cloudflare Workers, no projeto **any**: https://any.bittracos.workers.dev/

1. Se o endereço mudar, troque `any.bittracos.workers.dev` em `index.html`, `robots.txt` e `sitemap.xml` antes de subir.
2. Suba só o que o site usa: `index.html`, `404.html`, `_headers`, `robots.txt`, `sitemap.xml`, `favicon.ico`,
   `apple-touch-icon.png` e as pastas `assets/` e `demos/`. As pastas `tests/` e `tools/` e este README não precisam ir ao ar.
3. Depois de publicar, confira: o site abre, o formulário envia, `/qualquer-coisa` mostra a página 404 e o
   cabeçalho `content-security-policy` aparece nas respostas.

Detalhes que valem saber:
- `_headers` repete a política de conteúdo (CSP) da tag `<meta>` do `index.html` e acrescenta `frame-ancestors`
  (impede o site de abrir dentro de iframes de terceiros), que só funciona como cabeçalho. Se mudar uma, mude a outra.
- `_headers` tem, comentadas, as linhas que escondem os endereços `*.pages.dev` do Google. Elas ficam desligadas enquanto o site só tem esse endereço.
- Se ligar o Web Analytics da Cloudflare, o script dele será bloqueado pela política de conteúdo; seria preciso liberar os domínios dele.
- O comportamento da página `404.html` no Cloudflare Pages não foi conferido na documentação; teste depois de publicar.

Enquanto `FORM_ENDPOINT` estiver vazio, o formulário valida os campos e avisa que o envio ainda não está ativo
(em vez de fingir que enviou).

## Imagens dos cases

- `modelo-site-negocios.webp`, `auditor-sites.webp` e `ead-piloto.webp`: capturas (1200×750) dos projetos da pasta
  `Projetos/`. O modelo de site mostra o exemplo fictício Sol da Vila; o auditor mostra o relatório do próprio
  Bit & Traço, gerado em 16/12/2026; a plataforma de cursos mostra o protótipo, com nome e dados provisórios.

- `yakisoba-lucky.webp`, `feirinha.webp` e `barro-vivo.webp`: capturas do topo de cada landing page (1200×750).
- `farol.webp`: o painel do Farol desenhado no navegador com uma sessão de exemplo (o app real é para Windows).
- `barro-vivo.webp` foi refeita com as fontes originais. **Feirinha** ainda está com fontes substitutas (Inter e
  DejaVu Sans Mono), porque as do Google Fonts não estavam acessíveis na hora da captura. Para ficar fiel, abra a
  página no navegador, tire uma captura do topo e troque o arquivo (mesmo nome, 1200×750).
- Os cards são rotulados "marca fictícia" (Sol da Vila, Yakisoba Lucky, Feirinha e Barro Vivo são marcas de exemplo) ou "dados fictícios" (plataforma de cursos). O auditor e o Farol não levam rótulo: são ferramentas reais.

## Demos dos projetos

A pasta `demos/` tem versões navegáveis de quatro projetos, abertas pelos botões dos cards:

| Endereço | De onde vem |
|---|---|
| `/demos/sol-da-vila/` e `/demos/roda-livre/` | `Projetos/modelo-site-negocios/site` e `site-bicicletaria` |
| `/demos/plataforma-de-cursos/` | `Projetos/ead-piloto/prototipo` |
| `/demos/barro-vivo/` | `barro-vivo-main/barro-vivo.html` |

Não edite `demos/` à mão (só `demos/demo.css`). Depois de mudar um projeto, rode `node tools/montar-demos.mjs`
dentro desta pasta: ele copia tudo de novo, põe a faixa "Demonstração · dados fictícios" com o link de volta,
marca as páginas como `noindex` e tira o script inline do Barro Vivo.

- **Fora do Google:** as demos têm marcas, endereços e telefones inventados. `_headers` manda `X-Robots-Tag: noindex`
  em `/demos/*`, e cada página tem `<meta name="robots" content="noindex">`.
- **Segurança:** cada demo tem a sua política de conteúdo em `_headers`, mais aberta que a do site só no que ela usa:
  estilos inline (as três), o mapa do Google (modelo de site) e o Google Fonts (Barro Vivo). Scripts inline continuam bloqueados.
- **Só GitHub:** o Farol é um app de Windows e tem só o link do repositório. O auditor ainda não tem link: o repositório
  dele (`betobelch/auditor-sites`) é privado.
- O endereço `any.bittracos.workers.dev` também aparece em `tools/montar-demos.mjs` (`URL_SITE`): troque quando houver domínio.

## Quando comprar o domínio

1. Registre o domínio no Registro.br (o .com.br custa cerca de R$ 40/ano, e pessoa física pode registrar com CPF).
2. No Cloudflare, abra o projeto **any** e adicione o domínio em "Domains & Routes".
3. Troque `any.bittracos.workers.dev` pelo domínio novo em `index.html`, `robots.txt` e `sitemap.xml`.
4. Redirecione o endereço antigo para o domínio novo, ou desligue o endereço `workers.dev` no painel.
5. Atualize o link do Instagram e de qualquer lugar onde o endereço antigo foi divulgado.

## Ícones e compartilhamento

- `assets/img/favicon.svg` (ícone Degraus final), `favicon.ico` (16, 32 e 48 px) e `apple-touch-icon.png` (180×180, fundo preto cheio).
- `assets/img/og-image.png` (1200×630): imagem que aparece quando o link é compartilhado.

## Testes

`tests/e2e.py` (Python + Playwright) confere: animação mudando entre quadros, pausa, tema, idiomas,
formulário (inclusive o envio ao Formspree, simulado, e o campo anti-spam), e-mail e links do Instagram, idioma padrão, página 404, ícones e imagem de compartilhamento, `_headers`, `robots.txt` e `sitemap.xml`, menu no celular (360 e 390 px), rolagem lateral, contraste e erros no console.

```bash
python3 -m http.server 8230 &
pip install playwright && python3 tests/e2e.py
```
