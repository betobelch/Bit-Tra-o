import { CUPONS, PROMO, calcular, filtrar, frete } from './regras.js';

const $ = (s, r = document) => r.querySelector(s);
const PRODUTOS = await (await fetch('catalogo.json')).json();
const CATEGORIAS = [...new Set(PRODUTOS.map((p) => p.categoria))];
const FAIXAS = { ate150: ['Até R$ 150', 0, 150.01], ate500: ['De R$ 150 a R$ 500', 150.01, 500.01], acima: ['Acima de R$ 500', 500.01, Infinity] };
const CHAVE = 'olmira-nuvemshop';
const rs = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const slug = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
const foto = (p, i = 0) => `imagens/produtos/${p.fotos[i]}.jpg`;
const avisar = (t) => { $('#status').textContent = t; };
// Todo texto que vem de quem visita (cupom e CEP) passa por aqui antes de entrar no HTML.
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

let estado = { itens: [], cupom: '', cep: '', entrega: 'economico' };
try {
  const salvo = JSON.parse(localStorage.getItem(CHAVE));
  if (Array.isArray(salvo?.itens)) {
    const itens = salvo.itens.filter((i) => PRODUTOS.find((p) => p.sku === i.sku)?.opcoes[i.op] && i.qtd > 0 && i.qtd < 10);
    estado = { itens, cupom: String(salvo.cupom ?? ''), cep: String(salvo.cep ?? ''), entrega: salvo.entrega === 'expresso' ? 'expresso' : 'economico' };
  }
} catch { /* sem armazenamento: o carrinho vale só nesta visita */ }
const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(estado)); } catch { /* idem */ } };

const cartao = (p) => `<li><a href="#/produto/${slug(p.nome)}"><img src="${foto(p)}" width="1200" height="1500" alt="" loading="lazy"><h3>${p.nome}</h3><p>A partir de ${rs(p.opcoes[0][1])}</p></a></li>`;
const grade = (l) => `<ul class="grade">${l.map(cartao).join('')}</ul>`;
const opcaoSelect = (v, t, atual) => `<option value="${v}"${v === atual ? ' selected' : ''}>${t}</option>`;

function inicio() {
  return `<section class="banner"><picture><source media="(max-width: 760px)" srcset="imagens/banners/principal-celular.jpg" width="1080" height="1350"><img src="imagens/banners/principal-computador.jpg" width="1920" height="800" alt="Os seis produtos da Olmira, em frascos cor de pêssego e creme com tampas de cobre."></picture>
  <div><h1>A pele, hora a hora.</h1><p>Cuidados que acompanham a luz do dia, da primeira água ao silêncio da noite.</p><a class="botao cheio" href="#/catalogo">Ver o catálogo</a></div></section>
  <section class="secao"><div class="cabeca-lista"><h2>Os seis cuidados</h2><a href="#/catalogo">Ver tudo</a></div>${grade(PRODUTOS.filter((p) => !p.sub))}</section>
  <section class="secao promo"><h2>Leve 3, pague 2</h2><p>Junte três unidades de Alba, Orvalho ou Zênite e a mais barata sai de graça. O desconto entra sozinho no carrinho.</p></section>
  <section class="secao"><div class="cabeca-lista"><h2>Kits</h2><a href="#/catalogo/kits">Ver os kits</a></div>${grade(PRODUTOS.filter((p) => p.sub).slice(0, 4))}</section>`;
}

