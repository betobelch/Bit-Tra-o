import { aoVivo, api } from './fonte.js';
import { desenharIntervalos } from './grafico.js';

const $ = (id) => document.getElementById(id);
const semMovimento = matchMedia('(prefers-reduced-motion: reduce)');

const mapa = L.map('mapa', { zoomControl: false }).setView([-23.5614, -46.6559], 12);
L.control.zoom({ position: 'topright', zoomInTitle: 'Aproximar', zoomOutTitle: 'Afastar' }).addTo(mapa);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '© colaboradores do <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
}).addTo(mapa);
mapa.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
const camadaParadas = L.layerGroup().addTo(mapa);
const camadaOnibus = L.layerGroup().addTo(mapa);
const ICONE = L.divIcon({
  className: 'onibus',
  iconSize: [28, 28],
  html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h14a2 2 0 0 1 2 2v13H3V5a2 2 0 0 1 2-2Zm0 3v6h14V6H5Zm0 13h4v3H5v-3Zm10 0h4v3h-4v-3Z"/></svg>',
});

let atual = null; // linha aberta
let fonte = null; // EventSource
let religar = null;

let paradaAberta = null;
let relogioPrevisao = null;
const onibus = new Map(); // prefixo → { marcador, de, para, inicio, duracao }
const pontos = new Map(); // id da parada → { marcador, item }

// ---------- Busca ----------

async function buscar(termo) {
  $('resultados').replaceChildren();
  $('aviso').textContent = 'Buscando…';
  try {
    const { dados, meta } = await api(`/linhas?porPagina=100&busca=${encodeURIComponent(termo)}`);
    const { total } = meta.paginacao;
    $('aviso').textContent = dados.length
      ? total > dados.length
        ? `Mostrando ${dados.length} de ${total} resultados. Escreva mais para filtrar.`
        : ''
      : `Nenhuma linha com “${termo}”. Tente o número, como 875A, ou o nome do terminal.`;
    $('resultados').replaceChildren(
      ...dados.map((l) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'letreiro';
        const [numero, destino] = [document.createElement('span'), document.createElement('span')];
        numero.className = 'num';
        numero.textContent = l.letreiro;
        destino.textContent = l.destino;
        b.append(numero, destino);
        b.addEventListener('click', () => {
          $('resultados').replaceChildren();
          void abrirLinha(l.id);
        });
        const li = document.createElement('li');
        li.append(b);
        return li;
      }),
    );
  } catch (e) {
    $('aviso').textContent = e.message;
  }
}
$('busca').addEventListener('submit', (ev) => {
  ev.preventDefault();
  void buscar($('termo').value.trim());
});
for (const b of $('exemplos').querySelectorAll('button'))
  b.addEventListener('click', () => {
    $('termo').value = b.textContent;
    void buscar(b.textContent);
  });

// ---------- Linha ----------

async function abrirLinha(id) {
  desligar();
  $('aviso').textContent = 'Carregando a linha…';
  try {
    const [{ dados: linha }, { dados: paradas }] = await Promise.all([
      api(`/linhas/${id}`),
      api(`/linhas/${id}/paradas`),
    ]);
    atual = linha;
    $('aviso').textContent = '';
    history.replaceState(null, '', `#linha=${id}`);
    $('numero').textContent = linha.letreiro;
    $('destino').textContent = linha.destino;
    $('origem').textContent = `Saindo de ${linha.origem}`;
    const outro = linha.sentidos.find((s) => s.id !== linha.id);
    $('inverter').hidden = !outro;
    $('inverter').onclick = () => void abrirLinha(outro.id);
    situacao('Procurando os ônibus…');
    $('linha').hidden = false;
    mostrarParadas(paradas);
    if (!$('intervalos').hidden) void mostrarIntervalos();
    ligar();
  } catch (e) {
    $('aviso').textContent = e.message;
  }
}

const situacao = (texto, problema = false) => {
  // Só escreve se mudou, para o leitor de tela não repetir.
  if ($('situacao').textContent !== texto) $('situacao').textContent = texto;
  $('situacao').classList.toggle('problema', problema);
};

