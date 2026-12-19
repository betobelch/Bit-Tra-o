// Copia as demos dos projetos para a pasta demos/ do site e prepara cada página:
// faixa "Demonstração" no topo, fora do Google (noindex) e sem scripts inline.
// Uso, dentro da pasta Bit-Tra-o:  node tools/montar-demos.mjs
// Espera as pastas dos projetos ao lado do site (em Projetos_Claude).
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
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
};
for (const [nome, pasta] of Object.entries(fontes)) {
  if (!existsSync(pasta)) throw new Error(`Não achei a pasta de ${nome}: ${pasta}`);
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
for (const nome of Object.keys(fontes)) {
  for (const f of paginas(join(DEMOS, nome))) {
    let html = readFileSync(f, 'utf8');
    if (!/<\/head>/i.test(html) || !/<body[^>]*>/i.test(html)) throw new Error(`Página sem <head> ou <body>: ${f}`);
    html = html.replace(/<\/head>/i, CABECA + '</head>');
    html = html.replace(/<body[^>]*>/i, (tag) => tag + '\n' + FAIXA);
    writeFileSync(f, html);
    total++;
  }
}
console.log(`Demos prontas em ${DEMOS} (${total} páginas).`);