function catalogo(cat) {
  const categoria = CATEGORIAS.find((c) => slug(c) === cat) ?? '';
  const f = { categoria, sub: '', faixa: '', opcao: '', ordem: '' };
  const desenhar = () => {
    const base = PRODUTOS.filter((p) => !f.categoria || p.categoria === f.categoria);
    const subs = [...new Set(base.map((p) => p.sub).filter(Boolean))];
    const ops = [...new Set(base.flatMap((p) => p.opcoes.map((o) => o[0])))].sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }));
    $('#sub').innerHTML = opcaoSelect('', 'Todas', f.sub) + subs.map((s) => opcaoSelect(s, s, f.sub)).join('');
    $('#sub').closest('label').hidden = !f.categoria || !subs.length;
    $('#opcao').innerHTML = opcaoSelect('', 'Todas', f.opcao) + ops.map((o) => opcaoSelect(o, o, f.opcao)).join('');
    const lista = filtrar(PRODUTOS, { ...f, faixa: FAIXAS[f.faixa]?.slice(1) });
    $('#total').textContent = lista.length === 1 ? '1 produto' : `${lista.length} produtos`;
    $('#lista').innerHTML = lista.length ? grade(lista) : '<p>Nenhum produto com esses filtros. Tente outra faixa de preço ou variação.</p>';
  };
  $('main').innerHTML = `<section class="secao"><h1>${categoria || 'Catálogo'}</h1><div class="catalogo"><form class="filtros" aria-label="Filtros">
    <label>Categoria<select id="categoria">${opcaoSelect('', 'Todas', categoria)}${CATEGORIAS.map((c) => opcaoSelect(c, c, categoria)).join('')}</select></label>
    <label>Subcategoria<select id="sub"></select></label>
    <label>Preço<select id="faixa">${opcaoSelect('', 'Todos', '')}${Object.entries(FAIXAS).map(([k, v]) => opcaoSelect(k, v[0], '')).join('')}</select></label>
    <label>Variação<select id="opcao"></select></label>
    <label>Ordenar por<select id="ordem">${opcaoSelect('', 'Destaques', '')}${opcaoSelect('menor', 'Menor preço', '')}${opcaoSelect('maior', 'Maior preço', '')}${opcaoSelect('nome', 'Nome', '')}</select></label>
    </form><div><p id="total" role="status" class="nota"></p><div id="lista"></div></div></div></section>`;
  $('.filtros').addEventListener('submit', (e) => e.preventDefault());
  $('.filtros').addEventListener('change', (e) => {
    f[e.target.id] = e.target.value;
    if (e.target.id === 'categoria') { f.sub = ''; f.opcao = ''; $('h1').textContent = f.categoria || 'Catálogo'; }
    desenhar();
  });
  desenhar();
}

const prazo = (d) => (d === 1 ? '1 dia útil' : `${d} dias úteis`);
const tabelaFrete = (r) => `<p>${r.nome}<br>Econômico: ${rs(r.economico[0])}, ${prazo(r.economico[1])}<br>Expresso: ${rs(r.expresso[0])}, ${prazo(r.expresso[1])}</p>`;

