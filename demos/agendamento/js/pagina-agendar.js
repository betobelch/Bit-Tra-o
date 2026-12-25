import {
  iniciarPagina, h, icone, anunciar, formatarPreco, formatarDuracao, formatarDataLonga,
  enderecoCompleto, linkWhatsApp,
} from './nucleo.js';
import {
  criarContexto, gerarHorarios, disponibilidadeDoMes, proximoHorarioLivre, horarioEstaLivre,
  chaveData, dataDeChave, inicioDoDia, ultimoDiaAgendavel, paraMinutos,
} from './agenda.js';
import { salvarAgendamento } from './armazenamento.js';
import { prepararValidacao, validadores } from './validacao.js';
import { gerarICS, baixarArquivo } from './ics.js';

const config = await iniciarPagina('agendar', 'Agendar horário');

const NOMES_ETAPAS = { 1: 'Serviço', 2: 'Data e horário', 3: 'Seus dados', 4: 'Confirmação' };
const reduzirMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (seletor) => document.querySelector(seletor);

const estado = {
  etapa: 1,
  servico: null,      // objeto do config
  data: null,         // "AAAA-MM-DD"
  horario: null,      // { inicio, fim }
  mes: null,          // Date no dia 1 do mês exibido
  agendamento: null,  // registro salvo
};

let validacao; // ligado em prepararFormulario()


function iniciar() {
  montarServicos();
  $('[data-mes-anterior]').append(icone('anterior'));
  $('[data-mes-proximo]').append(icone('proximo'));
  $('[data-selo]').append(icone('check'));

  document.querySelectorAll('[data-avancar]').forEach((botao) =>
    botao.addEventListener('click', () => avancar(Number(botao.dataset.avancar))));
  document.querySelectorAll('[data-voltar]').forEach((botao) =>
    botao.addEventListener('click', () => irParaEtapa(Number(botao.dataset.voltar))));
  $('[data-mes-anterior]').addEventListener('click', () => mudarMes(-1));
  $('[data-mes-proximo]').addEventListener('click', () => mudarMes(1));
  $('[data-dias]').addEventListener('keydown', navegarComTeclado);
  prepararFormulario();

  aplicarParametrosDaUrl();
  atualizarResumo();
}

/* ---------- Etapas ---------- */

function avancar(destino) {
  if (destino === 2 && !estado.servico) {
    $('#erro-servico').textContent = 'Escolha um serviço para continuar.';
    document.querySelector('input[name="servico"]')?.focus();
    return;
  }
  if (destino === 3 && (!estado.data || !estado.horario)) {
    $('#erro-horario').textContent = estado.data ? 'Escolha um horário para continuar.' : 'Escolha uma data e um horário para continuar.';
    (estado.data ? document.querySelector('input[name="horario"]') : document.querySelector('[data-dias] button[tabindex="0"]'))?.focus();
    return;
  }
  irParaEtapa(destino);
}

function irParaEtapa(numero, { focar = true } = {}) {
  estado.etapa = numero;
  document.querySelectorAll('[data-etapa]').forEach((secao) => { secao.hidden = Number(secao.dataset.etapa) !== numero; });
  document.querySelectorAll('[data-indicador]').forEach((item) => {
    const n = Number(item.dataset.indicador);
    item.classList.toggle('etapas__item--atual', n === numero);
    item.classList.toggle('etapas__item--concluida', n < numero);
    if (n === numero) item.setAttribute('aria-current', 'step'); else item.removeAttribute('aria-current');
  });
  $('[data-resumo]').hidden = numero === 4;
  document.querySelector('.agendamento').classList.toggle('agendamento--final', numero === 4);

  if (numero === 2) prepararEtapaData();
  $('#erro-servico').textContent = '';
  $('#erro-horario').textContent = '';

  if (focar) {
    const titulo = document.querySelector(`[data-etapa="${numero}"] .etapa__titulo`);
    titulo.focus({ preventScroll: true });
    document.querySelector('.etapas').scrollIntoView({ behavior: reduzirMovimento ? 'auto' : 'smooth', block: 'start' });
    anunciar(`Etapa ${numero} de 4: ${NOMES_ETAPAS[numero]}`);
  }
}

/* ---------- Etapa 1: serviço ---------- */

