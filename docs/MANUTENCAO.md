# Manual de manutenção do site Bit & Traço

> Notas operacionais (em português) para quem mantém o site: conteúdo provisório, formulário, publicação, demos e testes. A apresentação do projeto está no [README](../README.md).

Site estático de cinco páginas (Início, Projetos, Preços, Sobre mim e Contato), em português e inglês, com tema claro/escuro e um fundo animado
("design vira código"): à esquerda, curvas suaves com pontos de ancoragem como no Figma; à direita,
as mesmas curvas encaixadas em uma grade e transformadas em pixels.

Não tem dependências. São só HTML, CSS e JavaScript.

## Editar as páginas

Edite sempre os arquivos de `paginas/`, nunca os `index.html`, que são gerados:

| Arquivo | O que tem |
|---|---|
| `paginas/_base.html` | cabeçalho, menu, rodapé e `<head>`, iguais em todas as páginas |
| `paginas/_chamada.html` | "Vamos conversar sobre o seu projeto", no fim das páginas (menos Contato) |
| `paginas/inicio.html` | abertura, serviços e três projetos |
| `paginas/projetos.html` | vitrine com todos os projetos (`/projetos/`) |
| `paginas/precos.html` | planos, condições e perguntas frequentes (`/precos/`) |
| `paginas/sobre.html` | sobre mim e como trabalho (`/sobre/`) |
| `paginas/contato.html` | formulário, e-mail e WhatsApp (`/contato/`) |

Depois rode `node tools/montar-paginas.mjs`. O título e a descrição de cada página (Google e WhatsApp) ficam nesse arquivo, em `PAGINAS`,
e em `meta.*` no `i18n.js` (inglês). O teste avisa se alguém esqueceu de montar.

Links do tempo da página única, como `/#case-12` e `/#contato`, vão para a página nova por `assets/js/rotas.js`.

## Ver no computador

```bash
python3 -m http.server 8230
# abra http://127.0.0.1:8230
```

(Abrir o `index.html` direto no navegador não funciona: os endereços começam em `/`.)

## O que ainda é provisório

Tudo abaixo foi proposto como exemplo e precisa da sua aprovação antes de publicar:

| O quê | Onde mudar |
|---|---|
| Domínio próprio (planejado: **bitetraco.com.br**) | ainda não foi comprado. Por enquanto o site usa o endereço grátis **any.bittracos.workers.dev**, que está em `tools/montar-paginas.mjs` (`URL_SITE`), `robots.txt` e `sitemap.xml`. Veja "Quando comprar o domínio" |
| Textos em português e inglês | `paginas/` (atributos `data-i18n`) e `assets/js/i18n.js` (objeto `EN`) |

Já definidos: nome **Bit & Traço**, formulário no Formspree (`FORM_ENDPOINT` em `assets/js/main.js`), e-mail **bittracos@gmail.com** (`paginas/contato.html`, `id="email-addr"`),
Instagram **@bit_tracos** (contato e rodapé) e a foto `assets/img/roberto.webp`, 800×800 (`paginas/sobre.html`).
Não há CNPJ nem MEI no rodapé porque ainda não existem.

Preços, prazos e condições aparecem em `/precos/`: veja "Preços".

## Como funciona

- **Idiomas:** o português está no HTML. O inglês vem de `assets/js/i18n.js`. A escolha fica salva no navegador;
  sem escolha salva, o site abre em português, qualquer que seja o idioma do navegador.
- **Tema:** botão no topo. Sem escolha salva, segue o tema do sistema. `assets/js/theme-init.js` roda antes da
  página aparecer para o tema não "piscar".
- **Fundo animado:** `assets/js/bg.js` (canvas). Move-se sozinho, tem botão de pausa e começa pausado
  para quem pediu "reduzir movimento" no sistema.
