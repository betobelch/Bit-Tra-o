// Gerador de leads fictícios. Nenhuma rede social é acessada.
(function () {
  // Sobrenomes de mentira, para ninguém confundir com uma pessoa real.
  const NOMES = ['Alba', 'Breno', 'Cíntia', 'Dário', 'Elisa', 'Fábio', 'Glória', 'Heitor', 'Iara', 'Jonas',
    'Kátia', 'Leandro', 'Mirela', 'Nelson', 'Odete', 'Plínio', 'Quitéria', 'Renan', 'Selma', 'Túlio',
    'Úrsula', 'Valter', 'Xênia', 'Yago', 'Zilda'];
  const SOBRENOMES = ['Exemplo', 'Rascunho', 'Maquete', 'Protótipo', 'Amostra', 'Faz de Conta', 'Hipótese', 'Modelo'];

  const PEDIDOS = [
    { interesse: 'ensaio fotográfico', valores: [650, 900, 1200, 1600], mensagens: [
      'Oi! Queria saber o valor de um ensaio de família, somos cinco pessoas.',
      'Vocês fazem fotos de produto? Tenho 20 peças para fotografar.',
      'Preciso de fotos profissionais para o meu perfil. Qual é o preço?'] },
    { interesse: 'logotipo', valores: [800, 1200, 1500], mensagens: [
      'Vou abrir uma cafeteria e ainda não tenho logotipo. Quanto fica?',
      'Meu logotipo está antigo e queria modernizar. Vocês fazem?',
      'Oi, quanto custa criar um logotipo para uma loja de plantas?'] },
    { interesse: 'site institucional', valores: [2800, 3500, 4800, 6000], mensagens: [
      'Preciso de um site simples, com serviços e contato. Podem me passar um orçamento?',
      'Nosso site não abre direito no celular. Quanto custa refazer?',
      'Quero um site para o meu consultório, com umas cinco páginas.'] },
    { interesse: 'identidade visual', valores: [2200, 3000, 4200], mensagens: [
      'Quero a identidade completa: logotipo, cores, cartão e papelaria.',
      'Estamos mudando o nome da empresa e precisamos de uma marca nova.',
      'Vocês fazem identidade visual para restaurante?'] },
    { interesse: 'vídeo para redes sociais', valores: [900, 1400, 2400], mensagens: [
      'Preciso de quatro vídeos curtos por mês. Como funciona?',
      'Adorei o último vídeo de vocês! Quanto custa um parecido para a minha loja?',
      'Vocês gravam no local? Quero mostrar a cozinha do restaurante.'] },
    { interesse: 'material impresso', valores: [350, 600, 1100], mensagens: [
      'Preciso de 500 cartões de visita. Qual é o prazo?',
      'Quanto fica um cardápio de quatro páginas, com a arte?',
      'Quero um folheto para uma feira no mês que vem.'] },
  ];

  const sortear = (lista) => lista[Math.floor(Math.random() * lista.length)];

  // O DDD 00 não existe no Brasil: o número nunca pertence a alguém.
  function telefoneLivre(leads) {
    const usados = new Set(leads.map((l) => Regras.normalizarTelefone(l.telefone)));
    let n = 101;
    while (usados.has('00' + (900000000 + n))) n++;
    return `(00) 90000-${String(n).padStart(4, '0')}`;
  }

  function nomeLivre(leads) {
    const usados = new Set(leads.map((l) => Regras.normalizarNome(l.nome)));
    const livres = NOMES.flatMap((n) => SOBRENOMES.map((s) => `${n} ${s}`))
      .filter((n) => !usados.has(Regras.normalizarNome(n)));
    return livres.length ? sortear(livres) : `Visitante Exemplo ${leads.length + 1}`;
  }

  // WhatsApp e formulário trazem o telefone; Instagram e Facebook, só o nome do perfil.
  function gerar(origem, leads) {
    const pedido = sortear(PEDIDOS);
    return {
      origem,
      nome: nomeLivre(leads),
      telefone: ['whatsapp', 'site'].includes(origem) ? telefoneLivre(leads) : null,
      interesse: pedido.interesse,
      orcamento: sortear(pedido.valores),
      mensagem: sortear(pedido.mensagens),
    };
  }

  // O mesmo cliente escreve por um canal que ainda não usou.
  function repetir(lead, leads) {
    const livres = ['whatsapp', 'site', 'instagram', 'facebook'].filter((o) => !lead.origens.includes(o));
    const origem = livres[0] || 'whatsapp';
    const comTelefone = ['whatsapp', 'site'].includes(origem);
    return {
      origem,
      // Com telefone, chega só o primeiro nome: prova que a comparação não depende do nome completo.
      nome: comTelefone && lead.telefone ? lead.nome.split(' ')[0] : lead.nome,
      telefone: comTelefone ? lead.telefone || telefoneLivre(leads) : null,
      interesse: lead.interesse,
      orcamento: lead.orcamento,
      mensagem: `Oi! Já escrevi pelo ${lead.origens[0] === 'site' ? 'site' : Regras.ORIGENS[lead.origens[0]].nome} sobre ${lead.interesse}. Conseguem me responder por aqui?`,
    };
  }

  globalThis.Simulador = { gerar, repetir };
})();