function montarServicos() {
  $('[data-lista-servicos]').replaceChildren(...config.servicos.map((servico) => {
    const entrada = h('input', { type: 'radio', name: 'servico', value: servico.id, class: 'opcao__entrada', id: `servico-${servico.id}` });
    entrada.addEventListener('change', () => selecionarServico(servico));
    return h('label', { class: 'opcao', for: `servico-${servico.id}` },
      entrada,
      h('span', { class: 'opcao__conteudo' },
        h('span', { class: 'opcao__nome', text: servico.nome }),
        h('span', { class: 'opcao__detalhe', text: servico.descricao }),
        h('span', { class: 'opcao__meta' },
          h('span', {}, icone('relogio', 'icone icone--pequeno'), formatarDuracao(servico.duracaoMinutos)),
          h('strong', { class: 'opcao__preco', text: formatarPreco(servico.preco) }))));
  }));
}

function selecionarServico(servico) {
  if (estado.servico?.id !== servico.id) estado.horario = null; // duração muda: horário precisa ser revisto
  estado.servico = servico;
  $('#erro-servico').textContent = '';
  atualizarResumo();
}

/* ---------- Etapa 2: calendário ---------- */

function prepararEtapaData() {
  const contexto = criarContexto(config);
  // Se a data/horário escolhidos deixaram de valer (ex.: trocou de serviço), limpa.
  if (estado.data) {
    const livres = gerarHorarios(contexto, estado.servico, dataDeChave(estado.data));
    if (!livres.length) { estado.data = null; estado.horario = null; }
    else if (estado.horario && !livres.some((l) => l.inicio === estado.horario.inicio)) estado.horario = null;
  }
  if (!estado.mes) {
    const referencia = estado.data ? dataDeChave(estado.data) : (proximoHorarioLivre(contexto, estado.servico)?.data || new Date());
    estado.mes = new Date(referencia.getFullYear(), referencia.getMonth(), 1);
  }
  renderizarCalendario();
  renderizarHorarios({ anunciarQuantidade: false });
  atualizarResumo();
}

function mudarMes(delta) {
  estado.mes = new Date(estado.mes.getFullYear(), estado.mes.getMonth() + delta, 1);
  renderizarCalendario();
  document.querySelector('[data-dias] button[tabindex="0"]')?.focus();
}

const formatoMes = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });

function renderizarCalendario() {
  const contexto = criarContexto(config);
  const ano = estado.mes.getFullYear();
  const mes = estado.mes.getMonth();
  const hoje = inicioDoDia(new Date());
  const limite = ultimoDiaAgendavel(config);
  const disponibilidade = disponibilidadeDoMes(contexto, estado.servico, ano, mes);

  const nomeMes = formatoMes.format(estado.mes);
  $('#calendario-mes').textContent = nomeMes.charAt(0).toUpperCase() + nomeMes.slice(1);
  $('[data-mes-anterior]').disabled = ano === hoje.getFullYear() && mes <= hoje.getMonth();
  $('[data-mes-proximo]').disabled = ano > limite.getFullYear() || (ano === limite.getFullYear() && mes >= limite.getMonth());

  const deslocamento = new Date(ano, mes, 1).getDay();
  const totalDias = new Date(ano, mes + 1, 0).getDate();
  const linhas = [];
  let linha = h('tr');
  for (let i = 0; i < deslocamento; i++) linha.append(h('td', { class: 'calendario__vazio' }));

  for (let dia = 1; dia <= totalDias; dia++) {
    const data = new Date(ano, mes, dia);
    const chave = chaveData(data);
    const livres = disponibilidade.get(chave) || 0;
    const descricao = formatarDataLonga(data);
    const botao = h('button', {
      type: 'button',
      class: 'calendario__dia',
      'data-chave': chave,
      disabled: livres === 0,
      tabindex: '-1',
      'aria-pressed': livres ? String(chave === estado.data) : null,
      'aria-current': data.getTime() === hoje.getTime() ? 'date' : null,
      'aria-label': livres
        ? `${descricao}, ${livres} ${livres === 1 ? 'horário livre' : 'horários livres'}`
        : `${descricao}, sem horários disponíveis`,
      text: String(dia),
    });
    botao.addEventListener('click', () => selecionarData(chave));
    linha.append(h('td', {}, botao));
    if (data.getDay() === 6 || dia === totalDias) {
      while (linha.children.length < 7) linha.append(h('td', { class: 'calendario__vazio' }));
      linhas.push(linha);
      linha = h('tr');
    }
  }
  $('[data-dias]').replaceChildren(...linhas);
  definirFocoItinerante();
}

