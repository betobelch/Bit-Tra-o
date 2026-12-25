/*
 * extrator.js
 * Regras de extração e de validação das notas. Não toca na tela nem no
 * armazenamento: recebe texto e devolve dados. Funciona no navegador
 * (window.Extrator) e no Node (require), onde rodam os testes.
 *
 * O texto pode vir de qualquer leitor. Para trocar o Tesseract por outro OCR,
 * basta entregar o texto lido a Extrator.extrair(texto, { confiancaOcr }).
 */
(function (raiz) {
  'use strict';

  /* ------------------------------------------------------------------ */
  /* Regras ajustáveis                                                   */
  /* ------------------------------------------------------------------ */
  const REGRAS = {
    // Notas emitidas há mais tempo que isto recebem alerta.
    idadeMaximaMeses: 12,
    // Diferença aceita entre a soma dos itens e o total, em centavos.
    toleranciaSomaCentavos: 0,
    // Campos que impedem a aprovação e a exportação quando vazios.
    camposObrigatorios: ['fornecedor', 'cnpj', 'numero', 'dataEmissao', 'valorTotal', 'formaPagamento'],
    // Colunas obrigatórias em cada linha de item.
    camposObrigatoriosItem: ['descricao', 'quantidade', 'valorUnitario', 'valorTotal'],
    // Abaixo desta confiança média do OCR (0 a 100), cada campo cai um nível.
    confiancaOcrMinima: 75,
    formasPagamento: ['Boleto bancário', 'Pix', 'Cartão de crédito', 'Cartão de débito',
      'Transferência bancária', 'Dinheiro', 'Duplicata']
  };

  const NOMES_CAMPOS = {
    fornecedor: 'Fornecedor',
    cnpj: 'CNPJ',
    numero: 'Número da nota',
    dataEmissao: 'Data de emissão',
    valorTotal: 'Valor total',
    impostos: 'Impostos',
    formaPagamento: 'Forma de pagamento',
    itens: 'Itens',
    descricao: 'descrição',
    quantidade: 'quantidade',
    valorUnitario: 'valor unitário'
  };

  /* ------------------------------------------------------------------ */
  /* Conversão e formatação                                              */
  /* ------------------------------------------------------------------ */

  // Aceita "1.234,56", "R$ 1.234,56", "1234.56" e "1.234". Devolve null se não for número.
  function lerNumero(texto) {
    if (typeof texto === 'number') return Number.isFinite(texto) ? texto : null;
    let t = String(texto == null ? '' : texto).replace(/R\$/i, '').replace(/\s/g, '');
    if (!t) return null;
    if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : null;
  }

  const centavos = (valor) => Math.round((Number(valor) || 0) * 100 + 1e-6);

  function formatarValor(valor) {
    return valor == null ? '' : Number(valor).toLocaleString('pt-BR',
      { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  const formatarMoeda = (valor) => (valor == null ? '' : 'R$ ' + formatarValor(valor));
  function formatarQuantidade(valor) {
    return valor == null ? '' : Number(valor).toLocaleString('pt-BR',
      { maximumFractionDigits: 3, useGrouping: false });
  }

  // Datas circulam como "aaaa-mm-dd" para não sofrer com fuso horário.
  function dataParaIso(data) {
    const p = (n) => String(n).padStart(2, '0');
    return data.getFullYear() + '-' + p(data.getMonth() + 1) + '-' + p(data.getDate());
  }
  const formatarData = (iso) => (iso ? iso.split('-').reverse().join('/') : '');

  // Converte "dd/mm/aaaa" em ISO, recusando datas que não existem (31/02, por exemplo).
  function lerData(texto) {
    const m = String(texto || '').match(/(\d{2})\s?[\/.\-]\s?(\d{2})\s?[\/.\-]\s?(\d{4})/);
    if (!m) return '';
    const d = new Date(+m[3], +m[2] - 1, +m[1]);
    const existe = d.getFullYear() === +m[3] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[1];
    return existe ? dataParaIso(d) : '';
  }

  function subtrairMeses(iso, meses) {
    const [a, m, d] = iso.split('-').map(Number);
    const ultimoDia = new Date(a, m - meses, 0).getDate();
    return dataParaIso(new Date(a, m - 1 - meses, Math.min(d, ultimoDia)));
  }

  /* ------------------------------------------------------------------ */
  /* CNPJ                                                                */
  /* ------------------------------------------------------------------ */
  const limparCnpj = (cnpj) => String(cnpj || '').toUpperCase().replace(/[^0-9A-Z]/g, '');

  function formatarCnpj(cnpj) {
    const c = limparCnpj(cnpj);
    return c.length === 14
      ? c.replace(/^(.{2})(.{3})(.{3})(.{4})(.{2})$/, '$1.$2.$3/$4-$5')
      : String(cnpj || '').trim();
  }

  // Módulo 11. Vale também para o CNPJ alfanumérico: cada caractere entra na
  // conta com o código ASCII menos 48, o que mantém os dígitos com o próprio valor.
  function digitosCnpj(base) {
    const digito = (texto) => {
      let peso = 2;
      let soma = 0;
      for (let i = texto.length - 1; i >= 0; i--) {
        soma += (texto.charCodeAt(i) - 48) * peso;
        peso = peso === 9 ? 2 : peso + 1;
      }
      const resto = soma % 11;
      return resto < 2 ? 0 : 11 - resto;
    };
    const primeiro = digito(base);
    return '' + primeiro + digito(base + primeiro);
  }

  // Devolve '' quando está correto ou o motivo da recusa.
  function problemaCnpj(cnpj) {
    const texto = String(cnpj || '').trim().toUpperCase();
    const formatoOk = /^[0-9A-Z]{12}\d{2}$/.test(texto) ||
      /^[0-9A-Z]{2}\.[0-9A-Z]{3}\.[0-9A-Z]{3}\/[0-9A-Z]{4}-\d{2}$/.test(texto);
    if (!formatoOk) return 'O formato deve ser 00.000.000/0000-00.';
    const c = limparCnpj(texto);
    if (/^(.)\1{13}$/.test(c)) return 'Todos os caracteres são iguais.';
    if (digitosCnpj(c.slice(0, 12)) !== c.slice(12)) return 'Os dígitos verificadores não conferem.';
    return '';
  }

  /* ------------------------------------------------------------------ */
  /* Extração                                                            */
  /* ------------------------------------------------------------------ */
  const semAcento = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const DINHEIRO = /(?:R\$\s*)?(\d{1,3}(?:\.\d{3})+,\d{2}|\d+,\d{2})(?!\d)/;

  // Rótulos procurados no texto (sem acento, sem diferenciar maiúsculas).
  const ROTULOS = {
    fornecedor: /(?:^|\b)(?:fornecedor|emitente|razao social|prestador)\b/i,
    numero: /numero da nota|nota fiscal\s*n[^a-z0-9]*|nf-?e?\s*n[^a-z0-9]+|\bn[º°o.]+\s*(?=\d)/i,
    dataEmissao: /data d[ae] emissao|emissao/i,
    valorTotal: /valor total da nota|total da nota|valor total|total geral|total a pagar|valor pago/i,
    impostos: /impostos|tributos|valor do icms/i,
    formaPagamento: /forma de pagamento|condicao de pagamento|meio de pagamento/i
  };

  // Procura um rótulo e devolve o que vem depois dele. Se a linha acabar no
  // rótulo, tenta a linha seguinte (comum em DANFE) e avisa em "distante".
  function depoisDoRotulo(linhas, rotulo) {
    for (let i = 0; i < linhas.length; i++) {
      const m = semAcento(linhas[i]).match(rotulo);
      if (!m) continue;
      const resto = linhas[i].slice(m.index + m[0].length).replace(/^[\s:;.\-–|]+/, '').trim();
      if (resto) return { valor: resto, distante: false };
      if (linhas[i + 1]) return { valor: linhas[i + 1], distante: true };
    }
    return null;
  }

  // Valor em dinheiro na mesma linha do rótulo. Busca de baixo para cima porque
  // os totais ficam no fim e "Valor total" também aparece no cabeçalho da tabela.
  function dinheiroDoRotulo(linhas, rotulo) {
    for (let i = linhas.length - 1; i >= 0; i--) {
      const m = semAcento(linhas[i]).match(rotulo);
      const v = m && linhas[i].slice(m.index + m[0].length).match(DINHEIRO);
      if (v) return lerNumero(v[1]);
    }
    return null;
  }

  // Linha de item: descrição, quantidade, valor unitário e valor total.
  const LINHA_ITEM = new RegExp('^(.+?)\\s+(\\d+(?:[.,]\\d{1,3})?)\\s*(?:un|und|cx|kg|pct|pc|lt|m)?\\.?\\s+' +
    DINHEIRO.source + '\\s+' + DINHEIRO.source + '$', 'i');

  function extrairItens(linhas) {
    const itens = [];
    for (const linha of linhas) {
      const m = linha.replace(/[|_]/g, ' ').replace(/\s+/g, ' ').trim().match(LINHA_ITEM);
      if (!m) continue;
      itens.push({
        descricao: m[1].trim(),
        quantidade: lerNumero(m[2]),
        valorUnitario: lerNumero(m[3]),
        valorTotal: lerNumero(m[4])
      });
    }
    return itens;
  }

  const itemConfere = (item) =>
    centavos((item.quantidade || 0) * (item.valorUnitario || 0)) === centavos(item.valorTotal);

  /*
   * Lê o texto de uma nota e devolve { nota, confianca }.
   *
   * A confiança é simulada: vem de regras fixas (rótulo encontrado, formato
   * reconhecido, qualidade geral do OCR), não de um modelo estatístico por campo.
   */
  function extrair(texto, opcoes) {
    const { confiancaOcr = 100 } = opcoes || {};
    const linhas = String(texto || '').normalize('NFC').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const tudo = linhas.join('\n');
    const confianca = {};

    let achado = depoisDoRotulo(linhas, ROTULOS.fornecedor);
    let fornecedor = achado ? achado.valor : '';
    confianca.fornecedor = achado && !achado.distante ? 'alto' : 'medio';
    if (!fornecedor) {
      fornecedor = linhas.find((l) => /\b(ltda|eireli|epp|s\/a)\b/i.test(l)) || '';
    }

    const mCnpj = tudo.match(/[0-9A-Z]{2}\.?[0-9A-Z]{3}\.?[0-9A-Z]{3}\s?\/\s?[0-9A-Z]{4}\s?-\s?\d{2}/i) ||
      tudo.match(/CNPJ\D{0,5}(\d{14})/i);
    const cnpj = mCnpj ? formatarCnpj(mCnpj[1] || mCnpj[0]) : '';
    confianca.cnpj = problemaCnpj(cnpj) ? 'baixo' : 'alto';

    achado = depoisDoRotulo(linhas, ROTULOS.numero);
    const mNumero = achado && achado.valor.match(/\d[\d.]*/);
    const numero = mNumero ? mNumero[0].replace(/\D/g, '') : '';
    confianca.numero = achado && !achado.distante ? 'alto' : 'medio';

    achado = depoisDoRotulo(linhas, ROTULOS.dataEmissao);
    let dataEmissao = achado ? lerData(achado.valor) : '';
    confianca.dataEmissao = dataEmissao ? 'alto' : 'medio';
    if (!dataEmissao) dataEmissao = lerData(tudo);

    const itens = extrairItens(linhas);
    const soma = itens.reduce((s, i) => s + centavos(i.valorTotal), 0);

    const valorTotal = dinheiroDoRotulo(linhas, ROTULOS.valorTotal);
    confianca.valorTotal = itens.length && soma !== centavos(valorTotal) ? 'medio' : 'alto';

    const impostos = dinheiroDoRotulo(linhas, ROTULOS.impostos);
    confianca.impostos = 'alto';

    achado = depoisDoRotulo(linhas, ROTULOS.formaPagamento);
    const procurarForma = (t) => REGRAS.formasPagamento.find((f) =>
      semAcento(t).toLowerCase().includes(semAcento(f).toLowerCase()));
    const formaNoCampo = achado && procurarForma(achado.valor);
    const formaPagamento = formaNoCampo || (achado && !achado.distante ? achado.valor : '') ||
      procurarForma(tudo) || '';
    confianca.formaPagamento = formaNoCampo ? 'alto' : 'medio';

    const nota = { fornecedor, cnpj, numero, dataEmissao, valorTotal, impostos, formaPagamento, itens };

    // OCR ruim derruba um nível; campo não encontrado é sempre baixo.
    const cair = (nivel) => (confiancaOcr >= REGRAS.confiancaOcrMinima ? nivel
      : nivel === 'alto' ? 'medio' : 'baixo');
    Object.keys(confianca).forEach((campo) => {
      confianca[campo] = vazio(nota[campo]) ? 'baixo' : cair(confianca[campo]);
    });
    confianca.itens = itens.map((i) => (itemConfere(i) ? cair('alto') : 'baixo'));

    return { nota, confianca };
  }

  /* ------------------------------------------------------------------ */
  /* Validação                                                           */
  /* ------------------------------------------------------------------ */
  function vazio(valor) {
    return valor == null || (typeof valor === 'string' && !valor.trim()) ||
      (typeof valor === 'number' && Number.isNaN(valor));
  }

  // Lista os campos obrigatórios vazios: 'numero', 'itens' ou 'itens.0.descricao'.
  function camposVazios(nota) {
    const faltam = REGRAS.camposObrigatorios.filter((campo) => vazio(nota[campo]));
    if (!nota.itens || !nota.itens.length) faltam.push('itens');
    else {
      nota.itens.forEach((item, i) => REGRAS.camposObrigatoriosItem.forEach((campo) => {
        if (vazio(item[campo])) faltam.push('itens.' + i + '.' + campo);
      }));
    }
    return faltam;
  }

  function nomeDoCampo(caminho) {
    const [campo, indice, sub] = caminho.split('.');
    if (indice === undefined) return NOMES_CAMPOS[campo];
    const nome = sub === 'valorTotal' ? 'valor total' : NOMES_CAMPOS[sub];
    return 'item ' + (Number(indice) + 1) + ' (' + nome + ')';
  }

  // "000.001.042" e "1042" são o mesmo número.
  const chaveNumero = (n) => String(n || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/^0+/, '');

  function procurarDuplicada(nota, registros) {
    const cnpj = limparCnpj(nota.cnpj);
    const numero = chaveNumero(nota.numero);
    if (!cnpj || !numero) return null;
    return (registros || []).find((r) =>
      limparCnpj(r.nota.cnpj) === cnpj && chaveNumero(r.nota.numero) === numero) || null;
  }

  /*
   * Aplica as cinco validações. Cada problema tem:
   *   codigo   'cnpj' | 'soma' | 'data' | 'duplicidade' | 'obrigatorio'
   *   campos   campos da tela a destacar
   *   bloqueia se impede a aprovação
   */
  function validar(nota, opcoes) {
    const { hoje = dataParaIso(new Date()), registros = [] } = opcoes || {};
    const problemas = [];

    // 1. CNPJ: formato e dígitos verificadores.
    if (!vazio(nota.cnpj)) {
      const motivo = problemaCnpj(nota.cnpj);
      if (motivo) {
        problemas.push({ codigo: 'cnpj', campos: ['cnpj'], bloqueia: false,
          titulo: 'CNPJ inválido', mensagem: motivo });
      }
    }

    // 2. Soma dos itens contra o total informado, em centavos para evitar erro de arredondamento.
    if (nota.itens && nota.itens.length && !vazio(nota.valorTotal)) {
      const soma = nota.itens.reduce((s, i) => s + centavos(i.valorTotal), 0);
      const diferenca = centavos(nota.valorTotal) - soma;
      if (Math.abs(diferenca) > REGRAS.toleranciaSomaCentavos) {
        let mensagem = 'Os itens somam ' + formatarMoeda(soma / 100) + ' e a nota informa ' +
          formatarMoeda(nota.valorTotal) + '. Diferença de ' + formatarMoeda(Math.abs(diferenca) / 100) + '.';
        nota.itens.forEach((item, i) => {
          if (camposVazios({ itens: [item] }).some((c) => c.startsWith('itens.')) || itemConfere(item)) return;
          mensagem += ' No item ' + (i + 1) + ', ' + formatarQuantidade(item.quantidade) + ' × ' +
            formatarMoeda(item.valorUnitario) + ' dá ' +
            formatarMoeda(centavos(item.quantidade * item.valorUnitario) / 100) + ', mas consta ' +
            formatarMoeda(item.valorTotal) + '.';
        });
        problemas.push({ codigo: 'soma', campos: ['valorTotal'], bloqueia: false,
          diferenca: diferenca / 100, titulo: 'Soma dos itens não bate com o total', mensagem });
      }
    }

    // 3. Data futura ou antiga demais.
    if (!vazio(nota.dataEmissao)) {
      if (nota.dataEmissao > hoje) {
        problemas.push({ codigo: 'data', campos: ['dataEmissao'], bloqueia: false, titulo: 'Data futura',
          mensagem: 'A emissão está em ' + formatarData(nota.dataEmissao) + ', depois de hoje.' });
      } else if (nota.dataEmissao < subtrairMeses(hoje, REGRAS.idadeMaximaMeses)) {
        problemas.push({ codigo: 'data', campos: ['dataEmissao'], bloqueia: false, titulo: 'Nota antiga',
          mensagem: 'A emissão em ' + formatarData(nota.dataEmissao) + ' passa do limite de ' +
            REGRAS.idadeMaximaMeses + ' meses.' });
      }
    }

    // 4. Duplicidade: mesmo CNPJ e mesmo número. Bloqueia.
    const anterior = procurarDuplicada(nota, registros);
    if (anterior) {
      problemas.push({ codigo: 'duplicidade', campos: ['cnpj', 'numero'], bloqueia: true, anterior,
        titulo: 'Nota duplicada', mensagem: 'Já existe uma nota com este CNPJ e este número.' });
    }

    // 5. Campos obrigatórios vazios. Bloqueia.
    const faltam = camposVazios(nota);
    if (faltam.length) {
      problemas.push({ codigo: 'obrigatorio', campos: faltam, bloqueia: true,
        titulo: faltam.length === 1 ? 'Campo obrigatório vazio' : 'Campos obrigatórios vazios',
        mensagem: 'Preencha: ' + faltam.map(nomeDoCampo).join(', ') + '.' });
    }

    return { problemas, podeAprovar: !problemas.some((p) => p.bloqueia) };
  }

  const Extrator = {
    REGRAS, NOMES_CAMPOS, extrair, validar, camposVazios, nomeDoCampo, procurarDuplicada,
    problemaCnpj, digitosCnpj, formatarCnpj, lerNumero, lerData, centavos, subtrairMeses,
    formatarValor, formatarMoeda, formatarQuantidade, formatarData, dataParaIso
  };

  raiz.Extrator = Extrator;
  if (typeof module !== 'undefined' && module.exports) module.exports = Extrator;
})(typeof window !== 'undefined' ? window : globalThis);
