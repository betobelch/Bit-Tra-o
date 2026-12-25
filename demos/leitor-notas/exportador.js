/*
 * exportador.js
 * Monta o CSV de importação: ponto e vírgula, vírgula decimal, datas dd/mm/aaaa
 * e marca UTF-8 no início, para o Excel em português abrir com os acentos certos.
 */
(function (raiz) {
  'use strict';
  const E = raiz.Extrator || require('./extrator.js');

  const COLUNAS_NOTA = ['Número da nota', 'Fornecedor', 'CNPJ', 'Data de emissão',
    'Forma de pagamento', 'Impostos', 'Valor total da nota'];
  const COLUNAS_ITEM = ['Item', 'Descrição', 'Quantidade', 'Valor unitário', 'Valor total do item'];
  const COLUNAS_RESUMO = ['Quantidade de itens', 'Itens'];

  // Texto vindo de documento de terceiros: um "=" no início viraria fórmula no Excel.
  const textoSeguro = (t) => {
    const s = String(t == null ? '' : t).replace(/\s+/g, ' ').trim();
    return /^[=+\-@]/.test(s) ? "'" + s : s;
  };
  const celula = (t) => (/[;"\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t);
  const decimal = (v) => (v == null ? '' : v.toFixed(2).replace('.', ','));

  const colunasDaNota = (n) => [textoSeguro(n.numero), textoSeguro(n.fornecedor), textoSeguro(n.cnpj),
    E.formatarData(n.dataEmissao), textoSeguro(n.formaPagamento), decimal(n.impostos), decimal(n.valorTotal)];

  // formato: 'itens' (uma linha por item) ou 'notas' (uma linha por nota).
  function gerarCsv(notas, formato) {
    const incompletas = notas.filter((n) => E.camposVazios(n).length);
    if (incompletas.length) {
      const erro = new Error('Há notas com campos obrigatórios vazios.');
      erro.incompletas = incompletas;
      throw erro;
    }
    const linhas = formato === 'itens'
      ? [[...COLUNAS_NOTA, ...COLUNAS_ITEM], ...notas.flatMap((n) => n.itens.map((i, k) =>
        [...colunasDaNota(n), String(k + 1), textoSeguro(i.descricao), E.formatarQuantidade(i.quantidade),
          decimal(i.valorUnitario), decimal(i.valorTotal)]))]
      : [[...COLUNAS_NOTA, ...COLUNAS_RESUMO], ...notas.map((n) =>
        [...colunasDaNota(n), String(n.itens.length), textoSeguro(n.itens.map((i) =>
          E.formatarQuantidade(i.quantidade) + ' x ' + i.descricao).join(' | '))])];
    return '\uFEFF' + linhas.map((l) => l.map(celula).join(';')).join('\r\n') + '\r\n';
  }

  raiz.Exportador = { gerarCsv };
  if (typeof module !== 'undefined' && module.exports) module.exports = raiz.Exportador;
})(typeof window !== 'undefined' ? window : globalThis);
