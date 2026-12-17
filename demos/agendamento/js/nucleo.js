// Funções comuns a todas as páginas: carregar o config.json, aplicar o tema,
// montar cabeçalho e rodapé e utilitários de formatação.

import { DIAS_DA_SEMANA, NOMES_DIAS } from './agenda.js';

/** Cria um elemento DOM com atributos e filhos (texto sempre via textContent). */
export function h(tag, atributos = {}, ...filhos) {
  const el = document.createElement(tag);
  for (const [chave, valor] of Object.entries(atributos || {})) {
    if (valor === false || valor === null || valor === undefined) continue;
    if (chave === 'class') el.className = valor;
    else if (chave === 'text') el.textContent = valor;
    else if (chave.startsWith('on') && typeof valor === 'function') el.addEventListener(chave.slice(2), valor);
    else if (valor === true) el.setAttribute(chave, '');
    else el.setAttribute(chave, String(valor));
  }
  for (const filho of filhos.flat()) {
    if (filho === null || filho === undefined || filho === false) continue;
    el.append(filho instanceof Node ? filho : document.createTextNode(String(filho)));
  }
  return el;
}

/** Ícones SVG simples (sem bibliotecas externas). */
const ICONES = {
  menu: '<path d="M4 7h16M4 12h16M4 17h16" />',
  fechar: '<path d="M6 6l12 12M18 6L6 18" />',
  conversa: '<path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12z" />',
  relogio: '<circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" />',
  local: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21z" /><circle cx="12" cy="10" r="2.3" />',
  telefone: '<path d="M6.6 3.5h2.6l1.4 4-2 1.3a11 11 0 0 0 6.6 6.6l1.3-2 4 1.4v2.6A2 2 0 0 1 18.4 19 15.5 15.5 0 0 1 4.5 5.1 2 2 0 0 1 6.6 3.5z" />',
  email: '<rect x="3.5" y="5.5" width="17" height="13" rx="2" /><path d="M4 7l8 6 8-6" />',
  calendario: '<rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" />',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5" />',
  seta: '<path d="M5 12h14M13 6l6 6-6 6" />',
  anterior: '<path d="M15 5l-7 7 7 7" />',
  proximo: '<path d="M9 5l7 7-7 7" />',
  estrela: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8L3.5 9.7l5.9-.8z" />',
};

export function icone(nome, classe = 'icone') {
  const span = document.createElement('span');
  span.className = classe;
  span.setAttribute('aria-hidden', 'true');
  span.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false">${ICONES[nome] || ''}</svg>`;
  return span;
}

/* ---------- Formatação ---------- */

const formatoPreco = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const formatarPreco = (valor) => formatoPreco.format(valor);

export function formatarDuracao(minutos) {
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  if (!horas) return `${resto} min`;
  if (!resto) return `${horas} h`;
  return `${horas} h ${resto} min`;
}

const formatoDataLonga = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const formatoDataCurta = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
export const formatarDataLonga = (data) => formatoDataLonga.format(data);
export const formatarDataCurta = (data) => formatoDataCurta.format(data).replace('.', '');

export function enderecoCompleto(config) {
  const e = config.contato.endereco;
  return `${e.logradouro}, ${e.bairro}, ${e.cidade} – ${e.uf}, CEP ${e.cep}`;
}

export function linkWhatsApp(config, mensagem) {
  const texto = mensagem ?? config.contato.mensagemWhatsapp ?? '';
  return `https://wa.me/${config.contato.whatsapp}?text=${encodeURIComponent(texto)}`;
}

export function linkTelefone(config) {
  return `tel:+55${config.contato.telefone.replace(/\D/g, '')}`;
}

