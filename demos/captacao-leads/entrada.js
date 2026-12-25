// Tela 1: simulador de entrada de leads.
(function () {
  const { esc, moeda, dataHora, haQuanto, vendedor, iniciais, icone, iconeOrigem } = App;
  const $ = (id) => document.getElementById(id);

  document.querySelectorAll('#canais button').forEach((b) => {
    b.insertAdjacentHTML('afterbegin', iconeOrigem(b.dataset.origem));
    b.querySelector('.so-leitor').remove(); // o texto do botão já diz o canal
    b.addEventListener('click', () => App.alterar((estado, agora) =>
      Regras.receber(estado, Simulador.gerar(b.dataset.origem, estado.leads), agora)));
  });

  // O botão de duplicidade usa o último lead que chegou pelo simulador e ainda tem canal livre.
  function alvoRepetido(estado) {
    for (const e of estado.entradas) {
      const lead = estado.leads.find((l) => l.id === e.leadId);
      if (lead && lead.origens.length < 4) return lead;
    }
    return Regras.ordenar(estado.leads, Date.now()).find((l) => l.origens.length < 4) || estado.leads[0];
  }

  $('repetir').addEventListener('click', () => App.alterar((estado, agora) =>
    Regras.receber(estado, Simulador.repetir(alvoRepetido(estado), estado.leads), agora)));

  function chegada(e, estado, agora) {
    const lead = estado.leads.find((l) => l.id === e.leadId);
    const nova = agora - e.em < 1500 ? ' nova' : '';
    const resultado = e.duplicado
      ? `<p class="resultado repetido">${icone('juntar')}<span>Contato repetido (${e.motivo}). ${e.reaberto ? 'Lead reaberto' : 'Reunido ao lead'} de <strong>${esc(lead.nome)}</strong>, com ${esc(vendedor(lead.responsavel).nome)}.</span></p>`
      : `<p class="resultado"><span class="avatar">${esc(iniciais(vendedor(lead.responsavel).nome))}</span><span><strong>${esc(vendedor(lead.responsavel).nome)}</strong> ${lead.aguardandoDesde ? `deve responder até ${dataHora(Regras.prazoFinal(lead))}` : 'já deu retorno'}.</span></p>`;
    return `<li class="chegada${nova}">
      <div class="chegada-topo">${iconeOrigem(e.origem)}<strong>${esc(e.nome)}</strong><time>${haQuanto(agora - e.em)}</time></div>
      <blockquote>${esc(e.mensagem)}</blockquote>
      <p class="detalhe">${esc(e.interesse)}, orçamento estimado de ${moeda(e.orcamento)}${e.telefone ? `, ${esc(e.telefone)}` : ''}</p>
      ${resultado}
      <a href="quadro.html?lead=${e.leadId}">Ver no quadro</a>
    </li>`;
  }

  App.iniciar((estado, agora) => {
    const alvo = alvoRepetido(estado);
    $('repetir').innerHTML = `${icone('juntar')} Repetir contato de ${esc(alvo.nome)}`;
    $('explica-repetir').textContent = 'O mesmo cliente escreve por outro canal. O sistema reconhece o nome ou o telefone e não cria outro lead.';

    const vez = Regras.vendedorDaVez(estado).id;
    $('rodizio').innerHTML = CONFIG.vendedores.map((v) => {
      const ativos = estado.leads.filter((l) => l.responsavel === v.id && Regras.estaAberto(l)).length;
      return `<li${v.id === vez ? ' class="vez"' : ''}><span class="avatar">${esc(iniciais(v.nome))}</span>
        <span>${esc(v.nome)}<small>${ativos} leads ativos</small></span>${v.id === vez ? '<em>Recebe o próximo</em>' : ''}</li>`;
    }).join('');

    $('chegadas').innerHTML = estado.entradas.slice(0, 6).map((e) => chegada(e, estado, agora)).join('') ||
      '<li class="vazio">Nenhuma mensagem nova ainda. Clique em um dos canais para ver o lead aparecer aqui e no quadro.</li>';

    const ultimo = estado.entradas[0];
    $('mini-quadro').innerHTML = Regras.ETAPAS.map((et) => {
      const leads = Regras.ordenar(estado.leads.filter((l) => l.etapa === et.id), agora);
      return `<div><span class="mini-nome">${et.nome}</span><strong>${leads.length}</strong><div class="mini-cartoes">${leads.map((l) =>
        `<i class="${Regras.estaAtrasado(l, agora) ? 'atrasado' : ''}${ultimo && ultimo.leadId === l.id && agora - ultimo.em < 60000 ? ' recente' : ''}"></i>`).join('')}</div></div>`;
    }).join('');
  }).then(() => {
    // Um clique antes de os dados carregarem se perderia.
    document.querySelectorAll('.simulador button').forEach((b) => { b.disabled = false; });
  });
})();