- **Projetos:** dois grupos, **Sistemas próprios** e **Sites**, cada um com sua vitrine de abas (setas, Home e End trocam de
  aba dentro do grupo). Sem JavaScript, todos os projetos aparecem
  um embaixo do outro. Para adicionar um projeto, copie um bloco `<article class="case" id="case-N">` em `paginas/projetos.html`,
  dentro do grupo certo (`#projetos-sistemas` ou `#projetos-sites`),
  e as chaves `caseN.*` no `i18n.js`; a aba é criada sozinha, com o título (`<h3>`) do card como nome.
  No começo só aparecem as abas dos cards com `data-featured` (quatro em Sites, três em Sistemas próprios); o botão "Ver os N sites/sistemas" mostra
  as outras. Ao adicionar um projeto, atualize o número no botão (`cases.sites.all` e `cases.sistemas.all`, PT e EN) e o total em `home.all`, `about.d2` e na descrição de `/projetos/`.
- **Cores:** variáveis no começo de `assets/css/styles.css`. O laranja é `#FF5A1F`. No tema claro, textos
  em laranja usam `#C23B00` porque o laranja puro não tem contraste suficiente sobre branco (3,1:1).
- **Onde o laranja entra:** no botão principal, na aba e no item de menu ativos, nos passos de "Como trabalho" e na curva. Setas, etiquetas e o
  WhatsApp do cabeçalho são neutros. A curva do fundo só aparece na abertura e na chamada do fim (no computador): as outras seções têm fundo sólido.
- **Fontes:** TeX Gyre Adventor (texto) e Latin Modern Mono (detalhes), em `assets/fonts/`, com a licença
  em `assets/fonts/LICENSES.txt`.
- **Segurança:** a página usa uma política de conteúdo (CSP) restrita, sem scripts ou estilos inline, e
  monta mensagens com `textContent`.

## Botão "Quero um site assim" dos projetos

Todo card tem `<a data-buy href="/contato/" data-i18n="link.buy">Quero um site assim</a>` em `.case-links` (nos sistemas, `link.buySys` e "Quero um sistema assim"). Card novo também leva o botão.
Ele abre o WhatsApp com a mensagem pronta (`buy.msg` no `i18n.js`), o nome do projeto e o link dele, como `/projetos/#case-8`, que abre o
site já na aba certa. O número fica em `WHATSAPP`, em `assets/js/main.js`, só com dígitos (55 + DDD + número). Sem número, ou sem
JavaScript, o botão leva ao formulário. O site não recebe pagamento.

O projeto mostrado na abertura é o link `.hero-shot` de `paginas/inicio.html` (hoje a Olmira, `#case-12`). Os três cards abaixo dos serviços são os `.peek` do mesmo arquivo.

O botão de WhatsApp do topo (`#whats-btn`) e o da página de contato (`#contact-whats`) usam o mesmo número, com a mensagem `whats.msg` do `i18n.js`.

## Preços

Os valores e prazos ficam em `paginas/precos.html` e se repetem em `plan1` a `plan3` e `faq1.a` no `i18n.js` (inglês), na resposta
"Quanto custa um site?" e nas descrições das páginas (`PAGINAS` em `tools/montar-paginas.mjs`, `meta.desc` e `meta.precos.desc`). Ao mudar um preço, troque em todos e no teste `prices:`.
O preço e o prazo de uma loja no nível da Olmira (R$ 4.500, 20 a 25 dias úteis) ficam em `case12.price` e `plan2.d`; o das páginas extras, em `plan1.d` e `faq1.a`.
Os prazos são em dias úteis. As condições (rodadas de alteração, hospedagem, pagamento e suporte) ficam em `inc3` a `inc6` e em `faq7` a `faq11`.

## Formulário (Formspree)

O endereço do formulário (`https://formspree.io/f/moejlkky`) já está em `FORM_ENDPOINT`, em `assets/js/main.js`, e o domínio
`formspree.io` está liberado em `connect-src` na política de conteúdo (CSP) de `paginas/_base.html`. Os testes simulam o envio;
nenhuma mensagem real foi mandada. **Depois de publicar, faça um envio de teste** e confira que a mensagem chegou
em bittracos@gmail.com (o Formspree pode pedir uma confirmação na primeira vez).
O plano gratuito tem limite de envios por mês; confira o limite atual no site do Formspree.

