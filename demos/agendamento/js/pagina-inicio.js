import {
  iniciarPagina, h, icone, formatarPreco, formatarDuracao, formatarDataLonga,
  resumoHorarios, linkWhatsApp, linkTelefone,
} from './nucleo.js';
import {
  criarContexto, proximoHorarioLivre, gerarHorarios, expedienteDoDia, chaveData, inicioDoDia, somarDias, paraMinutos, deMinutos,
} from './agenda.js';

const config = await iniciarPagina('inicio');

if (config) {
  montarServicos();
  montarProximoHorario();
  montarAvaliacoes();
  montarLocalizacao();
}

function montarServicos() {
  const lista = document.querySelector('[data-servicos]');
  lista.replaceChildren(...config.servicos.map((servico) =>
    h('li', { class: 'servico' },
      h('div', { class: 'servico__texto' },
        h('h3', { class: 'servico__nome', text: servico.nome }),
        h('p', { class: 'servico__descricao', text: servico.descricao })),
      h('p', { class: 'servico__duracao' }, tempoNaAgenda(servico.duracaoMinutos), formatarDuracao(servico.duracaoMinutos)),
      h('p', { class: 'servico__preco', text: formatarPreco(servico.preco) }),
      h('a', { href: `agendar.html?servico=${encodeURIComponent(servico.id)}`, class: 'botao botao--secundario botao--compacto' },
        'Agendar', h('span', { class: 'visualmente-oculto', text: ` ${servico.nome}` })))));
}

/** Marcação da agenda: um bloco para cada 15 minutos que o serviço ocupa. */
function tempoNaAgenda(minutos) {
  return h('span', { class: 'tempo', 'aria-hidden': 'true' }, Array.from({ length: Math.round(minutos / 15) }, () => h('i')));
}

