import {
  iniciarPagina, h, icone, formatarPreco, formatarDuracao, formatarDataLonga,
  resumoHorarios, linkWhatsApp, linkTelefone,
} from './nucleo.js';
import { criarContexto, proximoHorarioLivre, chaveData, inicioDoDia, somarDias } from './agenda.js';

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
    h('li', { class: 'cartao servico' },
      h('h3', { class: 'servico__nome', text: servico.nome }),
      h('p', { class: 'servico__descricao', text: servico.descricao }),
      h('div', { class: 'servico__rodape' },
        h('p', { class: 'servico__meta' },
          h('span', { class: 'servico__duracao' }, icone('relogio', 'icone icone--pequeno'), formatarDuracao(servico.duracaoMinutos)),
          h('span', { class: 'servico__preco', text: formatarPreco(servico.preco) })),
        h('a', { href: `agendar.html?servico=${encodeURIComponent(servico.id)}`, class: 'botao botao--secundario botao--compacto' },
          'Agendar', h('span', { class: 'visualmente-oculto', text: ` ${servico.nome}` }))))));
}

function descreverDia(data) {
  const hoje = inicioDoDia(new Date());
  if (data.getTime() === hoje.getTime()) return 'Hoje';
  if (data.getTime() === somarDias(hoje, 1).getTime()) return 'Amanhã';
  const texto = formatarDataLonga(data).replace(/ de \d{4}$/, '');
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function montarProximoHorario() {
  const servico = config.servicos[0];
  const proximo = proximoHorarioLivre(criarContexto(config), servico);
  const alvoHorario = document.querySelector('[data-proximo-horario]');
  const alvoServico = document.querySelector('[data-proximo-servico]');
  const link = document.querySelector('[data-proximo-link]');

  if (proximo) {
    alvoHorario.replaceChildren(
      h('span', { class: 'cartao-proximo__dia', text: descreverDia(proximo.data) }),
      h('span', { class: 'cartao-proximo__hora', text: `às ${proximo.inicio}` }));
    alvoServico.textContent = `Para ${servico.nome.toLowerCase()} (${formatarDuracao(servico.duracaoMinutos)}). Outros serviços podem ter horários diferentes.`;
    link.href = `agendar.html?servico=${encodeURIComponent(servico.id)}&data=${chaveData(proximo.data)}&horario=${proximo.inicio}`;
  } else {
    alvoHorario.textContent = 'Agenda cheia no momento';
    alvoServico.textContent = 'Fale com a gente pelo WhatsApp para entrar na lista de espera.';
    link.textContent = 'Ver agenda';
  }

  document.querySelector('[data-horarios]').replaceChildren(...resumoHorarios(config).map((linha) =>
    h('div', { class: 'lista-horarios__linha' }, h('dt', { text: linha.dias }), h('dd', { text: linha.horario }))));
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
    h('li', { class: 'cartao avaliacao' },
      h('figure', {},
        estrelas(avaliacao.nota),
        h('blockquote', { class: 'avaliacao__texto' }, h('p', { text: `“${avaliacao.texto}”` })),
        h('figcaption', { class: 'avaliacao__autor' },
          h('span', { class: 'avaliacao__avatar', 'aria-hidden': 'true', text: avaliacao.nome.charAt(0) }),
          h('span', {},
            h('strong', { text: avaliacao.nome }),
            h('span', { class: 'avaliacao__servico', text: avaliacao.servico })))))));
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
    h('a', { href: linkWhatsApp(config, 'Olá! Pode me passar a melhor forma de chegar ao estúdio?'), class: 'botao botao--whatsapp', target: '_blank', rel: 'noopener' },
      icone('conversa'), 'Pedir direções', h('span', { class: 'visualmente-oculto', text: ' pelo WhatsApp (abre em nova aba)' })),
    h('a', { href: linkTelefone(config), class: 'botao botao--secundario' }, icone('telefone'), config.contato.telefone));
}
