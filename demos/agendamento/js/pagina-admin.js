import { iniciarPagina, h, anunciar, formatarPreco, formatarDataCurta } from './nucleo.js';
import { chaveData, dataDeChave } from './agenda.js';
import {
  listarAgendamentos, removerAgendamento, limparAgendamentos,
  listarMensagens, removerMensagem, limparMensagens,
} from './armazenamento.js';

// ATENÇÃO: autenticação apenas ilustrativa. A senha está no config.json, que é público.
// Em produção, o login e os dados ficariam em um backend com autenticação real.
const CHAVE_SESSAO = 'demoAgendamento.adminLogado';

const config = await iniciarPagina('admin', 'Administração (demo)');
let filtro = 'proximos';

if (config) {
  const login = document.querySelector('[data-login]');
  const painel = document.querySelector('[data-painel]');
  const formulario = document.querySelector('[data-formulario-login]');
  const senha = formulario.elements.senha;
  const erro = document.getElementById('senha-erro');

  const mostrarPainel = () => {
    login.hidden = true;
    painel.hidden = false;
    renderizar();
  };

  if (sessionStorage.getItem(CHAVE_SESSAO) === 'sim') mostrarPainel();
  else login.hidden = false;

  senha.addEventListener('input', () => {
    erro.textContent = '';
    senha.removeAttribute('aria-invalid');
    senha.closest('.campo').classList.remove('campo--erro');
  });

  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    if (senha.value === config.admin.senhaDemo) {
      sessionStorage.setItem(CHAVE_SESSAO, 'sim');
      senha.value = '';
      mostrarPainel();
      document.getElementById('painel-titulo').setAttribute('tabindex', '-1');
      document.getElementById('painel-titulo').focus();
    } else {
      erro.textContent = senha.value ? 'Senha incorreta. Confira a senha de demonstração no README.' : 'Digite a senha.';
      senha.setAttribute('aria-invalid', 'true');
      senha.closest('.campo').classList.add('campo--erro');
      senha.focus();
    }
  });

  document.querySelector('[data-sair]').addEventListener('click', () => {
    sessionStorage.removeItem(CHAVE_SESSAO);
    painel.hidden = true;
    login.hidden = false;
    senha.focus();
  });

  document.querySelector('[data-limpar]').addEventListener('click', () => {
    if (!window.confirm('Apagar todos os agendamentos e mensagens salvos neste navegador?')) return;
    limparAgendamentos();
    limparMensagens();
    renderizar();
    anunciar('Dados da demonstração apagados.');
  });

  document.querySelectorAll('[data-filtro]').forEach((botao) => botao.addEventListener('click', () => {
    filtro = botao.dataset.filtro;
    document.querySelectorAll('[data-filtro]').forEach((b) => b.setAttribute('aria-pressed', String(b === botao)));
    renderizar();
  }));
}

function ordenarPorData(a, b) { return `${a.data} ${a.inicio}`.localeCompare(`${b.data} ${b.inicio}`); }

function eFuturo(agendamento) {
  const agora = new Date();
  const [ano, mes, dia] = agendamento.data.split('-').map(Number);
  const [hora, minuto] = agendamento.fim.split(':').map(Number);
  return new Date(ano, mes - 1, dia, hora, minuto) >= agora;
}

function renderizar() {
  const todos = listarAgendamentos().sort(ordenarPorData);
  const proximos = todos.filter(eFuturo);
  const hoje = chaveData(new Date());

  document.querySelector('[data-indicadores]').replaceChildren(
    indicador('Pedidos no total', String(todos.length)),
    indicador('Próximos atendimentos', String(proximos.length)),
    indicador('Para hoje', String(proximos.filter((a) => a.data === hoje).length)),
    indicador('Receita prevista', formatarPreco(proximos.reduce((soma, a) => soma + (a.preco || 0), 0))));

  const lista = filtro === 'proximos' ? proximos : todos;
  const envoltorioAgendamentos = document.querySelector('[data-tabela-agendamentos]');
  if (!lista.length) {
    envoltorioAgendamentos.replaceChildren(h('p', { class: 'vazio', text: filtro === 'proximos'
      ? 'Nenhum agendamento futuro. Faça um pedido em “Agendar” para vê-lo aqui.'
      : 'Nenhum agendamento salvo neste navegador.' }));
  } else {
    envoltorioAgendamentos.replaceChildren(tabela(
      filtro === 'proximos' ? 'Próximos agendamentos' : 'Todos os agendamentos',
      ['Data', 'Horário', 'Serviço', 'Cliente', 'Telefone', 'E-mail', 'Código', 'Ações'],
      lista.map((a) => [
        formatarDataCurta(dataDeChave(a.data)),
        `${a.inicio}–${a.fim}`,
        a.servicoNome,
        a.cliente?.nome,
        a.cliente?.telefone,
        a.cliente?.email,
        a.codigo,
        botaoRemover(`Cancelar o agendamento de ${a.cliente?.nome} em ${a.data} às ${a.inicio}`, 'Cancelar', () => {
          if (!window.confirm(`Cancelar o agendamento ${a.codigo}? O horário volta a ficar livre.`)) return;
          removerAgendamento(a.id);
          renderizar();
          anunciar('Agendamento cancelado.');
        }),
      ])));
  }

  const mensagens = listarMensagens().sort((a, b) => b.criadaEm.localeCompare(a.criadaEm));
  const envoltorioMensagens = document.querySelector('[data-tabela-mensagens]');
  if (!mensagens.length) {
    envoltorioMensagens.replaceChildren(h('p', { class: 'vazio', text: 'Nenhuma mensagem recebida pelo formulário de contato.' }));
  } else {
    envoltorioMensagens.replaceChildren(tabela(
      'Mensagens de contato',
      ['Recebida em', 'Nome', 'Contato', 'Assunto', 'Mensagem', 'Ações'],
      mensagens.map((m) => [
        new Date(m.criadaEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }),
        m.nome,
        [m.email, m.telefone].filter(Boolean).join(' · '),
        m.assunto,
        m.mensagem,
        botaoRemover(`Excluir a mensagem de ${m.nome}`, 'Excluir', () => {
          removerMensagem(m.id);
          renderizar();
          anunciar('Mensagem excluída.');
        }),
      ])));
  }
}

function indicador(rotulo, valor) {
  return h('li', { class: 'cartao indicador' },
    h('span', { class: 'indicador__valor', text: valor }),
    h('span', { class: 'indicador__rotulo', text: rotulo }));
}

function botaoRemover(rotuloAcessivel, texto, acao) {
  const botao = h('button', { type: 'button', class: 'botao botao--perigo botao--compacto', 'aria-label': rotuloAcessivel, text: texto });
  botao.addEventListener('click', acao);
  return botao;
}

function tabela(legenda, colunas, linhas) {
  return h('table', { class: 'tabela' },
    h('caption', { class: 'visualmente-oculto', text: legenda }),
    h('thead', {}, h('tr', {}, colunas.map((c) => h('th', { scope: 'col', text: c })))),
    h('tbody', {}, linhas.map((celulas) => h('tr', {},
      celulas.map((valor, i) => h('td', { 'data-rotulo': colunas[i] }, valor ?? '—'))))));
}
