// Tela 3: painel do gestor.
(function () {
  const { esc, moeda, iniciais, iconeOrigem } = App;
  const $ = (id) => document.getElementById(id);
  const temGrafico = typeof Chart !== 'undefined';
  let grafico;

  $('origem').innerHTML = '<option value="">Todas</option>' +
    Object.entries(Regras.ORIGENS).map(([id, o]) => `<option value="${id}">${o.nome}</option>`).join('');
  $('area-grafico').hidden = !temGrafico;
  $('sem-grafico').hidden = temGrafico;

  function inicioDoPeriodo(agora) {
    const dias = Number($('periodo').value);
    return dias ? agora - dias * Regras.DIA : new Date(agora).setHours(0, 0, 0, 0);
  }

  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

  function desenhar(estado = App.ler(), agora = Date.now()) {
    const origem = $('origem').value;
    const i = Regras.indicadores(estado.leads, { desde: inicioDoPeriodo(agora), origem }, agora);

    const cards = [
      ['Leads recebidos', i.recebidos, $('periodo').selectedOptions[0].text],
      [`Resposta em ${CONFIG.prazoRetornoHoras} horas`, i.taxa === null ? 'Sem dados' : Math.round(i.taxa * 100) + '%',
        `${i.respondidosNoPrazo} de ${i.avaliados} no prazo` + (i.dentroDoPrazo ? `, ${i.dentroDoPrazo} ainda sem vencer` : '')],
      ['Funil aberto', moeda(i.valorAberto), plural(i.abertos, 'lead em negociação', 'leads em negociação')],
      ['Leads ganhos', i.ganhos, `${moeda(i.valorGanho)} em vendas`],
      ['Origem que mais gera leads', i.principais.length ? i.principais.map((o) => o.nome).join(' e ') : 'Sem dados',
        i.principais.length ? plural(i.principais[0].total, 'lead', 'leads') + (i.principais.length > 1 ? ' cada' : '') : 'Nenhum lead no período'],
    ];
    $('indicadores').innerHTML = cards.map(([t, v, d]) =>
      `<div><dt>${t}</dt><dd class="numero">${v}</dd><dd class="detalhe">${d}</dd></div>`).join('');

    $('tabela-origem').innerHTML = `<thead><tr><th>Origem</th><th>Leads</th><th>Ganhos</th><th>Valor ganho</th></tr></thead><tbody>${
      i.porOrigem.map((o) => `<tr${origem && origem !== o.id ? ' class="fora"' : ''}><th scope="row">${iconeOrigem(o.id).replace(/<span class="so-leitor">.*?<\/span>/, '')} ${o.nome}</th><td>${o.total}</td><td>${o.ganhos}</td><td>${moeda(o.valorGanho)}</td></tr>`).join('')}</tbody>`;

    $('tabela-vendedores').innerHTML = `<thead><tr><th>Nome</th><th>Ativos</th><th>Atrasados</th><th>Em aberto</th></tr></thead><tbody>${
      i.vendedores.map((v) => `<tr><th scope="row"><span class="avatar">${esc(iniciais(v.nome))}</span> ${esc(v.nome)}</th><td>${v.ativos}</td><td>${v.atrasados ? `<span class="tem-atraso">${v.atrasados}</span>` : '0'}</td><td>${moeda(v.valorAberto)}</td></tr>`).join('')}</tbody>`;

    if (temGrafico) desenharGrafico(i.porOrigem, origem);
  }

  // Escreve o total na ponta de cada barra.
  const rotulos = {
    id: 'rotulos',
    afterDatasetsDraw(chart) {
      const { ctx, data } = chart;
      ctx.save();
      ctx.font = '600 14px Figtree, sans-serif';
      ctx.fillStyle = '#17211e';
      ctx.textBaseline = 'middle';
      chart.getDatasetMeta(0).data.forEach((barra, n) => ctx.fillText(data.datasets[0].data[n], barra.x + 8, barra.y));
      ctx.restore();
    },
  };

  function desenharGrafico(dados, origem) {
    const valores = dados.map((o) => o.total);
    // Uma cor só: o nome já identifica a origem. O filtro apaga as demais.
    const cores = dados.map((o) => (!origem || o.id === origem ? '#1f6b58' : '#cbd5d1'));
    $('grafico').setAttribute('aria-label', 'Leads por origem: ' + dados.map((o) => `${o.nome} ${o.total}`).join(', '));
    if (grafico) {
      const conjunto = grafico.data.datasets[0];
      // O painel se atualiza a cada 10 s; só redesenha se algo mudou.
      if (String(conjunto.data) === String(valores) && String(conjunto.backgroundColor) === String(cores)) return;
      conjunto.data = valores;
      conjunto.backgroundColor = cores;
      grafico.update();
      return;
    }
    grafico = new Chart($('grafico'), {
      type: 'bar',
      data: { labels: dados.map((o) => o.nome), datasets: [{ label: 'Leads', data: valores, backgroundColor: cores, borderRadius: 4, barThickness: 22 }] },
      plugins: [rotulos],
      options: {
        indexAxis: 'y',
        maintainAspectRatio: false,
        layout: { padding: { right: 32 } },
        animation: matchMedia('(prefers-reduced-motion: reduce)').matches ? false : { duration: 400 },
        interaction: { mode: 'nearest', axis: 'y', intersect: false },
        plugins: { legend: { display: false }, tooltip: { displayColors: false } },
        scales: {
          x: { beginAtZero: true, display: false },
          y: { grid: { display: false }, border: { display: false }, ticks: { color: '#17211e', font: { family: 'Figtree, sans-serif', size: 14 } } },
        },
      },
    });
  }

  $('periodo').addEventListener('change', () => desenhar());
  $('origem').addEventListener('change', () => desenhar());
  App.iniciar(desenhar);
})();
