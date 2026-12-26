<div align="center">

# Bit & Traço · Portfólio

**Site e portfólio de um desenvolvedor web e de software: design e código feitos pela mesma pessoa.**

[![Site no ar](https://img.shields.io/badge/site-no%20ar-FF5A1F?style=flat-square)](https://any.bittracos.workers.dev)
![HTML](https://img.shields.io/badge/HTML-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare%20Workers-F38020?style=flat-square&logo=cloudflare&logoColor=white)
[![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-blue?style=flat-square)](LICENSE)

🇧🇷 Português · [🇺🇸 English](README.en.md)

**[any.bittracos.workers.dev](https://any.bittracos.workers.dev)**

</div>

![Página inicial do Bit & Traço: título "O site do seu negócio, do desenho ao ar" e a loja Olmira sobre o fundo animado que transforma curvas em pixels](docs/captura-inicio.png)

## O problema

Quem contrata um site quer ver trabalho de verdade antes de fechar: projetos navegáveis, não só imagens soltas.
Ao mesmo tempo, o próprio portfólio precisa provar o que promete. Um site de desenvolvedor lento, inacessível ou
com falhas de segurança derruba a confiança antes da primeira conversa. E parte dos clientes está fora do Brasil,
então ele precisa funcionar em dois idiomas.

## A solução

Um site de cinco páginas (Início, Projetos, Preços, Sobre mim e Contato), sem dependências, que funciona como cartão de visita e vitrine:

- **Bilíngue (PT/EN):** o português está no HTML e o inglês vem de um dicionário em JavaScript. A escolha fica salva no navegador.
- **Tema claro/escuro** que segue o sistema e não "pisca" ao carregar.
- **Fundo animado "design vira código":** curvas com pontos de ancoragem, como no Figma, que se encaixam numa grade e viram pixels. Tem botão de pausa e começa parado para quem pediu "reduzir movimento".
- **Vitrine com 20 projetos em dois grupos (Sites e Sistemas próprios), em abas**, com carrossel de capturas (arrastável no celular, setas e teclado no computador).
- **Demos navegáveis** de onze projetos dentro do próprio site, em `/demos/`, com faixa "dados fictícios" e fora do Google (`noindex`).
- **Formulário de contato** pelo Formspree, com campo-isca anti-spam e mensagens montadas com `textContent`.
- **Segurança:** política de conteúdo (CSP) restrita sem scripts nem estilos inline, `frame-ancestors` por cabeçalho e uma CSP própria para cada demo.

## Tecnologias

| Área | O que foi usado |
|---|---|
| Interface | HTML semântico, CSS com variáveis, JavaScript puro (sem frameworks) |
| Animação | Canvas 2D (`assets/js/bg.js`) |
| Idiomas | Dicionário próprio (`assets/js/i18n.js`) com atributos `data-i18n` |
| Formulário | Formspree |
| Hospedagem | Cloudflare Workers (assets estáticos), cabeçalhos em `_headers` |
| Testes | Python + Playwright (`tests/e2e.py`) |
| Fontes | TeX Gyre Adventor e Latin Modern Mono, servidas localmente |

## Resultado

- **No ar** em [any.bittracos.workers.dev](https://any.bittracos.workers.dev), com 20 projetos, 11 demos navegáveis e 6 projetos publicados em endereço próprio.
- **Zero dependências de execução:** o site é servido como arquivos estáticos; não há `npm install`. Um script curto em Node junta o cabeçalho e o rodapé às páginas.
- **Teste de ponta a ponta automatizado** que confere animação, pausa, tema, idiomas, formulário (envio simulado e campo anti-spam), página 404, `_headers`, `robots.txt`, `sitemap.xml`, menu no celular (360 e 390 px), rolagem lateral, contraste e erros no console.
- **Acessibilidade pensada desde o início:** navegação das abas por teclado (setas, Home, End), conteúdo completo sem JavaScript, respeito a "reduzir movimento" e laranja escurecido (`#C23B00`) no tema claro para atingir contraste suficiente.

## Como rodar

Não há instalação. Sirva a pasta:

```bash
python3 -m http.server 8230
# abra http://127.0.0.1:8230
```

Testes de ponta a ponta:

```bash
python3 -m http.server 8230 &
pip install playwright && python3 -m playwright install chromium
python3 tests/e2e.py
```

## Estrutura

```
paginas/              fonte das páginas: cabeçalho e rodapé (_base.html) e o conteúdo de cada uma
index.html, projetos/, precos/, sobre/, contato/  páginas geradas (não editar à mão)
404.html              página de erro
_headers              CSP e cabeçalhos de segurança (Cloudflare)
assets/css/           estilos e variáveis de cor
assets/js/            tema, idiomas, animação, abas, carrossel e formulário
assets/img/cases/     capturas de cada projeto (1200×750, WebP)
demos/                versões navegáveis dos projetos (geradas, não editar à mão)
tools/montar-paginas.mjs  gera as páginas a partir de paginas/
tools/montar-demos.mjs  copia os projetos para demos/ e aplica faixa e noindex
tests/e2e.py          testes de ponta a ponta (Playwright)
docs/MANUTENCAO.md    manual de manutenção: publicação, formulário, demos e domínio
```

Detalhes de publicação, formulário, demos e troca de domínio estão em **[docs/MANUTENCAO.md](docs/MANUTENCAO.md)**.

## Licença

Código sob a [licença MIT](LICENSE). As fontes têm licença própria, em `assets/fonts/LICENSES.txt`.
O nome e a marca Bit & Traço não estão incluídos na licença.

---

<div align="center">

Feito por **Roberto Belchior** · [Bit & Traço](https://any.bittracos.workers.dev) · [Instagram](https://www.instagram.com/bit_tracos/)

</div>
