/*
 * Desenha uma nota fictícia em canvas, com texto grande e contrastado para o OCR.
 * Usado pelo botão de exemplos e pelo gerador de imagens.
 */
(function () {
  'use strict';
  const E = window.Extrator;

  function dataDaNota(nota) {
    const d = new Date();
    d.setDate(d.getDate() - nota.diasAtras);
    return E.formatarData(E.dataParaIso(d));
  }

  // Linhas de identificação e de fechamento, iguais no desenho e no texto de reserva.
  const cabecalho = (nota) => [
    'Fornecedor: ' + nota.fornecedor,
    'CNPJ: ' + nota.cnpj + ' (exemplo)',
    'Número da nota: ' + nota.numero,
    'Data de emissão: ' + dataDaNota(nota),
    'Forma de pagamento: ' + nota.formaPagamento
  ];
  const linhaItem = (i) => [i.descricao, E.formatarQuantidade(i.quantidade),
    E.formatarValor(i.valorUnitario), E.formatarValor(i.valorTotal)];
  const fechamento = (nota) => [
    'Impostos: ' + E.formatarMoeda(nota.impostos),
    'Valor total: ' + E.formatarMoeda(nota.valorTotal)
  ];

  // Texto que um OCR perfeito leria. Só é usado se o OCR não puder ser carregado.
  function textoDaNota(nota) {
    return [...cabecalho(nota), 'Descrição Qtd. Valor unitário Valor total',
      ...nota.itens.map((i) => linhaItem(i).join(' ')), ...fechamento(nota)].join('\n');
  }

  function desenharNota(nota) {
    const L = 1240;
    const margem = 90;
    const canvas = document.createElement('canvas');
    canvas.width = L;
    canvas.height = 1010 + nota.itens.length * 62;
    const c = canvas.getContext('2d');
    c.fillStyle = '#fff';
    c.fillRect(0, 0, L, canvas.height);
    c.fillStyle = '#111';
    c.textBaseline = 'alphabetic';

    const escrever = (texto, x, y, tamanho, peso, alinhar) => {
      c.font = (peso || 400) + ' ' + tamanho + 'px Arial, Helvetica, sans-serif';
      c.textAlign = alinhar || 'left';
      c.fillText(texto, x, y);
    };
    const regua = (y, espessura) => c.fillRect(margem, y, L - margem * 2, espessura);

    let y = 120;
    escrever('NOTA FISCAL DE DEMONSTRAÇÃO', margem, y, 42, 700);
    y += 46;
    escrever('Documento fictício, sem valor fiscal', margem, y, 26);
    y += 36;
    regua(y, 4);

    y += 70;
    cabecalho(nota).forEach((linha) => { escrever(linha, margem, y, 31); y += 56; });
    escrever('Destinatário: Distribuidora Exemplo Ltda.', margem, y, 31);

    y += 50;
    regua(y, 2);
    y += 52;
    const colunas = [[margem, 'left'], [745, 'right'], [955, 'right'], [L - margem, 'right']];
    const linha = (celulas, peso) => celulas.forEach((t, i) =>
      escrever(t, colunas[i][0], y, 29, peso, colunas[i][1]));
    linha(['Descrição', 'Qtd.', 'Valor unitário', 'Valor total'], 700);
    y += 24;
    regua(y, 2);
    y += 50;
    nota.itens.forEach((item) => { linha(linhaItem(item)); y += 62; });
    regua(y - 24, 2);

    y += 48;
    const [impostos, total] = fechamento(nota);
    escrever(impostos, L - margem, y, 31, 400, 'right');
    y += 62;
    escrever(total, L - margem, y, 38, 700, 'right');
    return canvas;
  }

  window.DesenhoNota = { desenharNota, textoDaNota };
})();
