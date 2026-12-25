// Regras de negócio do CRM: atribuição, prazo de retorno, duplicidade e alertas.
// Este arquivo não mexe na tela nem no localStorage. Por isso os testes o executam direto no Node.
(function () {
  const HORA = 3600000;
  const DIA = 24 * HORA;

  const ETAPAS = [
    { id: 'novo', nome: 'Novo' },
    { id: 'contato', nome: 'Em contato' },
    { id: 'proposta', nome: 'Proposta enviada' },
    { id: 'ganho', nome: 'Ganho' },
    { id: 'perdido', nome: 'Perdido' },
  ];

  const ORIGENS = {
    instagram: { nome: 'Instagram', entrada: 'DM no Instagram' },
    facebook: { nome: 'Facebook', entrada: 'Comentário no Facebook' },
    whatsapp: { nome: 'WhatsApp', entrada: 'Mensagem no WhatsApp' },
    site: { nome: 'Site', entrada: 'Formulário do site' },
  };

  const nomeEtapa = (id) => ETAPAS.find((e) => e.id === id).nome;
  const estaAberto = (lead) => ['novo', 'contato', 'proposta'].includes(lead.etapa);
  const prazoMs = () => CONFIG.prazoRetornoHoras * HORA;

  function estadoVazio() {
    return { versao: 1, proximoVendedor: 0, proximoId: 1, leads: [], entradas: [] };
  }

  function registrar(lead, evento) {
    lead.historico.push(evento);
    lead.ultimaAcaoEm = Math.max(lead.ultimaAcaoEm || 0, evento.em);
  }

  // ---------------------------------------------------------------- Regra 1: atribuição por rodízio

  function vendedorDaVez(estado) {
    return CONFIG.vendedores[estado.proximoVendedor % CONFIG.vendedores.length];
  }

  function atribuir(estado) {
    const vendedor = vendedorDaVez(estado);
    estado.proximoVendedor = (estado.proximoVendedor + 1) % CONFIG.vendedores.length;
    return vendedor;
  }

  // Se um vendedor sair do config.js, os leads dele voltam para o rodízio.
  function redistribuirOrfaos(estado) {
    const ids = new Set(CONFIG.vendedores.map((v) => v.id));
    const orfaos = estado.leads.filter((l) => !ids.has(l.responsavel));
    orfaos.forEach((l) => { l.responsavel = atribuir(estado).id; });
    return orfaos.length;
  }

  // ---------------------------------------------------------------- Regra 2: prazo de retorno
  // "aguardandoDesde" guarda o momento da mensagem do cliente que ainda está sem resposta.

  function prazoFinal(lead) {
    return lead.aguardandoDesde == null ? null : lead.aguardandoDesde + prazoMs();
  }

  function estaAtrasado(lead, agora) {
    const fim = prazoFinal(lead);
    return fim !== null && agora > fim;
  }

  // Atrasados primeiro (o mais antigo no topo); depois, a movimentação mais recente.
  function ordenar(leads, agora) {
    return [...leads].sort((a, b) => {
      const aa = estaAtrasado(a, agora);
      const bb = estaAtrasado(b, agora);
      if (aa !== bb) return aa ? -1 : 1;
      if (aa) return a.aguardandoDesde - b.aguardandoDesde;
      return b.ultimaAcaoEm - a.ultimaAcaoEm;
    });
  }

  // ---------------------------------------------------------------- Regra 3: duplicidade

  function normalizarNome(nome) {
    return (nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/\s+/g, ' ').trim();
  }

  function normalizarTelefone(telefone) {
    let d = (telefone || '').replace(/\D/g, '');
    if (d.length >= 12 && d.startsWith('55')) d = d.slice(2); // remove o código do Brasil
    return d;
  }

  function encontrarDuplicado(leads, entrada) {
    const tel = normalizarTelefone(entrada.telefone);
    const nome = normalizarNome(entrada.nome);
    // O telefone identifica melhor a pessoa, então é conferido antes do nome.
    const porTelefone = tel && leads.find((l) => normalizarTelefone(l.telefone) === tel);
    if (porTelefone) return { lead: porTelefone, motivo: 'mesmo telefone' };
    const porNome = nome && leads.find((l) => normalizarNome(l.nome) === nome);
    if (porNome) return { lead: porNome, motivo: 'mesmo nome' };
    return null;
  }

  // Porta de entrada de todos os canais: cria um lead ou junta a mensagem a um existente.
  function receber(estado, entrada, agora) {
    const achado = encontrarDuplicado(estado.leads, entrada);
    const resultado = achado ? juntar(achado, entrada, agora) : criar(estado, entrada, agora);
    estado.entradas.unshift({
      em: agora,
      origem: entrada.origem,
      nome: entrada.nome,
      telefone: entrada.telefone || null,
      interesse: entrada.interesse,
      orcamento: entrada.orcamento,
      mensagem: entrada.mensagem,
      leadId: resultado.lead.id,
      duplicado: resultado.duplicado,
      motivo: resultado.motivo || null,
      reaberto: Boolean(resultado.reaberto),
    });
    estado.entradas.length = Math.min(estado.entradas.length, 30);
    return resultado;
  }

  function criar(estado, entrada, agora) {
    const vendedor = atribuir(estado);
    const lead = {
      id: 'lead-' + estado.proximoId++,
      nome: entrada.nome,
      telefone: entrada.telefone || null,
      origens: [entrada.origem],
      interesse: entrada.interesse,
      orcamento: entrada.orcamento,
      etapa: 'novo',
      responsavel: vendedor.id,
      criadoEm: agora,
      ultimaAcaoEm: agora,
      aguardandoDesde: agora,
      primeiraRespostaEm: null,
      proximaAcao: null,
      notas: [],
      historico: [],
    };
    registrar(lead, { tipo: 'recebida', em: agora, origem: entrada.origem, texto: entrada.mensagem });
    registrar(lead, { tipo: 'sistema', em: agora, texto: `Atribuído a ${vendedor.nome} pelo rodízio.` });
    estado.leads.push(lead);
    return { lead, duplicado: false };
  }

  function juntar({ lead, motivo }, entrada, agora) {
    const origemNova = !lead.origens.includes(entrada.origem);
    if (origemNova) lead.origens.push(entrada.origem);

    registrar(lead, { tipo: 'recebida', em: agora, origem: entrada.origem, texto: entrada.mensagem });
    registrar(lead, {
      tipo: 'sistema',
      em: agora,
      texto: `Contato repetido (${motivo}). Mensagens reunidas neste lead. Origens: ` +
        lead.origens.map((o) => ORIGENS[o].nome).join(' e ') + '.',
    });
    if (!lead.telefone && entrada.telefone) lead.telefone = entrada.telefone;

    // Um cliente perdido que volta a escrever é uma nova oportunidade.
    const reaberto = lead.etapa === 'perdido';
    if (reaberto) {
      lead.etapa = 'novo';
      registrar(lead, { tipo: 'etapa', em: agora, texto: 'Reaberto: de Perdido para Novo.' });
    }
    // Se já havia mensagem sem resposta, vale o prazo mais antigo.
    if (lead.aguardandoDesde == null) lead.aguardandoDesde = agora;
    return { lead, duplicado: true, motivo, origemNova, reaberto };
  }

  // ---------------------------------------------------------------- Regra 4: lead frio

  // Só conta conversa e mudança de etapa. Uma nota interna não aquece o lead.
  function ultimaInteracao(lead) {
    return lead.historico
      .filter((e) => ['recebida', 'enviada', 'etapa'].includes(e.tipo))
      .reduce((max, e) => Math.max(max, e.em), lead.criadoEm);
  }

  function estaFrio(lead, agora) {
    if (!estaAberto(lead)) return false;
    if (lead.proximaAcao && lead.proximaAcao.em > agora) return false; // já há contato agendado
    return agora - ultimaInteracao(lead) > CONFIG.diasLeadFrio * DIA;
  }

  // ---------------------------------------------------------------- Regra 5: mensagem padrão

  function montarMensagem(lead) {
    const modelo = lead.primeiraRespostaEm
      ? CONFIG.modeloAcompanhamento
      : CONFIG.modelos[lead.interesse] || CONFIG.modeloPadrao;
    const vendedor = CONFIG.vendedores.find((v) => v.id === lead.responsavel);
    const dados = {
      cliente: lead.nome.split(' ')[0],
      vendedor: vendedor ? vendedor.nome.split(' ')[0] : CONFIG.empresa,
      empresa: CONFIG.empresa,
    };
    return modelo.replace(/\{(cliente|vendedor|empresa)\}/g, (_, chave) => dados[chave]);
  }

  // ---------------------------------------------------------------- Ações da equipe

  function mover(lead, etapa, agora) {
    if (lead.etapa === etapa) return false;
    const antes = lead.etapa;
    lead.etapa = etapa;
    if (etapa === 'novo') {
      // Voltou para Novo sem que nada tenha sido enviado: o prazo original volta a valer.
      if (lead.retornoPorMovimento) {
        lead.aguardandoDesde = lead.retornoPorMovimento.aguardandoDesde;
        lead.primeiraRespostaEm = lead.retornoPorMovimento.primeiraRespostaEm;
        lead.retornoPorMovimento = null;
      }
    } else if (lead.aguardandoDesde != null) {
      // Mudar de etapa é uma ação sobre o lead, então encerra o alerta.
      lead.retornoPorMovimento = {
        aguardandoDesde: lead.aguardandoDesde,
        primeiraRespostaEm: lead.primeiraRespostaEm,
      };
      lead.aguardandoDesde = null;
      // Descartar um lead não conta como resposta ao cliente.
      if (!lead.primeiraRespostaEm && etapa !== 'perdido') lead.primeiraRespostaEm = agora;
    }
    registrar(lead, { tipo: 'etapa', em: agora, texto: `De ${nomeEtapa(antes)} para ${nomeEtapa(etapa)}.` });
    return true;
  }

  function registrarEnvio(lead, texto, origem, agora) {
    registrar(lead, { tipo: 'enviada', em: agora, origem, texto });
    lead.retornoPorMovimento = null;
    lead.aguardandoDesde = null;
    if (!lead.primeiraRespostaEm) lead.primeiraRespostaEm = agora;
    // Quem recebeu resposta deixa de ser novo.
    if (lead.etapa === 'novo') mover(lead, 'contato', agora);
  }

  function anotar(lead, texto, agora) {
    lead.notas.push({ em: agora, texto });
    lead.ultimaAcaoEm = agora;
  }

  function agendar(lead, texto, em, agora) {
    lead.proximaAcao = { texto, em };
    registrar(lead, { tipo: 'agenda', em: agora, texto: `Próxima ação agendada: ${texto}`, para: em });
  }

  function concluirAcao(lead, agora) {
    if (!lead.proximaAcao) return;
    registrar(lead, { tipo: 'agenda', em: agora, texto: `Ação concluída: ${lead.proximaAcao.texto}` });
    lead.proximaAcao = null;
  }

  function trocarResponsavel(lead, id, agora) {
    const vendedor = CONFIG.vendedores.find((v) => v.id === id);
    if (!vendedor || lead.responsavel === id) return;
    lead.responsavel = id;
    registrar(lead, { tipo: 'sistema', em: agora, texto: `Responsável alterado para ${vendedor.nome}.` });
  }

  // ---------------------------------------------------------------- Indicadores do gestor

  // "desde" é o início do período. A origem considerada é a do primeiro contato.
  function indicadores(todos, { desde = 0, origem = '' }, agora) {
    const noPeriodo = todos.filter((l) => l.criadoEm >= desde);
    const leads = noPeriodo.filter((l) => !origem || l.origens[0] === origem);
    const emAte24h = leads.filter((l) =>
      l.primeiraRespostaEm && l.primeiraRespostaEm - l.criadoEm <= prazoMs());
    // Quem ainda está dentro do prazo e sem resposta não entra na conta da taxa.
    const avaliados = leads.filter((l) => l.primeiraRespostaEm || agora - l.criadoEm > prazoMs());
    const abertos = leads.filter(estaAberto);
    const ganhos = leads.filter((l) => l.etapa === 'ganho');
    const soma = (lista) => lista.reduce((t, l) => t + l.orcamento, 0);

    const porOrigem = Object.keys(ORIGENS).map((id) => {
      const lista = noPeriodo.filter((l) => l.origens[0] === id);
      const g = lista.filter((l) => l.etapa === 'ganho');
      return { id, nome: ORIGENS[id].nome, total: lista.length, ganhos: g.length, valorGanho: soma(g) };
    });
    const maior = Math.max(...leads.length
      ? porOrigem.filter((o) => !origem || o.id === origem).map((o) => o.total) : [0]);

    return {
      recebidos: leads.length,
      respondidosNoPrazo: emAte24h.length,
      avaliados: avaliados.length,
      dentroDoPrazo: leads.length - avaliados.length,
      taxa: avaliados.length ? emAte24h.length / avaliados.length : null,
      abertos: abertos.length,
      valorAberto: soma(abertos),
      ganhos: ganhos.length,
      valorGanho: soma(ganhos),
      porOrigem,
      principais: maior
        ? porOrigem.filter((o) => (!origem || o.id === origem) && o.total === maior) : [],
      vendedores: CONFIG.vendedores.map((v) => {
        const meus = leads.filter((l) => l.responsavel === v.id);
        return {
          ...v,
          ativos: meus.filter(estaAberto).length,
          atrasados: meus.filter((l) => estaAtrasado(l, agora)).length,
          valorAberto: soma(meus.filter(estaAberto)),
        };
      }),
    };
  }

  // ---------------------------------------------------------------- Carga dos dados de exemplo

  // O seed usa "horas atrás" no lugar de datas fixas, para a demonstração estar sempre atual.
  function semear(seed, agora) {
    const estado = estadoVazio();
    const quando = (horas) => agora - Math.round(horas * HORA);
    // Em ordem de chegada, para que o rodízio seja o mesmo que aconteceria na vida real.
    [...seed.leads].sort((a, b) => b.chegouHaHoras - a.chegouHaHoras).forEach((s) => {
      const vendedor = atribuir(estado);
      const criadoEm = quando(s.chegouHaHoras);
      const lead = {
        id: 'lead-' + estado.proximoId++,
        nome: s.nome,
        telefone: s.telefone,
        origens: [...s.origens],
        interesse: s.interesse,
        orcamento: s.orcamento,
        etapa: s.etapa,
        responsavel: vendedor.id,
        criadoEm,
        ultimaAcaoEm: criadoEm,
        aguardandoDesde: null,
        primeiraRespostaEm: null,
        proximaAcao: s.proximaAcao
          ? { texto: s.proximaAcao.texto, em: agora + Math.round(s.proximaAcao.emHoras * HORA) } : null,
        notas: (s.notas || []).map((n) => ({ em: quando(n.haHoras), texto: n.texto })),
        historico: [],
      };
      s.historico.forEach(({ haHoras, ...evento }) => registrar(lead, { ...evento, em: quando(haHoras) }));
      lead.historico.splice(1, 0, {
        tipo: 'sistema', em: criadoEm, texto: `Atribuído a ${vendedor.nome} pelo rodízio.`,
      });
      const resposta = lead.historico.find((e) => e.tipo === 'enviada');
      lead.primeiraRespostaEm = resposta ? resposta.em : null;
      if (s.etapa === 'novo' && !resposta) lead.aguardandoDesde = criadoEm;
      lead.notas.forEach((n) => { lead.ultimaAcaoEm = Math.max(lead.ultimaAcaoEm, n.em); });
      estado.leads.push(lead);
    });
    return estado;
  }

  globalThis.Regras = {
    HORA, DIA, ETAPAS, ORIGENS, nomeEtapa, estaAberto, estadoVazio, vendedorDaVez, redistribuirOrfaos,
    prazoFinal, estaAtrasado, ordenar, normalizarNome, normalizarTelefone, encontrarDuplicado, receber,
    ultimaInteracao, estaFrio, montarMensagem, mover, registrarEnvio, anotar, agendar, concluirAcao,
    trocarResponsavel, indicadores, semear,
  };
})();