/** Apenas um dia fica acessível pelo Tab; as setas movem entre os dias livres. */
function definirFocoItinerante() {
  const habilitados = [...document.querySelectorAll('[data-dias] button:not([disabled])')];
  habilitados.forEach((b) => b.setAttribute('tabindex', '-1'));
  const alvo = habilitados.find((b) => b.dataset.chave === estado.data) || habilitados[0];
  alvo?.setAttribute('tabindex', '0');
}

function navegarComTeclado(evento) {
  const atual = evento.target.closest('button[data-chave]');
  if (!atual) return;
  const habilitados = [...document.querySelectorAll('[data-dias] button:not([disabled])')];
  const indice = habilitados.indexOf(atual);
  const dataAtual = dataDeChave(atual.dataset.chave);
  let destino = null;

  const procurarNaMesmaColuna = (passo) => {
    for (let n = 1; n <= 6; n++) {
      const d = new Date(dataAtual.getFullYear(), dataAtual.getMonth(), dataAtual.getDate() + passo * 7 * n);
      const b = habilitados.find((x) => x.dataset.chave === chaveData(d));
      if (b) return b;
      if (d.getMonth() !== dataAtual.getMonth()) return null;
    }
    return null;
  };

  switch (evento.key) {
    case 'ArrowRight': destino = habilitados[indice + 1]; break;
    case 'ArrowLeft': destino = habilitados[indice - 1]; break;
    case 'ArrowDown': destino = procurarNaMesmaColuna(1); break;
    case 'ArrowUp': destino = procurarNaMesmaColuna(-1); break;
    case 'Home': destino = habilitados[0]; break;
    case 'End': destino = habilitados[habilitados.length - 1]; break;
    case 'PageDown': if (!$('[data-mes-proximo]').disabled) mudarMes(1); evento.preventDefault(); return;
    case 'PageUp': if (!$('[data-mes-anterior]').disabled) mudarMes(-1); evento.preventDefault(); return;
    default: return;
  }
  evento.preventDefault();
  if (!destino) return;
  atual.setAttribute('tabindex', '-1');
  destino.setAttribute('tabindex', '0');
  destino.focus();
}

function selecionarData(chave) {
  if (estado.data !== chave) estado.horario = null;
  estado.data = chave;
  document.querySelectorAll('[data-dias] button:not([disabled])').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.chave === chave));
    b.setAttribute('tabindex', b.dataset.chave === chave ? '0' : '-1');
  });
  $('#erro-horario').textContent = '';
  renderizarHorarios({ anunciarQuantidade: true });
  atualizarResumo();
  if (window.matchMedia('(max-width: 899px)').matches) {
    $('[data-area-horarios]').scrollIntoView({ behavior: reduzirMovimento ? 'auto' : 'smooth', block: 'nearest' });
  }
}

/* ---------- Etapa 2: horários ---------- */

