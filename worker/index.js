// Worker do site Bit & Traço: entrega os arquivos do site e conta as visitas.
//
// Contagem: uma visita por pessoa (IP) por dia, sem guardar o IP. O IP vira um
// código com um sal aleatório que só vale no dia e é apagado depois (ver
// worker/schema.sql). Robôs, prévias de link e as suas próprias visitas (depois
// de abrir o painel neste navegador) não contam.
//
// Painel privado: /painel-visitas, com a senha do secret SENHA_PAINEL
// (npx wrangler secret put SENHA_PAINEL). O usuário pedido no login pode ser qualquer um.

const PAINEL = '/painel-visitas';
const COOKIE_DONO = 'bt_dono=1';
const FUSO = 'America/Sao_Paulo';
const ROBOS =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|discord|slack|skype|curl|wget|python|go-http|java\/|okhttp|axios|node-fetch|headless|lighthouse|pingdom|uptime|monitor|scan/i;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === PAINEL || url.pathname === `${PAINEL}/`) {
      return painel(request, env);
    }
    const resposta = await env.ASSETS.fetch(request);
    if (env.DB && deveContar(request, resposta, url)) {
      ctx.waitUntil(
        registrar(request, env, url).catch((erro) => console.error('contador:', erro)),
      );
    }
    return resposta;
  },
};

// ---------------------------------------------------------------------------
// Contagem
// ---------------------------------------------------------------------------

function ehPagina(caminho) {
  const ultimo = caminho.split('/').pop();
  return caminho.endsWith('/') || ultimo.endsWith('.html') || !ultimo.includes('.');
}

export function deveContar(request, resposta, url) {
  if (request.method !== 'GET') return false;
  if (resposta.status !== 200 && resposta.status !== 304) return false;
  if (!ehPagina(url.pathname)) return false;
  const destino = request.headers.get('sec-fetch-dest');
  if (destino && destino !== 'document') return false;
  const agente = request.headers.get('user-agent') || '';
  if (!agente || ROBOS.test(agente)) return false;
  if ((request.headers.get('cookie') || '').includes(COOKIE_DONO)) return false;
  return true;
}

export function diaNoBrasil(data = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: FUSO }).format(data); // AAAA-MM-DD
}

export function caminhoLimpo(caminho) {
  let c = caminho.replace(/index\.html$/, '').replace(/\.html$/, '');
  if (!c.startsWith('/')) c = `/${c}`;
  return c.slice(0, 200);
}

export function origemExterna(referer, meuHost) {
  if (!referer) return '';
  try {
    const host = new URL(referer).hostname.toLowerCase();
    if (!host || host === meuHost) return '';
    return host.replace(/^(www|m|l|lm|mobile)\./, '').slice(0, 100);
  } catch {
    return '';
  }
}

async function sha256(texto) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function salDoDia(db, dia) {
  const novo = [...crypto.getRandomValues(new Uint8Array(16))]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  await db.prepare('INSERT OR IGNORE INTO sais (dia, valor) VALUES (?, ?)').bind(dia, novo).run();
  const linha = await db.prepare('SELECT valor FROM sais WHERE dia = ?').bind(dia).first();
  return linha.valor;
}

async function registrar(request, env, url) {
  const dia = diaNoBrasil();
  const ip = request.headers.get('cf-connecting-ip') || '';
  const sal = await salDoDia(env.DB, dia);
  const visitante = (await sha256(`${sal}|${ip}`)).slice(0, 16);
  const caminho = caminhoLimpo(url.pathname);
  await env.DB.batch([
    env.DB.prepare(
      'INSERT OR IGNORE INTO visitantes (dia, visitante, pais, origem, pagina) VALUES (?, ?, ?, ?, ?)',
    ).bind(
      dia,
      visitante,
      String(request.cf?.country || '').slice(0, 2),
      origemExterna(request.headers.get('referer'), url.hostname),
      caminho,
    ),
    env.DB.prepare(
      'INSERT INTO paginas (dia, caminho, vistas) VALUES (?, ?, 1) ' +
        'ON CONFLICT (dia, caminho) DO UPDATE SET vistas = vistas + 1',
    ).bind(dia, caminho),
    env.DB.prepare('DELETE FROM sais WHERE dia <> ?').bind(dia), // sal de ontem some
  ]);
}

