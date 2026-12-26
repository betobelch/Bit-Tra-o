// Copia as demos dos projetos para a pasta demos/ do site e prepara cada página:
// faixa "Demonstração" no topo, fora do Google (noindex) e sem scripts inline.
// Uso, dentro da pasta Bit-Tra-o:  node tools/montar-demos.mjs
// Espera as pastas dos projetos ao lado do site (em Projetos_Claude).
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const SITE = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = join(SITE, '..');
const DEMOS = join(SITE, 'demos');
const URL_SITE = 'https://any.bittracos.workers.dev';

const fontes = {
  'sol-da-vila': join(BASE, 'Projetos/modelo-site-negocios/site'),
  'roda-livre': join(BASE, 'Projetos/modelo-site-negocios/site-bicicletaria'),
  'plataforma-de-cursos': join(BASE, 'Projetos/ead-piloto/prototipo'),
  'barro-vivo': join(BASE, 'barro-vivo-main'),
  'agendamento': join(BASE, 'Projetos/agendamento-demo'),
  'captacao-leads': join(BASE, 'Projetos/captacao-leads'),
  'leitor-notas': join(BASE, 'Projetos/leitor-notas'),
  'olmira-nuvemshop': join(BASE, 'Projetos/olmira-nuvemshop'),
  // Próximo Busão: a versão sem servidor sai de `npm run exportar:demo` dentro do projeto.
  'proximo-busao': join(BASE, 'Projetos/proximo-busao/.data/demo-estatica'),
  // Matiz: o build de `npm run build` dentro do projeto.
  'matiz': join(BASE, 'Projetos/matiz/dist'),
  // Coleta é Next.js: a versão estática sai de `npm run exportar:demo` dentro do projeto.
  'coleta': join(BASE, 'Projetos/coleta/apps/web/out'),
  // Aprova também: só as telas que funcionam sem servidor (revisão, comparação e referência).
  'aprova': join(BASE, 'Projetos/aprova/.data/demo-estatica'),
};
// Apps Next.js exportados: a faixa e o noindex já vêm deles.
const NEXT = ['coleta', 'aprova'];
for (const [nome, pasta] of Object.entries(fontes)) {
  if (!existsSync(pasta)) {
    const dica = [...NEXT, 'proximo-busao'].includes(nome) ? ` (rode \`npm run exportar:demo\` em Projetos/${nome})` : '';
    throw new Error(`Não achei a pasta de ${nome}: ${pasta}${dica}`);
  }
}

const IGNORAR = new Set(['robots.txt', 'sitemap.xml', 'README.md', 'README.en.md', 'LICENSE', 'docs', '.git', '.gitignore']);
const copiar = (de, para) => cpSync(de, para, { recursive: true, filter: (src) => !IGNORAR.has(src.split(/[\\/]/).pop()) });

for (const nome of Object.keys(fontes)) rmSync(join(DEMOS, nome), { recursive: true, force: true });
mkdirSync(DEMOS, { recursive: true });

copiar(fontes['sol-da-vila'], join(DEMOS, 'sol-da-vila'));
copiar(fontes['roda-livre'], join(DEMOS, 'roda-livre'));
copiar(fontes['plataforma-de-cursos'], join(DEMOS, 'plataforma-de-cursos'));

// Agendamento: só o que o navegador usa (sem capturas, ferramentas, servidor local e documentação).
{
  const FORA = new Set(['capturas', 'ferramentas', 'servidor.js', 'abrir-demo.bat', 'PRODUCAO.md', 'PRODUCAO.en.md']);
  cpSync(fontes['agendamento'], join(DEMOS, 'agendamento'), {
    recursive: true,
    filter: (src) => { const n = src.split(/[\\/]/).pop(); return !IGNORAR.has(n) && !FORA.has(n); },
  });
}

// Leitor de notas: sem os testes, o gerador de imagens e os arquivos de teste para arrastar.
cpSync(fontes['leitor-notas'], join(DEMOS, 'leitor-notas'), {
  recursive: true,
  filter: (src) => { const n = src.split(/[\\/]/).pop(); return !IGNORAR.has(n) && !['testes', 'gerador.html'].includes(n) && !/\.(png|pdf)$/.test(n); },
});

// Captação de leads: sem os testes e as ferramentas do projeto.
{
  const FORA = new Set(['testes', 'ferramentas']);
  cpSync(fontes['captacao-leads'], join(DEMOS, 'captacao-leads'), {
    recursive: true,
    filter: (src) => { const n = src.split(/[\\/]/).pop(); return !IGNORAR.has(n) && !FORA.has(n); },
  });
}

// Olmira para Nuvemshop: só o que a prévia usa (sem guia, testes e ferramentas).
for (const n of ['index.html', 'loja.js', 'regras.js', 'estilo.css', 'catalogo.json', 'imagens', 'fontes']) {
  cpSync(join(fontes['olmira-nuvemshop'], n), join(DEMOS, 'olmira-nuvemshop', n), { recursive: true });
}

// Próximo Busão: já vem pronto; leva só a licença das fontes a mais.
cpSync(fontes['proximo-busao'], join(DEMOS, 'proximo-busao'), { recursive: true });

