// Tela 2: quadro de vendas, com arrastar e soltar e painel do lead.
(function () {
  const { esc, moeda, duracao, haQuanto, dataHora, vendedor, iniciais, icone, iconeOrigem, avisar } = App;
  const $ = (id) => document.getElementById(id);
  const parametros = new URLSearchParams(location.search);
  const quadro = $('quadro');
  const painel = $('painel');
  const filtro = { ver: parametros.get('ver') || '', vendedor: '' };
  let aberto = null; // id do lead no painel lateral
  let arrasto = null;

  // ---------------------------------------------------------------- Quadro

  quadro.innerHTML = Regras.ETAPAS.map((e) => `
    <section class="coluna" data-etapa="${e.id}" aria-label="${e.nome}">
      <header><h2>${e.nome}</h2><span class="contagem"></span><span class="total"></span></header>
      <ul></ul>
    </section>`).join('');

  $('filtro-vendedor').innerHTML = '<option value="">Todos</option>' +
    CONFIG.vendedores.map((v) => `<option value="${esc(v.id)}">${esc(v.nome)}</option>`).join('');
  $('filtro-vendedor').addEventListener('change', (e) => { filtro.vendedor = e.target.value; redesenhar(); });
  $('filtro-alerta').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) { filtro.ver = b.dataset.ver; redesenhar(); }
  });

  function cartao(l, agora) {
    const atrasado = Regras.estaAtrasado(l, agora);
    const frio = !atrasado && Regras.estaFrio(l, agora);
    const v = vendedor(l.responsavel);
    let situacao = '';
    if (atrasado) {
      situacao = `<p class="faixa">${icone('alerta')} Atrasado há ${duracao(agora - Regras.prazoFinal(l))}</p>`;
    } else if (l.aguardandoDesde != null) {
      const resta = Regras.prazoFinal(l) - agora;
      const parte = Math.max(2, (resta / (CONFIG.prazoRetornoHoras * Regras.HORA)) * 100);
      situacao = `<div class="prazo"><span>Responder em ${duracao(resta)}</span><div><i style="width:${parte}%"></i></div></div>`;
    } else if (frio) {
      situacao = `<p class="frio">${icone('frio')} Sem conversa há ${duracao(agora - Regras.ultimaInteracao(l))}</p>`;
    } else if (l.proximaAcao && Regras.estaAberto(l)) {
      const venceu = l.proximaAcao.em < agora;
      situacao = `<p class="agenda${venceu ? ' vencida' : ''}">${esc(l.proximaAcao.texto)}, ${venceu ? 'era para ' : ''}${dataHora(l.proximaAcao.em)}</p>`;
    }
    return `<li class="cartao${atrasado ? ' atrasado' : ''}${agora - l.criadoEm < 60000 ? ' recente' : ''}" data-id="${l.id}" tabindex="0" role="button" aria-label="Abrir ${esc(l.nome)}${atrasado ? ', atrasado' : ''}">
      ${atrasado ? situacao : ''}
      <div class="c-topo"><strong>${esc(l.nome)}</strong><span class="valor">${moeda(l.orcamento)}</span></div>
      <p class="c-interesse">${l.origens.map(iconeOrigem).join('')}${esc(l.interesse)}</p>
      ${atrasado ? '' : situacao}
      <div class="c-pe"><span class="avatar">${esc(iniciais(v.nome))}</span><span>${esc(v.nome)}</span><time title="Última ação">${haQuanto(agora - l.ultimaAcaoEm)}</time></div>
    </li>`;
  }

  function redesenhar(estado = App.ler(), agora = Date.now()) {
    if (arrasto) return; // não mexe no quadro durante o arrasto
    const base = estado.leads.filter((l) => !filtro.vendedor || l.responsavel === filtro.vendedor);
    const atrasados = base.filter((l) => Regras.estaAtrasado(l, agora));
    const frios = base.filter((l) => Regras.estaFrio(l, agora));
    const visiveis = filtro.ver === 'atrasados' ? atrasados : filtro.ver === 'frios' ? frios : base;

    document.querySelectorAll('#filtro-alerta button').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.ver === filtro.ver);
      if (b.dataset.ver === 'atrasados') b.textContent = `Atrasados (${atrasados.length})`;
      if (b.dataset.ver === 'frios') b.textContent = `Frios (${frios.length})`;
    });

    const foco = document.activeElement.closest && document.activeElement.closest('.cartao');
    const idFoco = foco && foco.dataset.id;
    quadro.querySelectorAll('.coluna').forEach((col) => {
      const leads = Regras.ordenar(visiveis.filter((l) => l.etapa === col.dataset.etapa), agora);
      col.querySelector('.contagem').textContent = leads.length;
      col.querySelector('.total').textContent = moeda(leads.reduce((t, l) => t + l.orcamento, 0));
      const lista = col.querySelector('ul');
      const rolagem = lista.scrollTop;
      lista.innerHTML = leads.map((l) => cartao(l, agora)).join('') || '<li class="vazio">Nenhum lead aqui.</li>';
      lista.scrollTop = rolagem;
    });
    if (idFoco) quadro.querySelector(`[data-id="${idFoco}"]`)?.focus({ preventScroll: true });
    if (aberto) desenharPainel(estado.leads.find((l) => l.id === aberto), agora);
  }

  function moverLead(id, etapa) {
    App.alterar((estado, agora) => {
      const lead = estado.leads.find((l) => l.id === id);
      if (Regras.mover(lead, etapa, agora)) avisar(`${lead.nome} foi para ${Regras.nomeEtapa(etapa)}.`);
    });
  }

  // ---------------------------------------------------------------- Arrastar e soltar
  // Usa Pointer Events porque o arrastar nativo do HTML não funciona em telas de toque.
  // Mouse: arrasta após 6 px. Toque: segure o cartão por um instante, para não atrapalhar a rolagem.

  let ignorarClique = false;

  quadro.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.cartao');
    if (!el || e.button !== 0 || arrasto) return;
    ignorarClique = false;
    arrasto = { el, id: el.dataset.id, x: e.clientX, y: e.clientY, toque: e.pointerType !== 'mouse', ponteiro: e.pointerId };
    if (arrasto.toque) arrasto.espera = setTimeout(() => iniciarArrasto(), 300);
  });

  function iniciarArrasto() {
    const r = arrasto.el.getBoundingClientRect();
    const fantasma = arrasto.el.cloneNode(true);
    fantasma.classList.add('fantasma');
    fantasma.removeAttribute('data-id');
    Object.assign(fantasma.style, { width: r.width + 'px', left: r.left + 'px', top: r.top + 'px' });
    document.body.append(fantasma);
    Object.assign(arrasto, { ativo: true, fantasma, xAtual: arrasto.x, yAtual: arrasto.y });
    arrasto.el.classList.add('arrastando');
    document.body.classList.add('em-arrasto');
    if (arrasto.toque && navigator.vibrate) navigator.vibrate(15);
    acompanhar();
  }

  // Posiciona o cartão, marca a coluna de destino e rola o quadro perto das bordas.
  function acompanhar(instante = performance.now()) {
    if (!arrasto || !arrasto.ativo) return;
    // 450 px por segundo, igual em telas de 60 ou 120 Hz.
    const passo = Math.min(20, Math.max(0, instante - (arrasto.instante || instante)) * 0.45);
    arrasto.instante = instante;
    const { xAtual: x, yAtual: y } = arrasto;
    arrasto.fantasma.style.transform = `translate(${x - arrasto.x}px, ${y - arrasto.y}px) rotate(1.5deg)`;
    const r = quadro.getBoundingClientRect();
    if (x > r.right - 48) quadro.scrollLeft += passo;
    if (x < r.left + 48) quadro.scrollLeft -= passo;
    const alvo = document.elementFromPoint(x, y)?.closest('.coluna') || null;
    if (alvo !== arrasto.alvo) {
      arrasto.alvo?.classList.remove('alvo');
      alvo?.classList.add('alvo');
      arrasto.alvo = alvo;
    }
    arrasto.quadroAnimacao = requestAnimationFrame(acompanhar);
  }

  addEventListener('pointermove', (e) => {
    if (!arrasto || e.pointerId !== arrasto.ponteiro) return;
    const distancia = Math.hypot(e.clientX - arrasto.x, e.clientY - arrasto.y);
    if (!arrasto.ativo) {
      if (arrasto.toque) { if (distancia > 10) encerrar(false); return; }
      if (distancia < 6) return;
      iniciarArrasto();
    }
    arrasto.xAtual = e.clientX;
    arrasto.yAtual = e.clientY;
  });

  function encerrar(soltou) {
    if (!arrasto) return;
    const a = arrasto;
    arrasto = null;
    clearTimeout(a.espera);
    if (!a.ativo) return;
    cancelAnimationFrame(a.quadroAnimacao);
    a.fantasma.remove();
    a.el.classList.remove('arrastando');
    document.body.classList.remove('em-arrasto');
    a.alvo?.classList.remove('alvo');
    ignorarClique = true;
    const destino = soltou && document.elementFromPoint(a.xAtual, a.yAtual)?.closest('.coluna');
    if (destino) moverLead(a.id, destino.dataset.etapa);
    else redesenhar();
  }

  addEventListener('pointerup', (e) => {
    if (!arrasto || e.pointerId !== arrasto.ponteiro) return;
    if (arrasto.ativo) { arrasto.xAtual = e.clientX; arrasto.yAtual = e.clientY; }
    encerrar(true);
  });
  addEventListener('pointercancel', () => encerrar(false));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') encerrar(false); });
  quadro.addEventListener('touchmove', (e) => { if (arrasto && arrasto.ativo) e.preventDefault(); }, { passive: false });
  quadro.addEventListener('contextmenu', (e) => { if (arrasto && arrasto.toque) e.preventDefault(); });

  quadro.addEventListener('click', (e) => {
    const el = e.target.closest('.cartao');
    if (ignorarClique) { ignorarClique = false; return; }
    if (el) abrirPainel(el.dataset.id);
  });
  quadro.addEventListener('keydown', (e) => {
    if (!['Enter', ' '].includes(e.key) || !e.target.matches('.cartao')) return;
    e.preventDefault();
    abrirPainel(e.target.dataset.id);
  });

  // ---------------------------------------------------------------- Painel do lead

  $('p-fechar').innerHTML = icone('fechar');
  $('p-etapa').innerHTML = Regras.ETAPAS.map((e) => `<option value="${e.id}">${e.nome}</option>`).join('');
  $('p-vendedor').innerHTML = CONFIG.vendedores.map((v) => `<option value="${esc(v.id)}">${esc(v.nome)}</option>`).join('');

  const paraCampoData = (ms) => {
    const d = new Date(ms);
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  };

  let modeloAtual = '';
  function carregarModelo(lead) {
    modeloAtual = Regras.montarMensagem(lead);
    $('p-mensagem').value = modeloAtual;
  }

  function abrirPainel(id) {
    const lead = App.ler().leads.find((l) => l.id === id);
    if (!lead) return;
    aberto = id;
    ['f-mensagem', 'f-acao', 'f-nota'].forEach((f) => $(f).reset());
    carregarModelo(lead);
    const amanha = new Date();
    amanha.setDate(amanha.getDate() + 1);
    amanha.setHours(10, 0, 0, 0);
    $('p-acao-data').value = paraCampoData(amanha.getTime());
    $('p-canal').innerHTML = '';
    desenharPainel(lead, Date.now());
    if (!painel.open) painel.showModal();
    painel.querySelector('.p-corpo').scrollTop = 0;
    $('p-nome').focus();
  }

  // Atualiza só o que é leitura. Os textos em edição não são tocados.
  function desenharPainel(l, agora) {
    $('p-nome').textContent = l.nome;
    $('p-resumo').innerHTML = `${l.origens.map((o) => iconeOrigem(o)).join('')} ${esc(l.interesse)}, ${moeda(l.orcamento)}<br>
      ${l.telefone ? esc(l.telefone) : 'Sem telefone'}. Primeiro contato: ${Regras.ORIGENS[l.origens[0]].nome}, ${dataHora(l.criadoEm)}.`;
    $('p-etapa').value = l.etapa;
    $('p-vendedor').value = l.responsavel;
    $('p-titulo-mensagem').textContent = l.primeiraRespostaEm ? 'Mensagem de acompanhamento' : `Primeira resposta: ${l.interesse}`;

    const canais = l.origens.join();
    if ($('p-canal').dataset.canais !== canais || !$('p-canal').options.length) {
      $('p-canal').dataset.canais = canais;
      $('p-canal').innerHTML = l.origens.map((o) => `<option value="${o}">${o === 'site' ? 'E-mail do formulário' : Regras.ORIGENS[o].nome}</option>`).join('');
      const ultima = l.historico.filter((h) => h.tipo === 'recebida').at(-1);
      if (ultima) $('p-canal').value = ultima.origem;
    }

    let alerta = '';
    if (Regras.estaAtrasado(l, agora)) {
      alerta = `<div class="alerta atrasado">${icone('alerta')}<p><strong>Retorno atrasado há ${duracao(agora - Regras.prazoFinal(l))}.</strong> O prazo era ${dataHora(Regras.prazoFinal(l))}. Envie a mensagem abaixo para encerrar o alerta.</p></div>`;
    } else if (l.aguardandoDesde != null) {
      alerta = `<div class="alerta">${icone('alerta')}<p>Responder até ${dataHora(Regras.prazoFinal(l))}.</p></div>`;
    } else if (Regras.estaFrio(l, agora)) {
      alerta = `<div class="alerta frio">${icone('frio')}<div><p><strong>Lead frio: sem conversa há ${duracao(agora - Regras.ultimaInteracao(l))}.</strong> Agende um novo contato ou mova para Perdido.</p>
        <div class="acoes"><button type="button" class="botao" data-sugestao="agendar">Agendar novo contato</button><button type="button" class="botao" data-sugestao="perdido">Mover para Perdido</button></div></div></div>`;
    }
    // Só troca o HTML se mudou, para não tirar o foco de um botão.
    if ($('p-alerta').dataset.html !== alerta) { $('p-alerta').dataset.html = alerta; $('p-alerta').innerHTML = alerta; }

    const a = l.proximaAcao;
    const acao = a ? `<p class="acao-atual${a.em < agora ? ' vencida' : ''}"><span><strong>${esc(a.texto)}</strong><br>${a.em < agora ? 'Venceu ' : ''}${dataHora(a.em)}</span><button type="button" class="botao" id="p-concluir">Concluir</button></p>` : '';
    if ($('p-acao-atual').dataset.html !== acao) { $('p-acao-atual').dataset.html = acao; $('p-acao-atual').innerHTML = acao; }

    $('p-notas').innerHTML = l.notas.slice().reverse()
      .map((n) => `<li>${esc(n.texto)}<time>${dataHora(n.em)}</time></li>`).join('');

    const rotulo = (h) => ({
      recebida: () => `${iconeOrigem(h.origem)} Cliente, pelo ${Regras.ORIGENS[h.origem].nome.replace('Site', 'site')}`,
      enviada: () => `${iconeOrigem(h.origem)} Equipe, ${h.origem === 'site' ? 'por e-mail' : 'pelo ' + Regras.ORIGENS[h.origem].nome}`,
    }[h.tipo]?.() || '');
    $('p-historico').innerHTML = l.historico.slice().reverse().map((h) => `
      <li class="h-${h.tipo}">${rotulo(h) ? `<div class="h-quem">${rotulo(h)}</div>` : ''}
        <p>${esc(h.texto)}${h.para ? ` (${dataHora(h.para)})` : ''}</p><time>${dataHora(h.em)}</time></li>`).join('');
  }

  // Aplica uma mudança ao lead aberto.
  const noLead = (fn) => App.alterar((estado, agora) => fn(estado.leads.find((l) => l.id === aberto), agora));

  $('p-fechar').addEventListener('click', () => painel.close());
  painel.addEventListener('close', () => {
    const id = aberto;
    aberto = null;
    quadro.querySelector(`[data-id="${id}"]`)?.focus();
  });
  // Clique fora do painel fecha. O alvo só é o próprio dialog quando o clique cai no fundo.
  painel.addEventListener('mousedown', (e) => {
    if (e.target === painel && e.clientX < painel.getBoundingClientRect().left) painel.close();
  });

  $('p-etapa').addEventListener('change', (e) => moverLead(aberto, e.target.value));
  $('p-vendedor').addEventListener('change', (e) => noLead((l, agora) => {
    Regras.trocarResponsavel(l, e.target.value, agora);
    // Atualiza a assinatura do modelo, a menos que o texto já tenha sido editado.
    if ($('p-mensagem').value === modeloAtual) carregarModelo(l);
    avisar(`${l.nome} agora está com ${vendedor(l.responsavel).nome}.`);
  }));

  $('f-mensagem').addEventListener('submit', (e) => {
    e.preventDefault();
    const texto = $('p-mensagem').value.trim();
    if (!texto) return;
    noLead((l, agora) => {
      const eraNovo = l.etapa === 'novo';
      Regras.registrarEnvio(l, texto, $('p-canal').value, agora);
      carregarModelo(l);
      avisar(eraNovo ? 'Mensagem registrada. O lead passou para Em contato.' : 'Mensagem registrada no histórico.');
    });
  });

  $('f-acao').addEventListener('submit', (e) => {
    e.preventDefault();
    const texto = $('p-acao').value.trim();
    const em = new Date($('p-acao-data').value).getTime();
    if (!texto) return;
    if (!(em > Date.now())) { avisar('Escolha uma data e um horário no futuro.'); $('p-acao-data').focus(); return; }
    noLead((l, agora) => Regras.agendar(l, texto, em, agora));
    $('p-acao').value = '';
    avisar(`Agendado para ${dataHora(em)}.`);
  });

  $('f-nota').addEventListener('submit', (e) => {
    e.preventDefault();
    const texto = $('p-nota').value.trim();
    if (!texto) return;
    noLead((l, agora) => Regras.anotar(l, texto, agora));
    $('p-nota').value = '';
    avisar('Nota salva.');
  });

  painel.addEventListener('click', (e) => {
    const sugestao = e.target.closest('[data-sugestao]')?.dataset.sugestao;
    if (sugestao === 'perdido') moverLead(aberto, 'perdido');
    if (sugestao === 'agendar') {
      if (!$('p-acao').value) $('p-acao').value = 'Retomar a conversa';
      $('p-acao').scrollIntoView({ block: 'center' });
      $('p-acao').focus();
    }
    if (e.target.id === 'p-concluir') {
      noLead((l, agora) => Regras.concluirAcao(l, agora));
      avisar('Ação concluída.');
    }
  });

  App.iniciar(redesenhar).then(() => {
    if (parametros.get('lead')) abrirPainel(parametros.get('lead'));
  });
})();