function renderizarHorarios({ anunciarQuantidade }) {
  const ajuda = $('[data-horarios-ajuda]');
  const grupo = $('[data-horarios-grupo]');
  const lista = $('[data-lista-horarios]');

  if (!estado.data) {
    ajuda.textContent = 'Selecione uma data no calendário para ver os horários.';
    grupo.hidden = true;
    lista.replaceChildren();
    return;
  }

  const data = dataDeChave(estado.data);
  const horarios = gerarHorarios(criarContexto(config), estado.servico, data);
  const descricao = formatarDataLonga(data);
  ajuda.textContent = `${descricao.charAt(0).toUpperCase() + descricao.slice(1)} · duração de ${formatarDuracao(estado.servico.duracaoMinutos)}`;
  $('[data-horarios-legenda]').textContent = `Horários disponíveis em ${descricao}`;
  grupo.hidden = false;

  const periodos = [
    { nome: 'Manhã', filtro: (m) => m < 12 * 60 },
    { nome: 'Tarde', filtro: (m) => m >= 12 * 60 && m < 18 * 60 },
    { nome: 'Noite', filtro: (m) => m >= 18 * 60 },
  ];

  lista.replaceChildren(...periodos.map((periodo) => {
    const doPeriodo = horarios.filter((hr) => periodo.filtro(paraMinutos(hr.inicio)));
    if (!doPeriodo.length) return null;
    return h('div', { class: 'horarios__periodo' },
      h('p', { class: 'horarios__periodo-nome', 'aria-hidden': 'true', text: periodo.nome }),
      h('div', { class: 'horarios__lista' }, doPeriodo.map((horario) => {
        const id = `horario-${horario.inicio.replace(':', '')}`;
        const entrada = h('input', {
          type: 'radio', name: 'horario', value: horario.inicio, id, class: 'opcao__entrada',
          checked: estado.horario?.inicio === horario.inicio,
        });
        entrada.addEventListener('change', () => {
          estado.horario = horario;
          $('#erro-horario').textContent = '';
          atualizarResumo();
        });
        return h('label', { class: 'horario', for: id, 'aria-label': `${horario.inicio} às ${horario.fim}` },
          entrada, h('span', { class: 'horario__texto', text: horario.inicio }));
      })));
  }).filter(Boolean));

  if (anunciarQuantidade) {
    anunciar(`${horarios.length} ${horarios.length === 1 ? 'horário disponível' : 'horários disponíveis'} em ${descricao}.`);
  }
}

/* ---------- Resumo lateral ---------- */

function linhaResumo(rotulo, valor) {
  return h('div', { class: 'resumo__linha' },
    h('dt', { text: rotulo }),
    h('dd', { class: valor ? '' : 'resumo__vazio', text: valor || 'A escolher' }));
}

function atualizarResumo() {
  const s = estado.servico;
  const data = estado.data ? formatarDataLonga(dataDeChave(estado.data)) : '';
  $('[data-resumo-lista]').replaceChildren(
    linhaResumo('Serviço', s?.nome),
    linhaResumo('Duração', s ? formatarDuracao(s.duracaoMinutos) : ''),
    linhaResumo('Data', data && data.charAt(0).toUpperCase() + data.slice(1)),
    linhaResumo('Horário', estado.horario ? `${estado.horario.inicio} às ${estado.horario.fim}` : ''),
    linhaResumo('Valor', s ? formatarPreco(s.preco) : ''));
}

/* ---------- Etapa 3: dados ---------- */


function prepararFormulario() {
  const formulario = $('[data-formulario-dados]');
  validacao = prepararValidacao(formulario, {
    nome: validadores.nome,
    telefone: validadores.telefone,
    email: validadores.email,
    aceite: validadores.aceite,
  });

  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    if (!validacao.validarTudo()) {
      anunciar('Há campos para corrigir no formulário.');
      return;
    }
    if (!horarioEstaLivre(config, estado.servico, estado.data, estado.horario.inicio)) {
      estado.horario = null;
      irParaEtapa(2);
      $('#erro-horario').textContent = 'Esse horário acabou de ser ocupado. Escolha outro, por favor.';
      return;
    }

    const dados = new FormData(formulario);
    const agendamento = salvarAgendamento({
      servicoId: estado.servico.id,
      servicoNome: estado.servico.nome,
      preco: estado.servico.preco,
      duracaoMinutos: estado.servico.duracaoMinutos,
      data: estado.data,
      inicio: estado.horario.inicio,
      fim: estado.horario.fim,
      cliente: {
        nome: String(dados.get('nome')).trim().replace(/\s+/g, ' '),
        telefone: String(dados.get('telefone')),
        email: String(dados.get('email')).trim(),
      },
      observacoes: String(dados.get('observacoes') || '').trim(),
    });

    if (!agendamento) {
      anunciar('Não foi possível salvar o pedido neste navegador.');
      $('#aceite-erro').textContent = 'Não foi possível salvar o pedido neste navegador (armazenamento bloqueado ou cheio).';
      return;
    }
    estado.agendamento = agendamento;
    mostrarConfirmacao();
  });
}

/* ---------- Etapa 4: confirmação ---------- */

