const NS = 'http://www.w3.org/2000/svg';
const el = (nome, atributos = {}, texto) => {
  const e = document.createElementNS(NS, nome);
  for (const [k, v] of Object.entries(atributos)) e.setAttribute(k, v);
  if (texto !== undefined) e.textContent = texto;
  return e;
};
const html = (nome, texto, classe) => {
  const e = document.createElement(nome);
  if (texto !== undefined) e.textContent = texto;
  if (classe) e.className = classe;
  return e;
};
const minutos = (n) => `${n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} min`;
const REGULARIDADE = { alta: 'regularidade alta', media: 'regularidade média', baixa: 'regularidade baixa' };
const faixa = (h) => `${String(h).padStart(2, '0')}h às ${String((h + 1) % 24).padStart(2, '0')}h`;

/** Barras do intervalo médio por hora, com dica ao passar o mouse e tabela equivalente. */
export function desenharIntervalos(alvo, { faixas, geral, diasComDados }, simulado) {
  alvo.replaceChildren();
  if (!geral) {
    alvo.append(
      html(
        'p',
        'Ainda não há histórico desta linha para estes dias. Ele é gravado só para as linhas monitoradas.',
      ),
    );
    return;
  }
  alvo.append(
    html('h3', `Em média, um ônibus a cada ${minutos(geral.mediaMinutos)}`),
    html(
      'p',
      `Minutos entre um ônibus e o seguinte, por hora. Calculado com ${diasComDados} ${diasComDados === 1 ? 'dia' : 'dias'} de dados.` +
        (simulado ? ' Dados simulados.' : ''),
    ),
  );

  const L = alvo.clientWidth || 340;
  const A = 190;
  const m = { topo: 8, base: 24, esq: 26 };
  const maximo = Math.max(...faixas.map((f) => f.mediaMinutos));
  const passo = [5, 10, 15, 20, 30, 60].find((p) => maximo / p <= 4) ?? 60;
  const teto = Math.ceil(maximo / passo) * passo;
  const y = (v) => A - m.base - (v / teto) * (A - m.base - m.topo);
  const largura = (L - m.esq) / 24;
  const horaAtual = Number(
    new Intl.DateTimeFormat('en-GB', { hour: '2-digit', timeZone: 'America/Sao_Paulo' }).format(new Date()),
  );

  const svg = el('svg', {
    viewBox: `0 0 ${L} ${A}`,
    height: A,
    role: 'img',
    'aria-label': 'Gráfico do intervalo médio por hora. Os valores estão na tabela abaixo.',
  });
  for (let v = 0; v <= teto; v += passo) {
    svg.append(
      el('line', { class: 'grade', x1: m.esq, x2: L, y1: y(v), y2: y(v) }),
      el('text', { class: 'eixo', x: m.esq - 6, y: y(v) + 4, 'text-anchor': 'end' }, v),
    );
  }
  for (const h of [0, 6, 12, 18])
    svg.append(
      el(
        'text',
        { class: 'eixo', x: m.esq + (h + 0.5) * largura, y: A - 6, 'text-anchor': 'middle' },
        `${h}h`,
      ),
    );

  const dica = html('div', undefined, 'dica');
  dica.hidden = true;
  for (const f of faixas) {
    const x = m.esq + f.hora * largura + 1;
    const w = largura - 2;
    const topo = y(f.mediaMinutos);
    const r = Math.min(4, w / 2, y(0) - topo);
    svg.append(
      el('path', {
        class: f.hora === horaAtual ? 'barra agora' : 'barra',
        d: `M${x} ${y(0)}V${topo + r}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}V${y(0)}Z`,
      }),
    );
    const area = el('rect', {
      class: 'alvo',
      x: x - 1,
      y: m.topo,
      width: largura,
      height: A - m.base - m.topo,
    });
    area.addEventListener('pointerenter', () => {
      dica.replaceChildren(
        html('b', minutos(f.mediaMinutos)),
        `${faixa(f.hora)}${f.hora === horaAtual ? ' (agora)' : ''}`,
        html('br'),
        f.regularidade ? `${REGULARIDADE[f.regularidade]}, ±${minutos(f.desvioMinutos)}` : 'uma medição só',
      );
      dica.hidden = false;
      dica.style.left = `${Math.max(0, Math.min(L - 176, x + w / 2 - 88))}px`;
      dica.style.top = `${svg.getBoundingClientRect().top - alvo.getBoundingClientRect().top}px`;
    });
    area.addEventListener('pointerleave', () => (dica.hidden = true));
    svg.append(area);
  }
  alvo.append(svg, dica);

  const tabela = html('table');
  const cabeca = tabela.createTHead().insertRow();
  for (const t of ['Hora', 'Média', 'Variação', 'Medições']) {
    const th = html('th', t);
    th.scope = 'col';
    cabeca.append(th);
  }
  const corpo = tabela.createTBody();
  for (const f of faixas) {
    const linha = corpo.insertRow();
    const th = html('th', faixa(f.hora));
    th.scope = 'row';
    linha.append(
      th,
      html('td', minutos(f.mediaMinutos)),
      html('td', f.desvioMinutos === null ? 'sem dado' : `±${minutos(f.desvioMinutos)}`),
      html('td', f.amostras.toLocaleString('pt-BR')),
    );
  }
  const detalhes = html('details');
  detalhes.append(html('summary', 'Ver em tabela'), tabela);
  alvo.append(detalhes);
}