function produto(p) {
  let op = p.opcoes.length - 1;
  const soma = p.itens?.reduce((s, k) => s + PRODUTOS.find((x) => x.sku === k).opcoes.at(-1)[1], 0);
  $('main').innerHTML = `<section class="secao"><p class="migalha"><a href="#/catalogo">Catálogo</a> / <a href="#/catalogo/${slug(p.categoria)}">${p.categoria}</a></p><div class="produto">
    <div class="fotos"><img id="foto" src="${foto(p)}" width="1200" height="1500" alt="${p.nome}">${p.fotos.length > 1 ? `<div class="miniaturas">${p.fotos.map((_, i) => `<button type="button" data-foto="${i}" aria-pressed="${!i}" aria-label="Foto ${i + 1} de ${p.fotos.length}"><img src="${foto(p, i)}" width="1200" height="1500" alt=""></button>`).join('')}</div>` : ''}</div>
    <div><h1>${p.nome}</h1><p class="preco" id="preco" aria-live="polite"></p>
      <fieldset><legend>${p.variacao}</legend><div class="opcoes">${p.opcoes.map(([n], i) => `<label><input type="radio" name="op" value="${i}"${i === op ? ' checked' : ''}>${n}</label>`).join('')}</div></fieldset>
      <div class="acoes"><button type="button" class="botao cheio" id="adicionar">Adicionar ao carrinho</button><button type="button" class="botao" data-zap="${p.nome}">Tirar dúvida no WhatsApp</button></div>
      ${PROMO.includes(p.sku) ? '<p>Participa do leve 3, pague 2.</p>' : ''}
      <div class="bloco"><p>${p.texto}</p>${p.uso ? `<p><strong>Como usar.</strong> ${p.uso}</p>` : ''}${soma ? `<p>Comprados separados, os itens somam ${rs(soma)}.</p>` : ''}</div>
      <form class="bloco" id="frete"><div class="linha-form"><label>Calcular frete com o CEP<input id="cep" inputmode="numeric" autocomplete="off" maxlength="9" placeholder="01310-100" value="${esc(estado.cep)}"></label><button class="botao">Calcular</button></div><div id="resultado-frete" role="status"></div></form>
    </div></div></section>`;
  const preco = () => { $('#preco').textContent = rs(p.opcoes[op][1]); }; preco();
  $('.opcoes').addEventListener('change', (e) => { op = +e.target.value; preco(); });
  $('.miniaturas')?.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    $('#foto').src = foto(p, +b.dataset.foto);
    document.querySelectorAll('.miniaturas button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  });
  $('#adicionar').addEventListener('click', () => {
    const i = estado.itens.find((x) => x.sku === p.sku && x.op === op);
    if (i) i.qtd = Math.min(9, i.qtd + 1); else estado.itens.push({ sku: p.sku, op, qtd: 1 });
    atualizar(); $('#carrinho').showModal(); avisar(`${p.nome} no carrinho`);
  });
  $('#frete').addEventListener('submit', (e) => {
    e.preventDefault();
    const r = frete($('#cep').value);
    if (r) { estado.cep = $('#cep').value; atualizar(); }
    $('#resultado-frete').innerHTML = r ? tabelaFrete(r) + '<p class="nota">Valores simulados.</p>' : '<p class="erro">Digite os 8 números do CEP.</p>';
  });
}

const sobre = () => `<section class="secao"><h1>Sobre a Olmira</h1><br>
  <p>A Olmira é uma marca fictícia, criada pela Bit &amp; Traço para mostrar como funciona uma loja virtual.</p>
  <p>Esta página é uma prévia: tem o catálogo, os cupons, a promoção e os textos preparados para uma loja no plano gratuito da Nuvemshop. Ela não é a loja publicada na plataforma, e a aparência final pode mudar.</p>
  <p>Você pode filtrar os produtos, escolher variações, calcular o frete e testar os cupons. Os produtos não existem, nenhum pagamento é processado e nenhum pedido será entregue. O carrinho fica guardado só no seu navegador.</p>
  <p>As imagens foram criadas em computador para esta demonstração. Nuvemshop é marca de sua proprietária, sem vínculo com este projeto.</p>
  <h2>Cupons para testar</h2><br><ul>${Object.entries(CUPONS).map(([k, c]) => `<li><strong>${k}</strong>: ${c.texto}</li>`).join('')}</ul></section>`;

function atualizar() {
  salvar();
  $('#contador').textContent = estado.itens.reduce((s, i) => s + i.qtd, 0);
  const linhas = estado.itens.map((i) => ({ ...i, p: PRODUTOS.find((p) => p.sku === i.sku) }));
  const regiao = frete(estado.cep);
  const c = calcular(linhas.map((l) => ({ sku: l.sku, preco: l.p.opcoes[l.op][1], qtd: l.qtd })), estado.cupom, regiao, estado.entrega);
  if (!linhas.length) { $('#itens').innerHTML = '<p>Seu carrinho está vazio.</p><a class="botao" href="#/catalogo" data-fechar>Ver o catálogo</a>'; return; }
  const conta = (n, v, cl = '') => `<div class="${cl}"><dt>${n}</dt><dd>${v}</dd></div>`;
  const cupomOk = estado.cupom && !c.erro;
  $('#itens').innerHTML = linhas.map((l, i) => `<div class="item"><img src="${foto(l.p)}" width="1200" height="1500" alt=""><div><p>${l.p.nome}</p><p class="nota">${l.p.opcoes[l.op][0]}</p>
      <div class="qtd"><button type="button" data-qtd="-1" data-i="${i}" aria-label="${l.qtd === 1 ? 'Remover' : 'Diminuir'} ${l.p.nome}">−</button><span>${l.qtd}</span><button type="button" data-qtd="1" data-i="${i}" aria-label="Aumentar ${l.p.nome}"${l.qtd > 8 ? ' disabled' : ''}>+</button></div></div><p>${rs(l.p.opcoes[l.op][1] * l.qtd)}</p></div>`).join('')
    + `<form class="bloco" id="form-cupom"><div class="linha-form"><label>Cupom<input id="cupom" autocomplete="off" maxlength="20" value="${esc(estado.cupom)}"></label><button class="botao">Aplicar</button></div>
      ${c.erro ? `<p class="erro" role="alert">${c.erro}</p>` : ''}${cupomOk ? `<p>Cupom aplicado: ${CUPONS[estado.cupom].texto}.</p>` : ''}<p class="nota">Para testar: ${Object.keys(CUPONS).join(', ')}</p></form>
      <form class="bloco" id="form-cep"><div class="linha-form"><label>CEP<input id="cep-carrinho" inputmode="numeric" autocomplete="off" maxlength="9" placeholder="01310-100" value="${esc(estado.cep)}"></label><button class="botao">Calcular</button></div>
      ${estado.cep && !regiao ? '<p class="erro" role="alert">Digite os 8 números do CEP.</p>' : ''}
      ${regiao ? `<label>Entrega<select id="entrega">${['economico', 'expresso'].map((k) => opcaoSelect(k, `${k === 'expresso' ? 'Expresso' : 'Econômico'}, ${prazo(regiao[k][1])}`, estado.entrega)).join('')}</select></label>` : ''}</form>
      <dl class="contas">${conta('Produtos', rs(c.subtotal))}${c.promo ? conta('Leve 3, pague 2', `− ${rs(c.promo)}`) : ''}${c.desconto ? conta(`Cupom ${esc(estado.cupom)}`, `− ${rs(c.desconto)}`) : ''}${conta('Frete', c.envio === null ? 'Informe o CEP' : c.envio ? rs(c.envio) : 'Grátis')}${conta('Total', rs(c.total), 'total')}</dl>
      <button type="button" class="botao cheio" id="finalizar">Finalizar compra</button>`;
}

function mensagem(titulo, html) { $('#titulo-mensagem').textContent = titulo; $('#texto-mensagem').innerHTML = html; $('#mensagem').showModal(); }

document.addEventListener('click', (e) => {
  const z = e.target.closest('[data-zap]');
  if (z) mensagem('Dúvida pelo WhatsApp', `<p>Na loja publicada, este botão abre o WhatsApp da loja com a mensagem pronta:</p><blockquote>${z.dataset.zap ? `Olá! Vi o produto ${z.dataset.zap} na loja e tenho uma dúvida.` : 'Olá! Vi um produto na loja e tenho uma dúvida.'}</blockquote><p class="nota">Nesta demonstração, nenhuma conversa é aberta.</p>`);
  const q = e.target.closest('[data-qtd]');
  if (q) {
    const i = +q.dataset.i, d = +q.dataset.qtd;
    estado.itens[i].qtd += d; if (!estado.itens[i].qtd) estado.itens.splice(i, 1);
    atualizar(); (document.querySelector(`[data-i="${i}"][data-qtd="${d}"]:not(:disabled)`) ?? $('#carrinho [data-fechar]')).focus();
  }
  if (e.target.id === 'finalizar') mensagem('A demonstração termina aqui', '<p>Em uma loja real, o próximo passo é o pagamento. Aqui nenhum pedido é criado e nenhum dado é enviado.</p><a class="botao cheio" href="https://any.bittracos.workers.dev/contato/">Quero uma loja assim</a>');
  if (e.target.closest('[data-fechar]')) e.target.closest('dialog')?.close();
});
$('#abrir-carrinho').addEventListener('click', () => $('#carrinho').showModal());
$('#carrinho').addEventListener('submit', (e) => {
  e.preventDefault();
  const id = e.target.id === 'form-cupom' ? '#cupom' : '#cep-carrinho';
  if (id === '#cupom') estado.cupom = $(id).value.trim().toUpperCase(); else estado.cep = $(id).value.trim();
  atualizar(); $(id)?.focus();
});
$('#carrinho').addEventListener('change', (e) => { if (e.target.id === 'entrega') { estado.entrega = e.target.value; atualizar(); $('#entrega').focus(); } });

let primeira = true;
function rota() {
  const [, pagina = '', id = ''] = location.hash.split('/');
  const p = pagina === 'produto' && PRODUTOS.find((x) => slug(x.nome) === id);
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  if (p) produto(p);
  else if (pagina === 'catalogo') catalogo(id);
  else $('main').innerHTML = pagina === 'sobre' ? sobre() : inicio();
  document.title = p ? `${p.nome} | Olmira` : 'Olmira: prévia de loja virtual';
  if (!primeira) { scrollTo(0, 0); $('main').focus({ preventScroll: true }); }
  primeira = false;
}
// Links como "#conteudo" (pular para o conteúdo) não trocam de página.
addEventListener('hashchange', () => { if (!location.hash || location.hash.startsWith('#/')) rota(); });
atualizar(); rota();
