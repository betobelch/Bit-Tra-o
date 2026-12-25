/*
 * historico.js
 * Painel, filtros e exportação das notas aprovadas.
 */
(function () {
  'use strict';
  const E = window.Extrator;
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');

  let listadas = [];

  function desenharPainel() {
    const leituras = window.Armazem.leituras();
    $('p-total').textContent = leituras.length;
    $('p-alerta').textContent = leituras.filter((l) => l.alerta).length;
    $('p-aprovadas').textContent = window.Armazem.aprovadas().length;
    const comTempo = leituras.filter((l) => l.tempoMs);
    const media = comTempo.reduce((s, l) => s + l.tempoMs, 0) / (comTempo.length || 1) / 1000;
    $('p-tempo').textContent = comTempo.length
      ? media.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' s' : '0 s';
    // Deixa claro de onde vem o número: medido no OCR real ou simulado sem internet.
    const simuladas = comTempo.filter((l) => l.simulado).length;
    $('p-tempo-nota').textContent = !comTempo.length ? 'Nenhuma leitura ainda'
      : !simuladas ? 'Medido neste computador'
        : simuladas === comTempo.length ? 'Simulado' : 'Inclui ' + simuladas + ' com tempo simulado';
  }

  function desenharFornecedores() {
    const nomes = [...new Set(window.Armazem.aprovadas().map((r) => r.nota.fornecedor))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    $('f-fornecedor').innerHTML = '<option value="">Todos</option>' +
      nomes.map((n) => '<option value="' + esc(n) + '">' + esc(n) + '</option>').join('');
  }

  function desenharNotas() {
    const aprovadas = window.Armazem.aprovadas();
    const [fornecedor, de, ate] = [$('f-fornecedor').value, $('f-de').value, $('f-ate').value];
    listadas = aprovadas.filter(({ nota }) => (!fornecedor || nota.fornecedor === fornecedor) &&
      (!de || nota.dataEmissao >= de) && (!ate || nota.dataEmissao <= ate))
      .sort((a, b) => b.nota.dataEmissao.localeCompare(a.nota.dataEmissao));

    $('sem-notas').hidden = listadas.length > 0;
    $('sem-notas').textContent = aprovadas.length
      ? 'Nenhuma nota aprovada com esses filtros.' : 'Nenhuma nota aprovada ainda. Revise e aprove uma nota em Documentos.';
    $('tabela-notas').hidden = !listadas.length;
    $('notas').innerHTML = listadas.map(({ nota, alertas, corrigida }) => '<tr>' +
      '<td data-rotulo="Número">' + esc(nota.numero) + '</td>' +
      '<td data-rotulo="Fornecedor">' + esc(nota.fornecedor) + '<small>' + esc(nota.cnpj) + '</small></td>' +
      '<td data-rotulo="Emissão">' + E.formatarData(nota.dataEmissao) + '</td>' +
      '<td data-rotulo="Pagamento">' + esc(nota.formaPagamento) + '</td>' +
      '<td data-rotulo="Itens" class="num">' + nota.itens.length + '</td>' +
      '<td data-rotulo="Valor total" class="num">' + E.formatarMoeda(nota.valorTotal) + '</td>' +
      '<td data-rotulo="Conferência">' + (alertas.length
        ? '<span class="situacao alerta">Aprovada com alerta</span><small>' + esc(alertas.join('. ')) + '</small>'
        : '<span class="situacao lido">' + (corrigida ? 'Corrigida' : 'Sem alertas') + '</span>') + '</td></tr>').join('');
    $('soma').textContent = E.formatarMoeda(listadas.reduce((s, r) => s + E.centavos(r.nota.valorTotal), 0) / 100);
    $('exportar').disabled = !listadas.length;
    $('exportar').textContent = 'Exportar CSV (' + listadas.length + (listadas.length === 1 ? ' nota)' : ' notas)');
  }

  function exportar() {
    const formato = document.querySelector('input[name="formato"]:checked').value;
    let csv;
    try {
      csv = window.Exportador.gerarCsv(listadas.map((r) => r.nota), formato);
    } catch (erro) {
      $('exportar-nota').textContent = erro.incompletas
        ? 'Exportação bloqueada. Campos obrigatórios vazios em: ' + erro.incompletas.map((n) => (n.numero ? 'nota ' + n.numero
          : 'nota sem número') + ' (' + E.camposVazios(n).map(E.nomeDoCampo).join(', ') + ')').join('; ') + '.'
        : 'Não foi possível gerar a planilha.';
      return;
    }
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'importacao-notas-por-' + (formato === 'itens' ? 'item' : 'nota') + '-' + E.dataParaIso(new Date()) + '.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    $('exportar-nota').textContent = 'Arquivo gerado: ' + link.download;
  }

  function desenharTudo() {
    desenharPainel();
    desenharFornecedores();
    desenharNotas();
  }

  $('filtros').addEventListener('input', desenharNotas);
  $('filtros').addEventListener('submit', (e) => e.preventDefault());
  $('filtros').addEventListener('reset', () => setTimeout(desenharNotas));
  $('exportar').addEventListener('click', exportar);
  $('limpar').addEventListener('click', () => {
    if (!confirm('Apagar as notas aprovadas, o painel e a lista de documentos desta demonstração?')) return;
    window.Armazem.limpar();
    $('exportar-nota').textContent = '';
    desenharTudo();
  });
  desenharTudo();
})();