function mostrarConfirmacao() {
  const a = estado.agendamento;
  const dataTexto = formatarDataLonga(dataDeChave(a.data));
  $('[data-codigo]').textContent = a.codigo;
  $('[data-confirmacao-marcacao]').replaceChildren(
    h('span', { class: 'marcacao__hora', text: `${a.inicio} às ${a.fim}` }),
    h('span', { class: 'marcacao__nome', text: a.servicoNome }));
  $('[data-confirmacao-resumo]').replaceChildren(
    linhaResumo('Serviço', a.servicoNome),
    linhaResumo('Data', dataTexto.charAt(0).toUpperCase() + dataTexto.slice(1)),
    linhaResumo('Horário', `${a.inicio} às ${a.fim}`),
    linhaResumo('Valor', formatarPreco(a.preco)),
    linhaResumo('Nome', a.cliente.nome),
    linhaResumo('Local', enderecoCompleto(config)));

  const botaoICS = h('button', { type: 'button', class: 'botao botao--primario' }, icone('calendario'), 'Adicionar ao calendário (.ics)');
  botaoICS.addEventListener('click', () => {
    const [ano, mes, dia] = a.data.split('-').map(Number);
    const [hi, mi] = a.inicio.split(':').map(Number);
    const [hf, mf] = a.fim.split(':').map(Number);
    const conteudo = gerarICS({
      uid: `${a.id}@agendamento-demo`,
      inicio: new Date(ano, mes - 1, dia, hi, mi),
      fim: new Date(ano, mes - 1, dia, hf, mf),
      titulo: `${a.servicoNome} — ${config.negocio.nome}`,
      local: enderecoCompleto(config),
      descricao: `Pedido ${a.codigo}. Contato: ${config.contato.telefone}. (Demonstração — dados fictícios.)`,
    });
    baixarArquivo(conteudo, `agendamento-${a.codigo}.ics`);
    anunciar('Arquivo de calendário baixado.');
  });

  const mensagem = `Olá! Acabei de pedir um agendamento pelo site.\nCódigo: ${a.codigo}\nServiço: ${a.servicoNome}\nData: ${dataTexto}\nHorário: ${a.inicio}\nNome: ${a.cliente.nome}`;
  const botaoNovo = h('button', { type: 'button', class: 'botao botao--secundario' }, 'Fazer outro agendamento');
  botaoNovo.addEventListener('click', reiniciar);

  $('[data-confirmacao-acoes]').replaceChildren(
    botaoICS,
    h('a', { href: linkWhatsApp(config, mensagem), class: 'botao botao--whatsapp', target: '_blank', rel: 'noopener' },
      icone('conversa'), 'Enviar pelo WhatsApp', h('span', { class: 'visualmente-oculto', text: ' (abre em nova aba)' })),
    botaoNovo,
    h('a', { href: 'index.html', class: 'botao botao--texto', text: 'Voltar ao início' }));

  irParaEtapa(4);
}

function reiniciar() {
  Object.assign(estado, { servico: null, data: null, horario: null, mes: null, agendamento: null });
  document.querySelectorAll('input[name="servico"]').forEach((i) => { i.checked = false; });
  $('[data-formulario-dados]').reset();
  validacao.limpar();
  atualizarResumo();
  history.replaceState(null, '', 'agendar.html');
  irParaEtapa(1);
}

/* ---------- Pré-seleção por URL: agendar.html?servico=id&data=AAAA-MM-DD&horario=HH:MM ---------- */

function aplicarParametrosDaUrl() {
  const parametros = new URLSearchParams(location.search);
  const servico = config.servicos.find((s) => s.id === parametros.get('servico'));
  if (!servico) { irParaEtapa(1, { focar: false }); return; }

  document.getElementById(`servico-${servico.id}`).checked = true;
  selecionarServico(servico);

  const data = parametros.get('data');
  if (data && /^\d{4}-\d{2}-\d{2}$/.test(data)) {
    const livres = gerarHorarios(criarContexto(config), servico, dataDeChave(data));
    if (livres.length) {
      estado.data = data;
      estado.horario = livres.find((l) => l.inicio === parametros.get('horario')) || null;
    }
  }
  irParaEtapa(2, { focar: false });
}

// Inicia por último, depois de todas as constantes do módulo estarem definidas.
if (config) iniciar();