**Anti-spam:** o formulário tem um campo-isca (`_gotcha`, fora da tela). Se um robô preencher, o site finge que
enviou e não manda nada. O Formspree também ignora envios com esse campo preenchido; a documentação dele só
descreve isso para formulários HTML comuns, por isso o site não depende disso.

## Publicar no Cloudflare

O site está no Cloudflare Workers, no projeto **any**: https://any.bittracos.workers.dev/

1. Se o endereço mudar, troque `any.bittracos.workers.dev` em `tools/montar-paginas.mjs`, `robots.txt` e `sitemap.xml` e monte as páginas antes de subir.
2. Suba só o que o site usa: `index.html`, as pastas `projetos/`, `precos/`, `sobre/` e `contato/`, `404.html`, `_headers`, `robots.txt`, `sitemap.xml`, `favicon.ico`,
   `apple-touch-icon.png` e as pastas `assets/` e `demos/`. As pastas `paginas/`, `tests/` e `tools/` e os arquivos `README*`, `LICENSE` e `docs/` não precisam ir ao ar.
3. Depois de publicar, confira: o site abre, o formulário envia, `/qualquer-coisa` mostra a página 404 e o
   cabeçalho `content-security-policy` aparece nas respostas.

### Contador de visitas

O Worker `worker/index.js` entrega os arquivos do site e conta as visitas num banco D1 (`bittraco-visitas`).
Conta uma visita por pessoa (IP) por dia **sem guardar o IP**: o IP vira um código com um sal aleatório do dia,
e o sal é apagado no dia seguinte. Robôs, prévias de link (WhatsApp, redes sociais), arquivos (imagens, CSS, JS),
páginas 404 e as suas próprias visitas não contam.

- **Painel:** https://any.bittracos.workers.dev/painel-visitas. O navegador pede usuário e senha: o usuário pode ser
  qualquer um, a senha é o secret `SENHA_PAINEL`. Depois de abrir o painel, as visitas daquele navegador deixam de contar
  (cookie `bt_dono`, vale 1 ano).
- **Trocar a senha:** `npx wrangler secret put SENHA_PAINEL --name any`.
- **Primeira instalação** (feita em 21/12/2026): `npx wrangler d1 create bittraco-visitas`, colocar o
  `database_id` no `wrangler.jsonc` e rodar `npx wrangler d1 execute bittraco-visitas --remote --file worker/schema.sql`.

Para publicar, a pasta temporária leva `public/` (os arquivos do site), a pasta `worker/` e este `wrangler.jsonc`:

```jsonc
{"name":"any","main":"./worker/index.js","compatibility_date":"2026-10-11","workers_dev":true,
 "assets":{"directory":"./public","binding":"ASSETS","not_found_handling":"404-page","run_worker_first":true},
 "d1_databases":[{"binding":"DB","database_name":"bittraco-visitas","database_id":"ae41ab6b-e6c6-4d0b-9f99-6b4c253e49f9"}]}
```

`run_worker_first` faz o Worker ver todos os pedidos (ele só conta páginas). Os cabeçalhos de `_headers` continuam
valendo, porque o Worker entrega os arquivos pelo `ASSETS`. Testar no PC: `npx wrangler d1 execute bittraco-visitas --local --file worker/schema.sql`,
um `.dev.vars` com `SENHA_PAINEL=...` e `npx wrangler dev --local`.

Detalhes que valem saber:
- `_headers` repete a política de conteúdo (CSP) da tag `<meta>` de `paginas/_base.html` e acrescenta `frame-ancestors`
  (impede o site de abrir dentro de iframes de terceiros), que só funciona como cabeçalho. Se mudar uma, mude a outra.
- `_headers` tem, comentadas, as linhas que escondem os endereços `*.pages.dev` do Google. Elas ficam desligadas enquanto o site só tem esse endereço.
- Se ligar o Web Analytics da Cloudflare, o script dele será bloqueado pela política de conteúdo; seria preciso liberar os domínios dele.
- O comportamento da página `404.html` no Cloudflare Pages não foi conferido na documentação; teste depois de publicar.

