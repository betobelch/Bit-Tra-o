// Interações do site: plaquinha de aberto/fechado, pedido pelo WhatsApp e mapa.
// Sem JavaScript o site continua inteiro; só estes extras somem.
'use strict';

const DIAS_DA_SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const emMinutos = (h) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3));
const escreverHora = (m) => `${Math.floor(m / 60) % 24}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`;

// horarios: lista de 7 dias (domingo primeiro), cada um com faixas "09:00-18:00".
// Uma faixa que termina antes de começar passa da meia-noite.
function situacao(horarios, dia, minuto) {
  const faixas = (d) => horarios[(d + 7) % 7].map((f) => {
    const [abre, fecha] = f.split('-').map(emMinutos);
    return { abre, fecha: fecha <= abre ? fecha + 1440 : fecha };
  }).sort((a, b) => a.abre - b.abre);

  const atual = [...faixas(dia), ...faixas(dia - 1).map((f) => ({ abre: f.abre - 1440, fecha: f.fecha - 1440 }))]
    .find((f) => minuto >= f.abre && minuto < f.fecha);
  if (atual) return { aberto: true, titulo: 'Aberto', texto: atual.fecha - atual.abre >= 1439 ? 'o dia todo' : `até ${escreverHora(atual.fecha)}` };

  for (let depois = 0; depois <= 7; depois++) {
    const proxima = faixas(dia + depois).find((f) => depois > 0 || f.abre > minuto);
    if (proxima) {
      const quando = depois === 0 ? 'às' : depois === 1 ? 'amanhã às' : `${DIAS_DA_SEMANA[(dia + depois) % 7]} às`;
      return { aberto: false, titulo: 'Fechado', texto: `abre ${quando} ${escreverHora(proxima.abre)}` };
    }
  }
  return { aberto: false, titulo: 'Fechado', texto: 'chame no WhatsApp' };
}

// Hora de Brasília, mesmo que o visitante esteja em outro fuso.
function agoraNoBrasil() {
  const partes = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  const pegar = (tipo) => partes.find((p) => p.type === tipo).value;
  return { dia: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(pegar('weekday')), minuto: Number(pegar('hour')) * 60 + Number(pegar('minute')) };
}

const emReais = (valor) => valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// itens: [{ nome, preco, quantidade }]. Soma em centavos para não errar por arredondamento.
function resumirPedido(itens) {
  const centavos = (item) => Math.round(item.preco * 100) * item.quantidade;
  const total = itens.reduce((soma, item) => soma + centavos(item), 0) / 100;
  const linhas = itens.map((item) => `${item.quantidade}x ${item.nome} (${emReais(centavos(item) / 100)})`);
  return {
    quantidade: itens.reduce((soma, item) => soma + item.quantidade, 0),
    total,
    mensagem: `Olá! Quero fazer um pedido:\n\n${linhas.join('\n')}\n\nTotal: ${emReais(total)}`,
  };
}

function iniciarHorarios() {
  const plaquinha = document.querySelector('[data-horarios]');
  const horarios = JSON.parse(plaquinha.dataset.horarios);
  const atualizar = () => {
    const { dia, minuto } = agoraNoBrasil();
    const { titulo, texto } = situacao(horarios, dia, minuto);
    plaquinha.querySelector('b').textContent = titulo;
    plaquinha.querySelector('span').textContent = texto;
    document.querySelectorAll('[data-dias]').forEach((linha) => linha.classList.toggle('hoje', linha.dataset.dias.split(' ').includes(String(dia))));
  };
  atualizar();
  setInterval(atualizar, 60_000);
}

function iniciarPedido() {
  const barra = document.getElementById('pedido');
  if (!barra) return;
  const quantidades = new Map();

  const desenhar = () => {
    const itens = [];
    document.querySelectorAll('[data-item]').forEach((linha) => {
      const quantidade = quantidades.get(linha.dataset.item) ?? 0;
      linha.classList.toggle('escolhido', quantidade > 0);
      linha.querySelector('output').textContent = quantidade;
      linha.querySelector('output').hidden = !quantidade;
      linha.querySelector('[data-tirar]').hidden = !quantidade;
      if (quantidade) itens.push({ nome: linha.dataset.nome, preco: Number(linha.dataset.preco), quantidade });
    });
    const { quantidade, total, mensagem } = resumirPedido(itens);
    barra.hidden = !quantidade;
    barra.querySelector('b').textContent = emReais(total);
    barra.querySelector('p span').textContent = `${quantidade} ${quantidade === 1 ? 'item' : 'itens'}`;
    barra.querySelector('a').href = `${barra.dataset.whatsapp}?text=${encodeURIComponent(mensagem)}`;
  };

  document.addEventListener('click', (evento) => {
    const botao = evento.target.closest('[data-somar], [data-tirar]');
    if (!botao) return;
    const { somar, tirar } = botao.dataset;
    const id = somar ?? tirar;
    const nova = Math.min(99, Math.max(0, (quantidades.get(id) ?? 0) + (somar ? 1 : -1)));
    quantidades.set(id, nova);
    desenhar();
    if (tirar && !nova) document.querySelector(`[data-item="${id}"] [data-somar]`).focus();
  });
  barra.querySelector('.limpar').addEventListener('click', () => {
    quantidades.clear();
    desenhar();
  });
}

// O mapa do Google só carrega se a pessoa pedir: site mais rápido e sem rastreio à toa.
function iniciarMapa() {
  const mapa = document.querySelector('[data-mapa]');
  mapa?.querySelector('button').addEventListener('click', (evento) => {
    const quadro = document.createElement('iframe');
    quadro.src = mapa.dataset.mapa;
    quadro.title = 'Mapa com a localização';
    mapa.append(quadro);
    evento.target.remove();
  });
}

if (typeof document !== 'undefined') {
  document.documentElement.classList.add('com-js');
  iniciarHorarios();
  iniciarPedido();
  iniciarMapa();
}
