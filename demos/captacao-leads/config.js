// Configuração da demonstração: é aqui que se trocam vendedores, prazos e modelos de mensagem.
// Depois de editar, recarregue a página. O README explica cada item.
globalThis.CONFIG = {
  empresa: 'Estúdio Exemplo Criativo',

  // Horas para dar o primeiro retorno. Passou disso, o cartão fica vermelho.
  prazoRetornoHoras: 24,

  // Dias sem conversa até o sistema sugerir uma decisão sobre o lead.
  diasLeadFrio: 7,

  // Vendedores na ordem do rodízio. O "id" precisa ser único e não deve mudar depois.
  vendedores: [
    { id: 'bia', nome: 'Bia Vitrine' },
    { id: 'davi', nome: 'Davi Balcão' },
    { id: 'rute', nome: 'Rute Planilha' },
  ],

  // Primeira resposta por interesse.
  // {cliente}, {vendedor} e {empresa} são trocados automaticamente.
  modelos: {
    'ensaio fotográfico':
      'Oi, {cliente}! Aqui é {vendedor}, do {empresa}. Que bom receber seu contato sobre o ensaio fotográfico.\n\nPara montar o orçamento, me conte: quantas pessoas vão participar, se prefere estúdio ou área externa e qual data você tem em mente?',
    'logotipo':
      'Oi, {cliente}! Aqui é {vendedor}, do {empresa}. Obrigado pelo contato sobre o logotipo.\n\nPara preparar a proposta, preciso de três informações: o que o seu negócio faz, onde o logotipo vai aparecer primeiro e se já existe alguma marca de que você gosta.',
    'site institucional':
      'Oi, {cliente}! Aqui é {vendedor}, do {empresa}. Recebi seu pedido sobre o site.\n\nPara calcular o valor, me diga: quantas páginas você imagina, se os textos e as fotos já estão prontos e para quando precisa do site no ar?',
    'identidade visual':
      'Oi, {cliente}! Aqui é {vendedor}, do {empresa}. Obrigado por pensar na gente para a sua identidade visual.\n\nPodemos marcar uma conversa de 20 minutos? Quero entender o seu público e quais peças você precisa primeiro.',
    'vídeo para redes sociais':
      'Oi, {cliente}! Aqui é {vendedor}, do {empresa}. Vi seu pedido de vídeos para redes sociais.\n\nMe conte quantos vídeos você precisa por mês, se a gravação seria no seu espaço e se você já tem um roteiro. Com isso, envio o orçamento.',
    'material impresso':
      'Oi, {cliente}! Aqui é {vendedor}, do {empresa}. Recebi seu pedido de material impresso.\n\nPara passar o valor certo, preciso do formato, da quantidade e da data de entrega. Se já tiver a arte pronta, pode mandar também.',
  },

  // Usado quando o interesse não tem um modelo próprio.
  modeloPadrao:
    'Oi, {cliente}! Aqui é {vendedor}, do {empresa}. Recebi seu contato e quero entender melhor o que você precisa. Qual é o melhor horário para conversarmos?',

  // Usado quando o lead já recebeu a primeira resposta.
  modeloAcompanhamento:
    'Oi, {cliente}! Aqui é {vendedor}, do {empresa}. Passando para saber se ficou alguma dúvida e como posso ajudar com o próximo passo.',
};