function mostrarParadas(paradas) {
  camadaParadas.clearLayers();
  pontos.clear();
  $('paradas').replaceChildren(
    ...paradas.map((p) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = p.nome;
      b.setAttribute('aria-expanded', 'false');
      b.addEventListener('click', () => alternarParada(p.id));
      li.append(b);
      const marcador = L.circleMarker([p.latitude, p.longitude], {
        radius: 5,
        weight: 2,
        color: '#1f6fb2',
        fillColor: '#fff',
        fillOpacity: 1,
      })
        .bindTooltip(p.nome.replace(/[<>&]/g, ''))
        .on('click', () => {
          mostrarAba('paradas');
          if (paradaAberta !== p.id) alternarParada(p.id);
          li.scrollIntoView({ block: 'start', behavior: semMovimento.matches ? 'auto' : 'smooth' });
        })
        .addTo(camadaParadas);
      pontos.set(p.id, { marcador, item: li });
      return li;
    }),
  );
  if (paradas.length) mapa.fitBounds(L.latLngBounds(paradas.map((p) => [p.latitude, p.longitude])).pad(0.05));
}

// ---------- Previsão ----------

function fecharParada() {
  clearInterval(relogioPrevisao);
  const p = pontos.get(paradaAberta);
  paradaAberta = null;
  if (!p) return;
  p.item.classList.remove('aberta');
  p.item.querySelector('button').setAttribute('aria-expanded', 'false');
  p.item.querySelector('.previsao')?.remove();
  p.marcador.setStyle({ fillColor: '#fff' }).setRadius(5);
}

function alternarParada(id) {
  const fechar = paradaAberta === id;
  fecharParada();
  if (fechar) return;
  paradaAberta = id;
  const { item, marcador } = pontos.get(id);
  item.classList.add('aberta');
  item.querySelector('button').setAttribute('aria-expanded', 'true');
  marcador.setStyle({ fillColor: '#1f6fb2' }).setRadius(8).bringToFront();
  mapa.panInside(marcador.getLatLng(), { padding: [60, 60] });
  const caixa = document.createElement('div');
  caixa.className = 'previsao';
  caixa.innerHTML = '<p>Consultando a previsão…</p>';
  item.append(caixa);
  void atualizarPrevisao(id, caixa);
  relogioPrevisao = setInterval(() => void atualizarPrevisao(id, caixa), 30_000);
}

async function atualizarPrevisao(id, caixa) {
  const p = document.createElement('p');
  try {
    const { dados } = await api(`/paradas/${id}/previsao`);
    const chegadas = dados.linhas
      .flatMap((l) => l.chegadas.map((c) => ({ ...c, linha: l.linha })))
      .sort((a, b) => a.minutos - b.minutos)
      .slice(0, 6);
    if (chegadas.length) {
      const ul = document.createElement('ul');
      ul.append(
        ...chegadas.map((c) => {
          const li = document.createElement('li');
          const [b, s] = [document.createElement('b'), document.createElement('span')];
          b.textContent = c.minutos === 0 ? 'agora' : `${c.minutos} min`;
          s.textContent = `${c.linha.letreiro} às ${c.chegadaPrevista}${c.acessivel ? ', com acesso para cadeira de rodas' : ''}`;
          li.append(b, s);
          return li;
        }),
      );
      caixa.replaceChildren(ul);
      return;
    }
    p.textContent = 'Nenhum ônibus previsto para esta parada agora.';
  } catch (e) {
    p.textContent = e.message;
  }
  caixa.replaceChildren(p);
}

// ---------- Ao vivo ----------

function ligar() {
  if (!atual || fonte) return;
  fonte = aoVivo(atual.id);
  fonte.addEventListener('posicoes', (ev) => {
    const { dados, meta } = JSON.parse(ev.data);
    moverOnibus(dados.veiculos);
    const n = dados.veiculos.length;
    const quantos = n === 0 ? 'Nenhum ônibus' : n === 1 ? '1 ônibus' : `${n} ônibus`;
    situacao(
      meta.desatualizado
        ? `A SPTrans não está respondendo. Últimas posições das ${dados.horarioConsulta}.`
        : `${quantos} em circulação às ${dados.horarioConsulta}`,
      meta.desatualizado,
    );
  });
  fonte.addEventListener('erro', (ev) => situacao(JSON.parse(ev.data).detalhe, true));
  fonte.addEventListener('error', () => {
    situacao('Conexão perdida. Tentando de novo…', true);
    // Em erro HTTP o navegador desiste; nas quedas de rede ele religa sozinho.
    if (fonte?.readyState !== EventSource.CLOSED) return;
    fonte = null;
    religar = setTimeout(ligar, 10_000);
  });
}