/** Agrupa dias consecutivos com o mesmo horário: "Segunda a sexta: 09:00 às 19:00". */
export function resumoHorarios(config) {
  const semanal = config.agenda.horarioSemanal;
  const ordem = [1, 2, 3, 4, 5, 6, 0]; // segunda primeiro, domingo por último
  const descrever = (h) => (h ? `${h.abre} às ${h.fecha}` : 'Fechado');
  const grupos = [];
  for (const indice of ordem) {
    const texto = descrever(semanal[DIAS_DA_SEMANA[indice]]);
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.texto === texto) ultimo.fim = indice;
    else grupos.push({ inicio: indice, fim: indice, texto });
  }
  return grupos.map((g) => ({
    dias: g.inicio === g.fim ? NOMES_DIAS[g.inicio] : `${NOMES_DIAS[g.inicio]} a ${NOMES_DIAS[g.fim].toLowerCase()}`,
    horario: g.texto,
  }));
}

/* ---------- Tema ---------- */

const paraKebab = (texto) => texto.replace(/[A-Z]/g, (letra) => `-${letra.toLowerCase()}`);

export function aplicarTema(config) {
  const raiz = document.documentElement.style;
  for (const [nome, valor] of Object.entries(config.tema?.cores || {})) {
    raiz.setProperty(`--cor-${paraKebab(nome)}`, valor);
  }
  if (config.tema?.fontes?.titulos) raiz.setProperty('--fonte-titulos', config.tema.fontes.titulos);
  if (config.tema?.fontes?.corpo) raiz.setProperty('--fonte-corpo', config.tema.fontes.corpo);
}

/* ---------- Cabeçalho e rodapé ---------- */

const LINKS_NAV = [
  { href: 'index.html#servicos', texto: 'Serviços', pagina: null },
  { href: 'index.html#avaliacoes', texto: 'Avaliações', pagina: null },
  { href: 'index.html#localizacao', texto: 'Localização', pagina: null },
  { href: 'contato.html', texto: 'Contato', pagina: 'contato' },
];

function montarCabecalho(config, pagina) {
  const destino = document.querySelector('[data-cabecalho]');
  if (!destino) return;

  const lista = h('ul', { class: 'nav__lista' },
    LINKS_NAV.map((link) => h('li', {},
      h('a', { href: link.href, class: 'nav__link', 'aria-current': link.pagina === pagina ? 'page' : null, text: link.texto }))));

  const botaoMenu = h('button', {
    type: 'button', class: 'botao-icone nav__alternar', 'aria-expanded': 'false', 'aria-controls': 'menu-principal', 'aria-label': 'Abrir menu',
  }, icone('menu'));

  const nav = h('nav', { class: 'nav', id: 'menu-principal', 'aria-label': 'Principal' }, lista);

  const agendar = pagina === 'agendar'
    ? null
    : h('a', { href: 'agendar.html', class: 'botao botao--primario botao--compacto' }, icone('calendario'), 'Agendar');

  const cabecalho = h('header', { class: 'cabecalho' },
    h('div', { class: 'container cabecalho__interno' },
      h('a', { href: 'index.html', class: 'marca' },
        h('span', { class: 'marca__simbolo', 'aria-hidden': 'true', text: config.negocio.nome.charAt(0) }),
        h('span', { class: 'marca__nome', text: config.negocio.nome })),
      nav,
      h('div', { class: 'cabecalho__acoes' }, agendar, botaoMenu)));

  const fecharMenu = () => {
    cabecalho.classList.remove('cabecalho--menu-aberto');
    botaoMenu.setAttribute('aria-expanded', 'false');
    botaoMenu.setAttribute('aria-label', 'Abrir menu');
    botaoMenu.replaceChildren(icone('menu'));
  };
  botaoMenu.addEventListener('click', () => {
    const abrir = botaoMenu.getAttribute('aria-expanded') !== 'true';
    if (!abrir) return fecharMenu();
    cabecalho.classList.add('cabecalho--menu-aberto');
    botaoMenu.setAttribute('aria-expanded', 'true');
    botaoMenu.setAttribute('aria-label', 'Fechar menu');
    botaoMenu.replaceChildren(icone('fechar'));
  });
  nav.addEventListener('click', (evento) => { if (evento.target.closest('a')) fecharMenu(); });
  document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && botaoMenu.getAttribute('aria-expanded') === 'true') {
      fecharMenu();
      botaoMenu.focus();
    }
  });

  destino.replaceWith(cabecalho);
}