// Matiz: o _headers do projeto fica de fora (o do site já traz a CSP da demo). Sem faixa: o app ocupa a tela toda.
cpSync(fontes['matiz'], join(DEMOS, 'matiz'), { recursive: true, filter: (src) => !src.endsWith('_headers') });
{
  const f = join(DEMOS, 'matiz', 'index.html');
  writeFileSync(f, readFileSync(f, 'utf8').replace('</head>', '  <meta name="robots" content="noindex" />\n  </head>'));
}

// Apps Next.js: sem as páginas de erro do Next (o site tem a sua 404).
for (const nome of NEXT) {
  const FORA = new Set(['404', '404.html', '_not-found']);
  cpSync(fontes[nome], join(DEMOS, nome), {
    recursive: true,
    filter: (src) => !FORA.has(src.split(/[\\/]/).pop()),
  });
}

// Barro Vivo é um arquivo só: vira index.html, e o script inline vai para um arquivo,
// para a página funcionar com a política de conteúdo (CSP) sem 'unsafe-inline' em scripts.
{
  const destino = join(DEMOS, 'barro-vivo');
  mkdirSync(destino, { recursive: true });
  let html = readFileSync(join(fontes['barro-vivo'], 'barro-vivo.html'), 'utf8');
  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  if (!m) throw new Error('Barro Vivo: script inline não encontrado');
  writeFileSync(join(destino, 'reserva.js'), m[1].replace(/^\r?\n/, '').replace(/^ {2}/gm, ''));
  html = html.replace(m[0], '<script src="reserva.js"></script>');
  writeFileSync(join(destino, 'index.html'), html);
}

// Modelo de site: o endereço de exemplo vira o endereço da demo.
for (const nome of ['sol-da-vila', 'roda-livre']) {
  const f = join(DEMOS, nome, 'index.html');
  writeFileSync(f, readFileSync(f, 'utf8').replaceAll('https://www.exemplo.com.br/', `${URL_SITE}/demos/${nome}/`));
}

const FAIXA = '<div class="bt-demo" role="note"><a href="/#cases">← Bit &amp; Traço</a>'
  + '<span>Demonstração · dados fictícios</span></div>';
const CABECA = '<meta name="robots" content="noindex">\n<link rel="stylesheet" href="/demos/demo.css">\n';

function paginas(pasta) {
  return readdirSync(pasta).flatMap((n) => {
    const p = join(pasta, n);
    return statSync(p).isDirectory() ? paginas(p) : n.endsWith('.html') ? [p] : [];
  });
}

let total = 0;
// Os apps Next.js ficam de fora: o React recusaria HTML a mais ao hidratar.
for (const nome of Object.keys(fontes).filter((n) => !NEXT.includes(n) && n !== 'matiz')) {
  for (const f of paginas(join(DEMOS, nome))) {
    let html = readFileSync(f, 'utf8');
    if (!/<\/head>/i.test(html) || !/<body[^>]*>/i.test(html)) throw new Error(`Página sem <head> ou <body>: ${f}`);
    html = html.replace(/<\/head>/i, CABECA + '</head>');
    html = html.replace(/<body[^>]*>/i, (tag) => tag + '\n' + FAIXA);
    writeFileSync(f, html);
    total++;
  }
}
// O Next põe os dados da página em scripts inline. Cada um vira um arquivo na mesma posição
// (a ordem de execução se mantém), para a CSP continuar com script-src 'self', sem 'unsafe-inline'.
for (const f of NEXT.flatMap((nome) => paginas(join(DEMOS, nome)))) {
  let html = readFileSync(f, 'utf8');
  html = html.replace(/<script((?:(?!\bsrc=)[^>])*)>([\s\S]*?)<\/script>/g, (tudo, atributos, codigo) => {
    if (!codigo.trim()) return tudo;
    const nome = `inline-${createHash('sha256').update(codigo).digest('hex').slice(0, 12)}.js`;
    writeFileSync(join(dirname(f), nome), codigo);
    return `<script${atributos} src="${nome}"></script>`;
  });
  if (/<script(?![^>]*\bsrc=)[^>]*>\s*\S/.test(html)) throw new Error(`Next: sobrou script inline em ${f}`);
  writeFileSync(f, html);
}

// O Next 16 exporta alguns dados de pré-carregamento em pastas (__next.referencia/__PAGE__.txt), mas o
// roteador os pede com o nome achatado (__next.referencia.__PAGE__.txt). Cria a cópia com o nome pedido.
NEXT.forEach((nome) => (function achatar(pasta) {
  for (const n of readdirSync(pasta)) {
    const p = join(pasta, n);
    if (!statSync(p).isDirectory()) continue;
    if (n.startsWith('__next.')) {
      // Páginas aninhadas vêm em subpastas: __next.a/b/__PAGE__.txt vira __next.a.b.__PAGE__.txt.
      for (const arq of readdirSync(p, { recursive: true })) {
        if (statSync(join(p, arq)).isFile()) cpSync(join(p, arq), join(pasta, `${n}.${arq.replaceAll(sep, '.')}`));
      }
    } else achatar(p);
  }
})(join(DEMOS, nome)));

console.log(`Demos prontas em ${DEMOS} (${total} páginas).`);
