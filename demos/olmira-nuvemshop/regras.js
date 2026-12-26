// Regras da loja, iguais às do GUIA.md: cupons, leve 3 pague 2 e frete simulado. Sem DOM. Valores em reais.
export const CUPONS = {
  BEMVINDO10: { tipo: 'porcentagem', valor: 10, minimo: 0, texto: '10% nos produtos' },
  FRETEGRATIS: { tipo: 'frete', minimo: 400, texto: 'frete grátis acima de R$ 400' },
  DEMO20: { tipo: 'fixo', valor: 20, minimo: 150, texto: 'R$ 20 acima de R$ 150' },
};
export const PROMO = ['OLM-ALBA', 'OLM-ORVALHO', 'OLM-ZENITE'];

const REGIOES = [
  { prefixos: '01', nome: 'São Paulo', economico: [16.9, 3], expresso: [29.9, 1] },
  { prefixos: '23', nome: 'Rio de Janeiro, Espírito Santo e Minas Gerais', economico: [21.9, 4], expresso: [38.9, 2] },
  { prefixos: '89', nome: 'Região Sul', economico: [23.9, 5], expresso: [42.9, 2] },
  { prefixos: '7', nome: 'Centro-Oeste e parte do Norte', economico: [28.9, 7], expresso: [54.9, 3] },
  { prefixos: '456', nome: 'Nordeste e Norte', economico: [32.9, 8], expresso: [62.9, 4] },
];
const centavos = (v) => Math.round(v * 100) / 100;

export function frete(cep) {
  const n = String(cep).replace(/\D/g, '');
  if (n.length !== 8) return null;
  return REGIOES.find((r) => r.prefixos.includes(n[0])) ?? null;
}

// itens: [{ sku, preco, qtd }]. A cada 3 unidades participantes, a mais barata sai de graça.
export function descontoPromo(itens) {
  const precos = itens.filter((i) => PROMO.includes(i.sku)).flatMap((i) => Array(i.qtd).fill(i.preco)).sort((a, b) => a - b);
  return centavos(precos.slice(0, Math.floor(precos.length / 3)).reduce((s, v) => s + v, 0));
}

export function calcular(itens, codigo = '', regiao = null, entrega = 'economico') {
  const subtotal = centavos(itens.reduce((s, i) => s + i.preco * i.qtd, 0));
  const promo = descontoPromo(itens);
  const cupom = CUPONS[codigo.trim().toUpperCase()];
  let erro = '', desconto = 0, freteGratis = false;
  if (codigo.trim() && !cupom) erro = 'Cupom não encontrado.';
  else if (cupom && promo) erro = 'O cupom não acumula com o leve 3, pague 2.';
  else if (cupom && subtotal < cupom.minimo) erro = `Este cupom vale a partir de R$ ${cupom.minimo} em produtos.`;
  else if (cupom?.tipo === 'porcentagem') desconto = centavos(subtotal * cupom.valor / 100);
  else if (cupom?.tipo === 'fixo') desconto = Math.min(cupom.valor, subtotal);
  else if (cupom?.tipo === 'frete') freteGratis = true;
  // O frete grátis vale só para a opção de menor custo.
  const envio = regiao ? (freteGratis && entrega === 'economico' ? 0 : regiao[entrega][0]) : null;
  return { subtotal, promo, desconto, erro, freteGratis, envio, total: centavos(subtotal - promo - desconto + (envio ?? 0)) };
}

// filtros: { categoria, sub, preco: [min, max], tamanho, ordem }
export function filtrar(produtos, { categoria, sub, faixa, opcao, ordem } = {}) {
  const lista = produtos.filter((p) => (!categoria || p.categoria === categoria) && (!sub || p.sub === sub)
    && p.opcoes.some(([nome, v]) => (!opcao || nome === opcao) && (!faixa || (v >= faixa[0] && v < faixa[1]))));
  const menor = (p) => Math.min(...p.opcoes.map((o) => o[1]));
  if (ordem === 'menor') lista.sort((a, b) => menor(a) - menor(b));
  if (ordem === 'maior') lista.sort((a, b) => menor(b) - menor(a));
  if (ordem === 'nome') lista.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  return lista;
}