function montarRodape(config) {
  const destino = document.querySelector('[data-rodape]');
  if (!destino) return;

  const horarios = h('dl', { class: 'lista-horarios' },
    resumoHorarios(config).map((linha) => h('div', { class: 'lista-horarios__linha' },
      h('dt', { text: linha.dias }), h('dd', { text: linha.horario }))));

  const rodape = h('footer', { class: 'rodape' },
    h('div', { class: 'container rodape__grade' },
      h('div', { class: 'rodape__coluna' },
        h('p', { class: 'rodape__marca', text: config.negocio.nome }),
        h('p', { text: config.negocio.descricaoCurta }),
        h('p', { class: 'rodape__endereco' }, icone('local'), h('span', { text: enderecoCompleto(config) }))),
      h('div', { class: 'rodape__coluna' },
        h('h2', { class: 'rodape__titulo', text: 'Horário de funcionamento' }),
        horarios),
      h('div', { class: 'rodape__coluna' },
        h('h2', { class: 'rodape__titulo', text: 'Atendimento' }),
        h('p', {}, h('a', { href: linkTelefone(config), class: 'rodape__link' }, icone('telefone'), config.contato.telefone)),
        h('p', {}, h('a', { href: `mailto:${config.contato.email}`, class: 'rodape__link' }, icone('email'), config.contato.email)),
        h('a', { href: linkWhatsApp(config), class: 'botao botao--whatsapp', target: '_blank', rel: 'noopener' },
          icone('conversa'), 'Falar no WhatsApp', h('span', { class: 'visualmente-oculto', text: ' (abre em nova aba)' })))),
    h('div', { class: 'container rodape__base' },
      h('p', {}, `© ${new Date().getFullYear()} ${config.negocio.nome}. `,
        h('strong', { text: 'Projeto de demonstração' }), ' — todos os dados são fictícios.'),
      h('p', {}, h('a', { href: 'admin.html', class: 'rodape__link-discreto', text: 'Área administrativa (demo)' }))));

  destino.replaceWith(rodape);
}

/* ---------- Inicialização ---------- */

export async function carregarConfig() {
  const resposta = await fetch('config.json', { cache: 'no-cache' });
  if (!resposta.ok) throw new Error(`config.json respondeu ${resposta.status}`);
  return resposta.json();
}

function mostrarErroDeCarga() {
  const principal = document.querySelector('main') || document.body;
  principal.replaceChildren(
    h('section', { class: 'container secao aviso-erro', role: 'alert' },
      h('h1', { text: 'Não foi possível carregar a demonstração' }),
      h('p', { text: 'O arquivo config.json não pôde ser lido. Abra a demo pelo servidor local: dê dois cliques em "abrir-demo.bat" (ou rode "node servidor.js") e acesse http://localhost:8080.' })));
  document.documentElement.classList.remove('carregando');
}

/**
 * Carrega a configuração, aplica tema, monta cabeçalho/rodapé e devolve o config.
 * Retorna null se a configuração não puder ser carregada.
 */
export async function iniciarPagina(pagina, tituloDaPagina) {
  let config;
  try {
    config = await carregarConfig();
  } catch {
    mostrarErroDeCarga();
    return null;
  }
  aplicarTema(config);
  montarCabecalho(config, pagina);
  montarRodape(config);
  document.title = tituloDaPagina ? `${tituloDaPagina} — ${config.negocio.nome}` : `${config.negocio.nome} — ${config.negocio.segmento}`;
  document.querySelectorAll('[data-texto]').forEach((el) => {
    const valor = config.textos?.[el.dataset.texto];
    if (valor) el.textContent = valor;
  });
  document.documentElement.classList.remove('carregando');
  return config;
}

/** Anuncia uma mensagem para leitores de tela pela região "ao vivo" global. */
export function anunciar(mensagem) {
  let regiao = document.getElementById('anuncio-global');
  if (!regiao) {
    regiao = h('div', { id: 'anuncio-global', class: 'visualmente-oculto', role: 'status', 'aria-live': 'polite' });
    document.body.append(regiao);
  }
  regiao.textContent = '';
  setTimeout(() => { regiao.textContent = mensagem; }, 50);
}
