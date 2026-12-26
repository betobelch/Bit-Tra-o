// Monta as páginas do site: junta o cabeçalho e o rodapé (paginas/_base.html) com o conteúdo de cada página.
// Edite sempre em paginas/ e rode, dentro da pasta Bit-Tra-o:  node tools/montar-paginas.mjs
// Com --conferir, só avisa se alguma página publicada está diferente da fonte (não grava nada).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = join(dirname(fileURLToPath(import.meta.url)), '..');
const URL_SITE = 'https://any.bittracos.workers.dev';

// chave: nome usado no i18n.js (meta.<chave>.title e meta.<chave>.desc); a página inicial usa meta.title e meta.desc.
// Ao criar ou renomear uma página, atualize também sitemap.xml, o menu em paginas/_base.html e as traduções.
const PAGINAS = [
  { fonte: 'inicio', caminho: '/', titulo: 'Bit & Traço — desenvolvimento web e software',
    descricao: 'Roberto Belchior, desenvolvedor web em São Paulo. Sites a partir de R$ 450, lojas virtuais e sistemas, do primeiro rascunho ao ar.' },
  { fonte: 'projetos', caminho: '/projetos/', titulo: 'Projetos — Bit & Traço',
    descricao: 'Veja 20 sites, lojas virtuais e sistemas criados por Roberto Belchior. A maioria tem uma versão que você abre e testa no navegador.' },
  { fonte: 'precos', caminho: '/precos/', titulo: 'Preços e prazos — Bit & Traço',
    descricao: 'Site a partir de R$ 450, loja virtual a partir de R$ 1.250 e sistema a partir de R$ 2.100. Veja prazos, formas de pagamento e perguntas frequentes.' },
  { fonte: 'sobre', caminho: '/sobre/', titulo: 'Sobre mim — Bit & Traço',
    descricao: 'Roberto Belchior, desenvolvedor web e software em São Paulo. Conheça as quatro etapas de um projeto, da conversa à entrega.' },
  { fonte: 'contato', caminho: '/contato/', titulo: 'Contato — Bit & Traço',
    descricao: 'Conte o que você precisa para o seu site, loja ou sistema, pelo formulário, por e-mail ou pelo WhatsApp.' },
];

const ler = (arq) => readFileSync(arq, 'utf8').replaceAll('\r\n', '\n');
const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
const base = ler(join(SITE, 'paginas/_base.html'));
const chamada = ler(join(SITE, 'paginas/_chamada.html')).trimEnd();
const conferir = process.argv.includes('--conferir');
const diferentes = [];

for (const p of PAGINAS) {
  const chave = p.fonte === 'inicio' ? 'meta' : `meta.${p.fonte}`;
  const valores = {
    titulo: esc(p.titulo), descricao: esc(p.descricao), chave, url: URL_SITE + p.caminho, site: URL_SITE,
    conteudo: ler(join(SITE, `paginas/${p.fonte}.html`)).trimEnd().replace('{{chamada}}', () => chamada),
  };
  let html = base.replace(/\{\{(\w+)\}\}/g, (_, nome) => {
    if (!(nome in valores)) throw new Error(`Campo desconhecido em _base.html: ${nome}`);
    return valores[nome];
  });
  // marca no menu a página atual
  html = html.replace(`<a href="${p.caminho}" data-i18n="nav.`, `<a href="${p.caminho}" aria-current="page" data-i18n="nav.`);
  // na página de preços, a chamada do fim leva aos projetos, e não a ela mesma
  if (p.fonte === 'precos') html = html.replace('href="/precos/" data-i18n="cta.prices">Ver preços e prazos', 'href="/projetos/" data-i18n="hero.cta1">Ver projetos');
  if (html.includes('{{')) throw new Error(`Sobrou campo sem preencher em ${p.fonte}`);
  const destino = join(SITE, p.caminho, 'index.html');
  if (conferir) {
    if (!existsSync(destino) || ler(destino) !== html) diferentes.push(p.caminho);
  } else {
    mkdirSync(dirname(destino), { recursive: true });
    writeFileSync(destino, html);
  }
}
if (diferentes.length) {
  console.error(`Desatualizadas: ${diferentes.join(', ')}. Rode node tools/montar-paginas.mjs`);
  process.exit(1);
}
console.log(conferir ? 'Páginas em dia com paginas/.' : `${PAGINAS.length} páginas montadas.`);