function pausar() {
  clearTimeout(religar);
  fonte?.close();
  fonte = null;
}

function desligar() {
  pausar();
  fecharParada();
  camadaOnibus.clearLayers();
  onibus.clear();
  atual = null;
}

// Aba escondida não precisa de posições: sem ninguém olhando, o servidor para de consultar.
document.addEventListener('visibilitychange', () => (document.hidden ? pausar() : ligar()));

let ultimoLote = 0;
function moverOnibus(veiculos) {
  const agora = performance.now();
  const duracao = Math.min(30_000, ultimoLote ? agora - ultimoLote : 5000);
  ultimoLote = agora;
  const presentes = new Set();
  for (const v of veiculos) {
    presentes.add(v.prefixo);
    const para = L.latLng(v.latitude, v.longitude);
    const o = onibus.get(v.prefixo);
    if (!o) {
      const marcador = L.marker(para, { icon: ICONE, alt: `Ônibus ${v.prefixo}`, zIndexOffset: 500 })
        .bindTooltip(`Ônibus ${v.prefixo.replace(/\D/g, '')}${v.acessivel ? ', acessível' : ''}`)
        .addTo(camadaOnibus);
      onibus.set(v.prefixo, { marcador, de: para, para, inicio: agora, duracao });
      continue;
    }
    const de = o.marcador.getLatLng();
    // Um salto grande é correção do GPS, não movimento.
    Object.assign(o, { de: de.distanceTo(para) > 1500 ? para : de, para, inicio: agora, duracao });
    if (semMovimento.matches) o.marcador.setLatLng(para);
  }
  for (const [prefixo, o] of onibus)
    if (!presentes.has(prefixo)) {
      o.marcador.remove();
      onibus.delete(prefixo);
    }
}

function animar(t) {
  if (!semMovimento.matches)
    for (const o of onibus.values()) {
      const f = Math.min(1, Math.max(0, (t - o.inicio) / o.duracao));
      o.marcador.setLatLng([o.de.lat + (o.para.lat - o.de.lat) * f, o.de.lng + (o.para.lng - o.de.lng) * f]);
    }
  requestAnimationFrame(animar);
}
requestAnimationFrame(animar);

// ---------- Intervalos ----------

async function mostrarIntervalos() {
  const id = atual?.id;
  if (!id) return;
  try {
    $('grafico').setAttribute('aria-busy', 'true');
    const { dados, meta } = await api(`/linhas/${id}/intervalos?tipoDia=${$('tipo-dia').value}`);
    if (atual?.id === id) desenharIntervalos($('grafico'), dados, meta.simulado);
  } catch (e) {
    $('grafico').textContent = e.message;
  } finally {
    $('grafico').removeAttribute('aria-busy');
  }
}
$('tipo-dia').addEventListener('change', () => void mostrarIntervalos());

function mostrarAba(aba) {
  for (const b of document.querySelectorAll('[data-aba]')) {
    const ativa = b.dataset.aba === aba;
    b.setAttribute('aria-pressed', String(ativa));
    $(b.dataset.aba).hidden = !ativa;
  }
  if (aba === 'intervalos') void mostrarIntervalos();
}
for (const b of document.querySelectorAll('[data-aba]'))
  b.addEventListener('click', () => mostrarAba(b.dataset.aba));

let larguraAnterior = innerWidth;
addEventListener('resize', () => {
  if (innerWidth === larguraAnterior) return;
  larguraAnterior = innerWidth;
  if (!$('intervalos').hidden) void mostrarIntervalos();
});

// ---------- Início ----------

api('/saude')
  .then(({ modo }) => {
    const simulado = modo === 'demo';
    mapa.attributionControl.addAttribution(simulado ? 'Ônibus simulados' : 'Ônibus: SPTrans');
    $('demo').hidden = !simulado;
    $('exemplos').hidden = !simulado;
  })
  .catch(() => {});
const inicial = /^#linha=(\d+)$/.exec(location.hash);
if (inicial) void abrirLinha(Number(inicial[1]));