Enquanto `FORM_ENDPOINT` estiver vazio, o formulário valida os campos e avisa que o envio ainda não está ativo
(em vez de fingir que enviou).

## Imagens dos cases

Todos os 25 cards mostram um **carrossel de capturas** (1200×750, WebP): no celular dá para arrastar, e no computador as
setas ficam na barra abaixo da imagem, junto com a legenda e o contador. As setas também respondem às teclas ← e →.
As capturas do mesmo projeto ficam numa pasta em `assets/img/cases/`:

| Pasta | Projeto | Capturas |
|---|---|---|
| `modelo-site/` | Modelo de site | Sol da Vila (topo e cardápio), Roda Livre (topo e serviços), celular |
| `auditor/` | Auditor de sites | relatório do próprio Bit & Traço (16/12/2026): nota, "Comece por aqui", detalhes, celular |
| `plataforma/` | Plataforma de cursos | início, página do curso, painel do aluno, aula, celular |
| `lia/` | Lia 2.0 | painel de agendamento no modo simulado (sem IA): agendamento, remarcação, prazo de 24 horas, reclamação, avaliação no Google, celular |
| `barro-vivo/` | Barro Vivo | topo, etapas da queima, planos, celular |
| `agendamento/` | Agendamento | início, data e horário, validação dos dados, confirmação, área administrativa, celular |
| `aprova/` | Aprova | revisão, cliente e estúdio lado a lado, comparação, painel, comprovante, celular |
| `leitor-notas/` | Leitor de notas | documentos, revisão com alerta, nota duplicada, histórico, celular |
| `captacao-leads/` | Captação de leads | quadro, entrada com contato repetido, primeira resposta, arrastar, gestor, celular |
| `proximo-busao/` | Próximo Busão | mapa, previsão, intervalos, documentação da API, celular |
| `matiz/` | Matiz | prévia, contraste, daltonismo, modo escuro, exportação, celular |
| `turno/` | Turno | quadro, pendências, trocas, painel do dia, impressão, celular (capturas de 26/12/2026; a demo abre o Worker próprio) |
| `turno-api/` | Turno API | conflito entre gestores, histórico, documentação da API, celular (capturas de 26/12/2026, do front ligado ao servidor local; sem demo no ar) |
| `olmira/` | Olmira | início, loja, produto, sacola, linha completa, celular |
| `olmira-nuvemshop/` | Olmira para Nuvemshop | início, filtros, produto, cupom, promoção, celular (de `docs/` do projeto) |
| `prumo-e-cota/` | Prumo e Cota | início, simulador, estimativa, obras, antes e depois, celular |
| `vento-leste/` | Pousada Vento Leste | início, suítes, pedido de reserva, guia, bastidores do SEO, celular |
| `varanda/` | Varanda Consultoria | início, serviços, evento, inscrição, bastidores do SEO, celular |
| `nuvale/` | Nuvale Odontologia | início, tratamentos, página de tratamento, equipe, agendamento, celular |
| `margarida/` | Margarida | início, buquês, filtro por ocasião, pedido, assinatura, celular |
| `farejo/` | Farejo | início, produtos com filtro, produto, sacola, banho e tosa, celular |
| `farpa/` | Farpa | início, serviços, planos, barbeiros, agendamento, celular |
| `yakisoba-lucky/` | Yakisoba Lucky | início, cardápio, prato, carrinho, entrega, celular |
| `feirinha/` | Feirinha | topo, feiras abertas, agenda, lista de espera, celular |

- Cada imagem tem texto alternativo e legenda em português (no HTML) e em inglês (`i18n.js`, chaves `caseN.sM.alt`
  e `caseN.sM.c`). Para trocar uma captura, mantenha o nome do arquivo e o tamanho 1200×750.
- A imagem "celular" de cada projeto junta três telas de 390 px de largura lado a lado, sobre um fundo nas cores do projeto.
- **Yakisoba Lucky** e **Feirinha** vêm de artefatos do Claude do Roberto (páginas "Yakisoba Lucky — Liberdade" e "Feirinha"), não de uma pasta em `Projetos/`.
- Os cards são rotulados "marca fictícia" (Sol da Vila, Lia, Yakisoba Lucky, Feirinha e Barro Vivo) ou "dados fictícios"
  (plataforma de cursos). O auditor não leva rótulo: é uma ferramenta real.