// ---------------------------------------------------------------------------
// Painel privado
// ---------------------------------------------------------------------------

const CABECALHOS_PAINEL = {
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  'Content-Security-Policy':
    "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

async function senhaConfere(request, senha) {
  const auth = request.headers.get('authorization') || '';
  if (!auth.startsWith('Basic ')) return false;
  let informada = '';
  try {
    const texto = new TextDecoder().decode(
      Uint8Array.from(atob(auth.slice(6)), (c) => c.charCodeAt(0)),
    );
    informada = texto.slice(texto.indexOf(':') + 1);
  } catch {
    return false;
  }
  // Compara os resumos com tempo constante (não vaza o tamanho nem o conteúdo da senha).
  const [a, b] = await Promise.all(
    [informada, senha].map((t) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))),
  );
  return crypto.subtle.timingSafeEqual(a, b);
}

async function painel(request, env) {
  if (!env.SENHA_PAINEL) {
    return new Response('Painel desligado: falta o secret SENHA_PAINEL.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }
  if (!(await senhaConfere(request, env.SENHA_PAINEL))) {
    return new Response('Senha necessária.', {
      status: 401,
      headers: {
        'WWW-Authenticate': 'Basic realm="Visitas Bit & Traco", charset="UTF-8"',
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  }
  const html = env.DB ? await montarPainel(env.DB) : '<p>Banco DB não configurado.</p>';
  return new Response(html, {
    headers: {
      ...CABECALHOS_PAINEL,
      // Daqui em diante as visitas deste navegador não contam.
      'Set-Cookie': `${COOKIE_DONO}; Max-Age=31536000; Path=/; Secure; HttpOnly; SameSite=Lax`,
    },
  });
}

const esc = (t) =>
  String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const num = (n) => Number(n || 0).toLocaleString('pt-BR');
const dataBr = (iso) => iso.split('-').reverse().join('/');

function diasAtras(n) {
  const d = new Date(Date.now() - n * 86_400_000);
  return diaNoBrasil(d);
}

async function montarPainel(db) {
  const hoje = diaNoBrasil();
  const d7 = diasAtras(6);
  const d30 = diasAtras(29);
  const soma = (desde) =>
    db
      .prepare(
        'SELECT (SELECT COUNT(*) FROM visitantes WHERE dia >= ?1) AS pessoas, ' +
          '(SELECT COALESCE(SUM(vistas), 0) FROM paginas WHERE dia >= ?1) AS vistas',
      )
      .bind(desde);
  const [rHoje, r7, r30, rTotal, rDias, rPaginas, rPaises, rOrigens] = await db.batch([
    soma(hoje),
    soma(d7),
    soma(d30),
    soma('0000-00-00'),
    db
      .prepare(
        'SELECT d.dia, d.pessoas, COALESCE(p.vistas, 0) AS vistas FROM ' +
          '(SELECT dia, COUNT(*) AS pessoas FROM visitantes WHERE dia >= ? GROUP BY dia) d ' +
          'LEFT JOIN (SELECT dia, SUM(vistas) AS vistas FROM paginas GROUP BY dia) p ON p.dia = d.dia ' +
          'ORDER BY d.dia DESC',
      )
      .bind(d30),
    db
      .prepare(
        'SELECT caminho, SUM(vistas) AS n FROM paginas WHERE dia >= ? GROUP BY caminho ORDER BY n DESC LIMIT 15',
      )
      .bind(d30),
    db
      .prepare(
        "SELECT CASE pais WHEN '' THEN '?' ELSE pais END AS nome, COUNT(*) AS n FROM visitantes " +
          'WHERE dia >= ? GROUP BY nome ORDER BY n DESC LIMIT 10',
      )
      .bind(d30),
    db
      .prepare(
        "SELECT CASE origem WHEN '' THEN 'direto / sem origem' ELSE origem END AS nome, COUNT(*) AS n " +
          'FROM visitantes WHERE dia >= ? GROUP BY nome ORDER BY n DESC LIMIT 10',
      )
      .bind(d30),
  ]);
  const linha = (r) => r.results[0] || { pessoas: 0, vistas: 0 };
  const dias = rDias.results;
  const maior = Math.max(1, ...dias.map((d) => d.pessoas));

  const cartao = (titulo, r) => `
    <div class="cartao"><h2>${titulo}</h2>
      <p class="grande">${num(r.pessoas)}</p><p>visitas · ${num(r.vistas)} páginas vistas</p></div>`;
  const lista = (titulo, itens) => `
    <section><h2>${titulo}</h2>${
      itens.length
        ? `<table>${itens
            .map((i) => `<tr><td>${esc(i.nome ?? i.caminho)}</td><td class="n">${num(i.n)}</td></tr>`)
            .join('')}</table>`
        : '<p class="vazio">Nada ainda.</p>'
    }</section>`;

  return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>Visitas · Bit &amp; Traço</title>
<style>
  :root { color-scheme: light dark; --borda: #8884; --fraco: #8889; --barra: #3b82f6; }
  body { font: 15px/1.5 system-ui, sans-serif; max-width: 960px; margin: 0 auto; padding: 24px 16px; }
  h1 { font-size: 22px; margin: 0 0 4px; } h2 { font-size: 14px; margin: 0 0 8px; color: var(--fraco); font-weight: 600; }
  .sub, .vazio, .nota { color: var(--fraco); font-size: 13px; }
  .cartoes { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin: 20px 0; }
  .cartao, section { border: 1px solid var(--borda); border-radius: 12px; padding: 14px 16px; }
  .cartao p { margin: 0; } .grande { font-size: 28px; font-weight: 700; }
  .grade { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px; margin-bottom: 12px; }
  table { width: 100%; border-collapse: collapse; font-size: 14px; }
  td, th { padding: 5px 4px; border-bottom: 1px solid var(--borda); text-align: left; word-break: break-all; }
  .n { text-align: right; white-space: nowrap; width: 1%; }
  .barra { height: 8px; background: var(--barra); border-radius: 4px; min-width: 2px; }
</style></head><body>
<h1>Visitas do site</h1>
<p class="sub">Atualizado em ${dataBr(hoje)}. Suas visitas neste navegador não entram na conta.</p>
<div class="cartoes">
  ${cartao('Hoje', linha(rHoje))}${cartao('Últimos 7 dias', linha(r7))}
  ${cartao('Últimos 30 dias', linha(r30))}${cartao('Desde o início', linha(rTotal))}
</div>
<section style="margin-bottom:12px"><h2>Por dia (30 dias)</h2>${
    dias.length
      ? `<table><tr><th>Dia</th><th class="n">Visitas</th><th class="n">Páginas</th><th style="width:40%"></th></tr>${dias
          .map(
            (d) =>
              `<tr><td>${esc(dataBr(d.dia))}</td><td class="n">${num(d.pessoas)}</td><td class="n">${num(
                d.vistas,
              )}</td><td><div class="barra" style="width:${Math.round((d.pessoas / maior) * 100)}%"></div></td></tr>`,
          )
          .join('')}</table>`
      : '<p class="vazio">Nenhuma visita ainda.</p>'
  }</section>
<div class="grade">
  ${lista('Páginas mais vistas (30 dias)', rPaginas.results)}
  ${lista('De onde vieram (30 dias)', rOrigens.results)}
  ${lista('Países (30 dias)', rPaises.results)}
</div>
<p class="nota">"Visitas" = pessoas diferentes em cada dia, identificadas pelo IP sem guardá-lo: o IP vira um código que muda todo dia.
Quem volta em outro dia conta de novo. Robôs e prévias de link (WhatsApp, redes sociais) não contam.</p>
</body></html>`;
}
