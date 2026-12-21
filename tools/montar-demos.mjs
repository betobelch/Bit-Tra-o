// Copia as demos dos projetos para a pasta demos/ do site e prepara cada página:
// faixa "Demonstração" no topo, fora do Google (noindex) e sem scripts inline.
// Uso, dentro da pasta Bit-Tra-o:  node tools/montar-demos.mjs
// Espera as pastas dos projetos ao lado do site (em Projetos_Claude).
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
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
  // Coleta é Next.js: a versão estática sai de `npm run exportar:demo` dentro do projeto.
  'coleta': join(BASE, 'Projetos/coleta/apps/web/out'),
};
for (const [nome, pasta] of Object.entries(fontes)) {
  if (!existsSync(pasta)) {
    const dica = nome === 'coleta' ? ' (rode `npm run exportar:demo` em Projetos/coleta)' : '';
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

// Coleta: sem as páginas de erro do Next (o site tem a sua 404).
{
  const FORA = new Set(['404', '404.html', '_not-found']);
  cpSync(fontes['coleta'], join(DEMOS, 'coleta'), {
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
// Coleta fica de fora: é um app React, que recusaria HTML a mais ao hidratar. A faixa e o noindex
// já vêm da versão estática dele (COLETA_ESTATICO=1).
for (const nome of Object.keys(fontes).filter((n) => n !== 'coleta')) {
  for (const f of paginas(join(DEMOS, nome))) {
    let html = readFileSync(f, 'utf8');
    if (!/<\/head>/i.test(html) || !/<body[^>]*>/i.test(html)) throw new Error(`Página sem <head> ou <body>: ${f}`);
    html = html.replace(/<\/head>/i, CABECA + '</head>');
    html = html.replace(/<body[^>]*>/i, (tag) => tag + '\n' + FAIXA);
    writeFileSync(f, html);
    total++;
  }
}
// Coleta: o Next põe os dados da página em scripts inline. Cada um vira um arquivo na mesma posição
// (a ordem de execução se mantém), para a CSP continuar com script-src 'self', sem 'unsafe-inline'.
for (const f of paginas(join(DEMOS, 'coleta'))) {
  let html = readFileSync(f, 'utf8');
  html = html.replace(/<script((?:(?!\bsrc=)[^>])*)>([\s\S]*?)<\/script>/g, (tudo, atributos, codigo) => {
    if (!codigo.trim()) return tudo;
    const nome = `inline-${createHash('sha256').update(codigo).digest('hex').slice(0, 12)}.js`;
    writeFileSync(join(dirname(f), nome), codigo);
    return `<script${atributos} src="${nome}"></script>`;
  });
  if (/<script(?![^>]*\bsrc=)[^>]*>\s*\S/.test(html)) throw new Error(`Coleta: sobrou script inline em ${f}`);
  writeFileSync(f, html);
}

// Coleta: o Next 16 exporta alguns dados de pré-carregamento em pastas (__next.referencia/__PAGE__.txt), mas o
// roteador os pede com o nome achatado (__next.referencia.__PAGE__.txt). Cria a cópia com o nome pedido.
(function achatar(pasta) {
  for (const n of readdirSync(pasta)) {
    const p = join(pasta, n);
    if (!statSync(p).isDirectory()) continue;
    if (n.startsWith('__next.')) {
      for (const arq of readdirSync(p)) {
        if (statSync(join(p, arq)).isFile()) cpSync(join(p, arq), join(pasta, `${n}.${arq}`));
      }
    }
    achatar(p);
  }
})(join(DEMOS, 'coleta'));

console.log(`Demos prontas em ${DEMOS} (${total} páginas).`);