## Demos dos projetos

A pasta `demos/` tem versões navegáveis de doze projetos, abertas pelos botões dos cards:

| Endereço | De onde vem |
|---|---|
| `/demos/sol-da-vila/` e `/demos/roda-livre/` | `Projetos/modelo-site-negocios/site` e `site-bicicletaria` |
| `/demos/plataforma-de-cursos/` | `Projetos/ead-piloto/prototipo` |
| `/demos/barro-vivo/` | `barro-vivo-main/barro-vivo.html` |
| `/demos/agendamento/` | `Projetos/agendamento-demo` (só as páginas, `config.json`, `css/`, `js/`, `img/` e `fontes/`) |
| `/demos/leitor-notas/` | `Projetos/leitor-notas` (sem testes, gerador e arquivos de teste) |
| `/demos/captacao-leads/` | `Projetos/captacao-leads` (sem `testes/` e `ferramentas/`) |
| `/demos/proximo-busao/` | `Projetos/proximo-busao/.data/demo-estatica`, gerada com `npm run exportar:demo` dentro do projeto |
| `/demos/olmira-nuvemshop/` | `Projetos/olmira-nuvemshop` (só a prévia: página, `catalogo.json`, imagens e fontes). Quando a loja existir na Nuvemshop, trocar o link do card por ela |
| `/demos/matiz/` | `Projetos/matiz/dist`, gerada com `npm run build` dentro do projeto (Vite) |
| `/demos/coleta/` | `Projetos/coleta/apps/web/out`, gerada com `npm run exportar:demo` dentro do projeto (Next.js estático) |
| `/demos/aprova/` | `Projetos/aprova/.data/demo-estatica`, gerada com `npm run exportar:demo` dentro do projeto (Next.js estático) |

Não edite `demos/` à mão (só `demos/demo.css`). Depois de mudar um projeto, rode `node tools/montar-demos.mjs`
dentro desta pasta: ele copia tudo de novo, põe a faixa "Demonstração · dados fictícios" com o link de volta,
marca as páginas como `noindex` e tira o script inline do Barro Vivo.

- **Fora do Google:** as demos têm marcas, endereços e telefones inventados. `_headers` manda `X-Robots-Tag: noindex`
  em `/demos/*`, e cada página tem `<meta name="robots" content="noindex">`.
- **Segurança:** cada demo tem a sua política de conteúdo em `_headers`, mais aberta que a do site só no que ela usa:
  estilos inline (as três), o mapa do Google (modelo de site) e o Google Fonts (Barro Vivo). O agendamento não precisa de estilos inline;
  só lê o próprio `config.json` (`connect-src 'self'`). Scripts inline continuam bloqueados.
- **Agendamento:** os pedidos e mensagens da demo ficam no `localStorage` de quem visita; nada é enviado. A senha da área
  administrativa (`demo2026`) é só ilustrativa. As capturas do card foram feitas em 17/12/2026, por isso o calendário mostra dezembro.
- **Captação de leads:** as mensagens são simuladas e os dados ficam no `localStorage` de quem visita. A CSP libera só o Chart.js 4.5.1 no jsDelivr;
  ao mudar a versão no `painel.html` do projeto, mude também em `_headers`. Capturas do card feitas em 25/12/2026.
- **Próximo Busão:** o simulador do projeto roda no navegador, sem servidor nem token da SPTrans. São 226 linhas; cada uma é baixada de `linhas/` ao abrir, por isso a CSP tem `connect-src`. A CSP libera as imagens do mapa em
  `tile.openstreetmap.org`. O gráfico usa os 7 dias anteriores à exportação. Capturas do card feitas em 25/12/2026, com o relógio às 8h10 de uma terça.
- **Matiz:** roda inteiro no navegador e guarda as paletas no `localStorage`. Não leva a faixa do topo, porque ocupa a altura toda da tela. A CSP é a
  mesma de `public/_headers` do projeto; se mudar uma, mude a outra. Capturas do card feitas em 26/12/2026.