function descreverDia(data) {
  const hoje = inicioDoDia(new Date());
  if (data.getTime() === hoje.getTime()) return 'Hoje';
  if (data.getTime() === somarDias(hoje, 1).getTime()) return 'Amanhã';
  const texto = diaPorExtenso(data);
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function diaPorExtenso(data) {
  return formatarDataLonga(data).replace(/ de \d{4}$/, '');
}

function montarProximoHorario() {
  const servico = config.servicos[0];
  const contexto = criarContexto(config);
  const proximo = proximoHorarioLivre(contexto, servico);
  const dia = document.querySelector('[data-folha-dia]');
  const alvoServico = document.querySelector('[data-proximo-servico]');

  if (proximo) {
    const nome = descreverDia(proximo.data);
    dia.textContent = ['Hoje', 'Amanhã'].includes(nome) ? `${nome}, ${diaPorExtenso(proximo.data)}` : nome;
    alvoServico.textContent = `Horários para ${servico.nome.toLowerCase()} (${formatarDuracao(servico.duracaoMinutos)})`;
    montarFolha(contexto, servico, proximo);
  } else {
    dia.textContent = 'Agenda cheia no momento';
    alvoServico.textContent = 'Fale com a gente pelo WhatsApp para entrar na lista de espera.';
    document.querySelector('[data-folha-horas]').remove();
  }

  document.querySelector('[data-horarios]').replaceChildren(...resumoHorarios(config).map((linha) =>
    h('div', { class: 'lista-horarios__linha' }, h('dt', { text: linha.dias }), h('dd', { text: linha.horario }))));
}

/**
 * Página do dia: uma linha a cada meia hora, com o próximo horário livre em destaque.
 * Mostra no máximo 7 horas, começando pouco antes do próximo horário livre.
 */
function montarFolha(contexto, servico, proximo) {
  const PASSO = 30;
  const { abre, fecha, pausas } = expedienteDoDia(config, proximo.data);
  const ocupados = contexto.ocupacoes.get(chaveData(proximo.data)) || [];
  const livres = new Set(gerarHorarios(contexto, servico, proximo.data).map((l) => l.inicio));
  const destaque = paraMinutos(proximo.inicio);
  const fimDestaque = paraMinutos(proximo.fim);
  const inicio = Math.max(abre, Math.min(Math.floor((destaque - 60) / 60) * 60, fecha - 7 * 60));
  const fim = Math.min(fecha, inicio + 7 * 60);
  const endereco = (hora) => `agendar.html?servico=${encodeURIComponent(servico.id)}&data=${chaveData(proximo.data)}&horario=${hora}`;
  const cruza = (lista, m) => lista.some((o) => m < o.fim && o.inicio < m + PASSO);

  const linhas = [];
  for (let m = inicio; m < fim; m += PASSO) {
    const hora = deMinutos(m);
    let conteudo = null;
    let tipo = 'vazia';
    if (m >= destaque && m < fimDestaque) {
      if (m > destaque) continue; // o destaque ocupa mais de uma linha
      tipo = 'destaque';
      conteudo = h('a', { href: endereco(hora), class: 'marcacao' },
        h('span', { class: 'marcacao__hora', text: `${proximo.inicio} às ${proximo.fim}` }),
        h('span', { class: 'marcacao__nome', text: 'Reservar o próximo horário livre' }));
    } else if (cruza(ocupados, m)) { tipo = 'ocupada'; conteudo = 'Ocupado'; }
    else if (cruza(pausas, m)) { tipo = 'pausa'; conteudo = 'Pausa'; }
    else if (livres.has(hora)) {
      tipo = 'livre';
      conteudo = h('a', { href: endereco(hora), class: 'folha__livre', 'aria-label': `Reservar às ${hora}`, text: 'Livre' });
    }
    // Blocos seguidos do mesmo tipo mostram o texto só na primeira linha.
    const repete = ['ocupada', 'pausa'].includes(tipo) && linhas.at(-1)?.tipo === tipo;
    linhas.push({ tipo, el: h('li', { class: `folha__linha folha__linha--${tipo}${repete ? ' folha__linha--segue' : ''}` },
      h('span', { class: 'folha__hora', 'aria-hidden': m % 60 ? 'true' : null, text: m % 60 ? '' : hora }),
      h('span', { class: 'folha__conteudo' }, repete ? null : conteudo)) });
  }
  document.querySelector('[data-folha-horas]').replaceChildren(...linhas.map((l) => l.el));
}

function estrelas(nota) {
  return h('p', { class: 'estrelas', role: 'img', 'aria-label': `Nota ${nota} de 5` },
    Array.from({ length: 5 }, (_, i) => icone('estrela', `icone icone--estrela${i < nota ? ' icone--cheia' : ''}`)));
}

function montarAvaliacoes() {
  const avaliacoes = config.avaliacoes || [];
  if (avaliacoes.length) {
    const media = avaliacoes.reduce((soma, a) => soma + a.nota, 0) / avaliacoes.length;
    document.querySelector('[data-nota-media]').textContent =
      `Nota média ${media.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} de 5, com base em ${avaliacoes.length} avaliações de exemplo.`;
  }
  document.querySelector('[data-avaliacoes]').replaceChildren(...avaliacoes.map((avaliacao) =>
    h('li', { class: 'avaliacao' },
      h('figure', {},
        estrelas(avaliacao.nota),
        h('blockquote', { class: 'avaliacao__texto' }, h('p', { text: `“${avaliacao.texto}”` })),
        h('figcaption', { class: 'avaliacao__autor' },
          h('strong', { text: avaliacao.nome }),
          h('span', { class: 'avaliacao__servico', text: avaliacao.servico }))))));
}

function montarLocalizacao() {
  const e = config.contato.endereco;
  document.querySelector('[data-endereco]').replaceChildren(
    h('span', { text: e.logradouro }), h('br'),
    h('span', { text: `${e.bairro} — ${e.cidade} – ${e.uf}` }), h('br'),
    h('span', { text: `CEP ${e.cep}` }));
  document.querySelector('[data-referencia]').textContent = e.referencia || '';

  const mapa = document.querySelector('[data-mapa]');
  if (config.mapa?.imagem) mapa.src = config.mapa.imagem;
  if (config.mapa?.descricao) mapa.alt = config.mapa.descricao;

  document.querySelector('[data-localizacao-acoes]').replaceChildren(
    h('a', { href: linkWhatsApp(config, 'Olá! Pode me passar a melhor forma de chegar ao estúdio?'), class: 'botao botao--primario', target: '_blank', rel: 'noopener' },
      icone('conversa'), 'Pedir direções', h('span', { class: 'visualmente-oculto', text: ' pelo WhatsApp (abre em nova aba)' })),
    h('a', { href: linkTelefone(config), class: 'botao botao--secundario' }, icone('telefone'), config.contato.telefone));
}