- **Leitor de notas:** o OCR e o leitor de PDF vêm do jsDelivr, por isso a CSP dele libera esse endereço, WebAssembly e workers `blob:`.
  Os arquivos do visitante são lidos no navegador e não são enviados.
  Capturas do card feitas em 25/12/2026.
- **Coleta:** é um app Next.js. Antes de `node tools/montar-demos.mjs`, rode `npm run exportar:demo` em `Projetos/coleta`.
  A ferramenta não injeta a faixa nem o `noindex` no HTML dele (o React recusaria HTML a mais ao hidratar): os dois já vêm
  da versão estática. Ela transforma os scripts inline do Next em arquivos (a CSP fica com `script-src 'self'`) e cria
  cópias com nome achatado dos dados de pré-carregamento (`__next.referencia.__PAGE__.txt`), que o Next 16 exporta em pasta.
  A demo abre em `/demos/coleta/referencia/` (etapa 1: sistema de design). Capturas do card feitas em 21/12/2026.
- **Aprova:** também é Next.js: rode `npm run exportar:demo` em `Projetos/aprova` antes de montar. A demo tem só a tela de revisão,
  a comparação e a referência de componentes, com dados no navegador; o sistema completo precisa de banco e fila.
  Capturas do card feitas em 23/12/2026.
- **Sites em endereço próprio:** Olmira, Prumo e Cota, Pousada Vento Leste, Varanda Consultoria, Nuvale, Margarida, Farejo e Farpa não ficam em `demos/`. Cada um tem o seu
  Worker (`olmira`, `prumo-e-cota`, `pousada-vento-leste`, `varanda-consultoria`, `nuvale`, `margarida`, `farejo`, `farpa`) e o botão do card abre o endereço dele em outra aba.
  Os oito têm repositório público no GitHub com o mesmo nome do Worker. Capturas dos cards da pousada e da consultoria refeitas em 25/12/2026.
- **Sem links do GitHub:** desde 28/12/2026 nenhum card leva ao código, e o teste confere isso. O auditor, a Lia 2.0 e a Turno API
  não têm demo pública, então ficam só com o botão "Quero um sistema assim".
- O endereço `any.bittracos.workers.dev` também aparece em `tools/montar-demos.mjs` (`URL_SITE`): troque quando houver domínio.

## Quando comprar o domínio

1. Registre o domínio no Registro.br (o .com.br custa cerca de R$ 40/ano, e pessoa física pode registrar com CPF).
2. No Cloudflare, abra o projeto **any** e adicione o domínio em "Domains & Routes".
3. Troque `any.bittracos.workers.dev` pelo domínio novo em `tools/montar-paginas.mjs`, `robots.txt` e `sitemap.xml` e monte as páginas.
4. Redirecione o endereço antigo para o domínio novo, ou desligue o endereço `workers.dev` no painel.
5. Atualize o link do Instagram e de qualquer lugar onde o endereço antigo foi divulgado.

## Ícones e compartilhamento

- `assets/img/favicon.svg` (ícone Degraus final), `favicon.ico` (16, 32 e 48 px) e `apple-touch-icon.png` (180×180, fundo preto cheio).
- `assets/img/og-olmira.png` (1200×630): imagem que aparece quando o link é compartilhado. Ao trocar, use um nome novo: o WhatsApp guarda a antiga pelo endereço.

## Testes

`tests/e2e.py` (Python + Playwright) confere: as cinco páginas (título, menu, links internos e links antigos), animação mudando entre quadros, pausa, tema, idiomas,
formulário (inclusive o envio ao Formspree, simulado, e o campo anti-spam), e-mail e links do Instagram, idioma padrão, página 404, ícones e imagem de compartilhamento, `_headers`, `robots.txt` e `sitemap.xml`, menu no celular (360 e 390 px), rolagem lateral, contraste e erros no console.

```bash
python3 -m http.server 8230 &
pip install playwright && python3 tests/e2e.py
```
