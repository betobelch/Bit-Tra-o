/*
 * app.js
 * Telas de envio e de revisão. As regras ficam em extrator.js; aqui só se
 * coordena a fila de leitura, o formulário e a aprovação.
 */
(function () {
  'use strict';
  const E = window.Extrator;
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');

  const TAMANHO_MAXIMO = 15 * 1024 * 1024;
  const CAMPOS = [
    { id: 'fornecedor', largo: true },
    { id: 'cnpj', dica: '00.000.000/0000-00' },
    { id: 'numero' },
    { id: 'dataEmissao', tipo: 'date' },
    { id: 'formaPagamento', lista: 'formas-pagamento' },
    { id: 'valorTotal', numero: true },
    { id: 'impostos', numero: true, opcional: true }
  ];
  const CAMPOS_ITEM = [
    { id: 'descricao', rotulo: 'Descrição' },
    { id: 'quantidade', rotulo: 'Quantidade', numero: true },
    { id: 'valorUnitario', rotulo: 'Valor unitário', numero: true },
    { id: 'valorTotal', rotulo: 'Valor total', numero: true }
  ];
  const NIVEIS = { alto: 'alta', medio: 'média', baixo: 'baixa' };
  const SITUACOES = {
    fila: 'Na fila', lendo: 'Lendo', lido: 'Lido', alerta: 'Com alerta', erro: 'Erro', aprovada: 'Aprovada'
  };
  const notaVazia = () => ({ fornecedor: '', cnpj: '', numero: '', dataEmissao: '', valorTotal: null,
    impostos: null, formaPagamento: '', itens: [] });

  /* ------------------------------------------------------------------ */
  /* Estado                                                              */
  /* ------------------------------------------------------------------ */
  let documentos = window.Armazem.fila().map((d) =>
    // Os arquivos ficam só na memória: uma leitura interrompida não pode ser retomada.
    (d.estado === 'fila' || d.estado === 'lendo'
      ? { ...d, estado: 'erro', erro: 'A leitura foi interrompida. Envie o arquivo de novo.' } : d));
  const arquivos = new Map();   // id do documento -> File
  const reservas = new Map();   // id do documento -> texto usado se o OCR não carregar
  let aberto = null;            // documento em revisão
  let lendoFila = false;

  const salvar = () => window.Armazem.salvarFila(documentos);

  // Contra o que a duplicidade é conferida: notas aprovadas e documentos enviados antes.
  function registrosAnteriores(doc) {
    const aprovadas = window.Armazem.aprovadas().filter((r) => r.id !== doc.id)
      .map((r) => ({ nota: r.nota, arquivo: r.arquivo, aprovadaEm: r.aprovadaEm }));
    const antes = documentos.slice(0, documentos.indexOf(doc))
      .filter((d) => d.estado === 'lido').map((d) => ({ nota: d.nota, arquivo: d.nome }));
    return [...aprovadas, ...antes];
  }
  const conferir = (doc) => E.validar(doc.nota, { registros: registrosAnteriores(doc) });

  function situacao(doc) {
    if (doc.estado !== 'lido') return doc.estado;
    return conferir(doc).problemas.length ? 'alerta' : 'lido';
  }

  /* ------------------------------------------------------------------ */
  /* Envio e fila de leitura                                             */
  /* ------------------------------------------------------------------ */
  function novoId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function enfileirar(arquivo, textoReserva) {
    const doc = { id: novoId(), nome: arquivo.name, estado: 'fila', nota: notaVazia(), confianca: {},
      corrigidos: [], texto: '', previas: [] };
    arquivos.set(doc.id, arquivo);
    if (textoReserva) reservas.set(doc.id, textoReserva);
    documentos.push(doc);
  }

  function receber(lista) {
    const recusados = [];
    for (const arquivo of lista) {
      const tipoOk = /\.(pdf|jpe?g|png)$/i.test(arquivo.name) || /^(application\/pdf|image\/(jpeg|png))$/.test(arquivo.type);
      if (!tipoOk) recusados.push(arquivo.name + ' (use PDF, JPG ou PNG)');
      else if (arquivo.size > TAMANHO_MAXIMO) recusados.push(arquivo.name + ' (passa de 15 MB)');
      else enfileirar(arquivo);
    }
    if (recusados.length) avisar('Não enviado: ' + recusados.join(', ') + '.', true);
    desenharLista();
    processarFila();
  }

  // Aplica o texto lido ao documento e registra a leitura no painel.
  function aplicarTexto(doc, leitura) {
    const { nota, confianca } = E.extrair(leitura.texto, { confiancaOcr: leitura.confianca });
    Object.assign(doc, { estado: 'lido', erro: '', nota, confianca, corrigidos: [], texto: leitura.texto });
    if ('origem' in leitura) {
      doc.origem = leitura.origem;
      doc.tempoMs = leitura.tempoMs;
    }
    registrarLeitura(doc);
  }
  function registrarLeitura(doc) {
    window.Armazem.registrarLeitura({ id: doc.id, alerta: situacao(doc) === 'alerta',
      tempoMs: doc.tempoMs || null, simulado: doc.origem === 'reserva' });
  }

  async function processarFila() {
    if (lendoFila) return;
    lendoFila = true;
    let doc;
    while ((doc = documentos.find((d) => d.estado === 'fila'))) {
      doc.estado = 'lendo';
      desenharLista();
      let leitura;
      try {
        leitura = await window.Leitor.lerArquivo(arquivos.get(doc.id));
      } catch (erro) {
        doc.previas = erro.previas || [];
        if (reservas.has(doc.id)) {
          // Sem internet, as notas de exemplo seguem com o texto conhecido e tempo simulado.
          const tempoMs = 1400 + (doc.nome.length * 97) % 1300;
          await new Promise((r) => setTimeout(r, 500));
          leitura = { texto: reservas.get(doc.id), confianca: 100, origem: 'reserva', tempoMs, previas: doc.previas };
        } else {
          doc.estado = 'erro';
          doc.erro = erro.message;
        }
      }
      arquivos.delete(doc.id);
      reservas.delete(doc.id);
      // O documento pode ter sido removido durante a leitura.
      if (!documentos.includes(doc)) continue;
      if (leitura) {
        doc.previas = leitura.previas;
        aplicarTexto(doc, leitura);
      }
      salvar();
      desenharLista();
      if (aberto === doc) desenharRevisao();
    }
    lendoFila = false;
  }

  async function carregarExemplos() {
    $('carregar-exemplos').disabled = true;
    for (const nota of window.NOTAS_EXEMPLO) {
      const canvas = window.DesenhoNota.desenharNota(nota);
      const imagem = await new Promise((r) => canvas.toBlob(r, 'image/png'));
      enfileirar(new File([imagem], nota.arquivo, { type: 'image/png' }), window.DesenhoNota.textoDaNota(nota));
    }
    $('carregar-exemplos').disabled = false;
    desenharLista();
    processarFila();
  }

  function desenharLista() {
    $('lista-vazia').hidden = documentos.length > 0;
    $('tabela-arquivos').hidden = !documentos.length;
    $('lista').innerHTML = documentos.map((d) => {
      const s = situacao(d);
      const problemas = s === 'alerta' ? conferir(d).problemas.map((p) => p.titulo).join('. ') : d.erro || '';
      const pronto = s !== 'fila' && s !== 'lendo';
      return '<tr>' +
        '<td data-rotulo="Arquivo">' + (pronto
          ? '<a class="arquivo" href="#revisao=' + d.id + '">' + esc(d.nome) + '</a>'
          : '<span class="arquivo">' + esc(d.nome) + '</span>') + '</td>' +
        '<td data-rotulo="Fornecedor">' + esc(d.nota.fornecedor) + '</td>' +
        '<td data-rotulo="Número">' + esc(d.nota.numero) + '</td>' +
        '<td data-rotulo="Valor total" class="num">' + E.formatarMoeda(d.nota.valorTotal) + '</td>' +
        '<td data-rotulo="Situação"><span class="situacao ' + s + '">' + SITUACOES[s] + '</span>' +
          (problemas ? '<small>' + esc(problemas) + '</small>' : '') + '</td>' +
        '<td class="acao"><button type="button" class="remover" data-remover="' + d.id + '" aria-label="Remover ' +
          esc(d.nome) + ' da lista">Remover</button></td></tr>';
    }).join('');
  }

  /* ------------------------------------------------------------------ */
  /* Revisão                                                             */
  /* ------------------------------------------------------------------ */
  function etiqueta(caminho, nivel) {
    if (aberto.corrigidos.includes(caminho)) return '<span class="confianca corrigido">Corrigido</span>';
    return nivel ? '<span class="confianca ' + nivel + '">Confiança ' + NIVEIS[nivel] + '</span>' : '';
  }
  const mostrar = (campo, valor) => (!campo.numero ? valor || ''
    : campo.id === 'quantidade' ? E.formatarQuantidade(valor) : E.formatarValor(valor));

  function entrada(campo, caminho, valor) {
    return '<input id="c-' + caminho.replace(/\./g, '-') + '" data-caminho="' + caminho + '" type="' + (campo.tipo || 'text') +
      '" value="' + esc(mostrar(campo, valor)) + '"' + (campo.numero ? ' inputmode="decimal"' : '') +
      (campo.dica ? ' placeholder="' + campo.dica + '"' : '') + (campo.lista ? ' list="' + campo.lista + '"' : '') + '>';
  }

  function desenharItens() {
    const { itens } = aberto.nota;
    $('itens').innerHTML = itens.map((item, i) => '<div class="item" data-item="' + i + '" role="group" aria-label="Item ' + (i + 1) + '">' +
      CAMPOS_ITEM.map((c) => '<div class="campo ' + c.id + '"><label for="c-itens-' + i + '-' + c.id + '">' + c.rotulo + '</label>' +
        entrada(c, 'itens.' + i + '.' + c.id, item[c.id]) + '</div>').join('') +
      '<div class="item-pe"><span data-etiqueta="itens.' + i + '">' + etiqueta('itens.' + i, (aberto.confianca.itens || [])[i]) + '</span>' +
      '<button type="button" class="remover" data-remover-item="' + i + '" aria-label="Remover item ' + (i + 1) + '">Remover</button></div></div>').join('') ||
      '<p class="vazio">Nenhum item encontrado no documento.</p>';
  }

  function desenharRevisao() {
    const doc = aberto;
    const aprovada = doc.estado === 'aprovada';
    $('revisao-titulo').textContent = doc.nome;
    const segundos = doc.tempoMs ? (doc.tempoMs / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' s' : '';
    $('revisao-origem').textContent = {
      ocr: 'Imagem lida por OCR em ' + segundos,
      pdf: 'Texto lido direto do PDF em ' + segundos,
      reserva: 'OCR indisponível: exemplo preenchido com texto pronto, tempo simulado de ' + segundos
    }[doc.origem] || 'Leitura automática não concluída';

    $('documento').innerHTML = doc.previas.length
      ? doc.previas.map((p, i) => '<img src="' + p + '" alt="Página ' + (i + 1) + ' de ' + esc(doc.nome) + '">').join('')
      : '<p class="vazio">A imagem deste documento não está disponível nesta sessão.</p>';

    $('grade-campos').innerHTML = CAMPOS.map((c) => '<div class="campo' + (c.largo ? ' largo' : '') + '">' +
      '<label for="c-' + c.id + '">' + E.NOMES_CAMPOS[c.id] + (c.opcional ? ' <i>(opcional)</i>' : '') + '</label>' +
      entrada(c, c.id, doc.nota[c.id]) +
      '<span data-etiqueta="' + c.id + '">' + etiqueta(c.id, doc.confianca[c.id]) + '</span></div>').join('');
    desenharItens();
    $('texto').value = doc.texto;
    $('texto-lido').hidden = aprovada;
    $('texto-lido').open = doc.estado === 'erro';
    $('campos').disabled = aprovada;
    $('barra-aprovar').hidden = aprovada;
    atualizarConferencia();
  }

  function registroAnteriorHtml(r) {
    const quando = r.aprovadaEm
      ? 'Aprovada em ' + new Date(r.aprovadaEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
      : 'Enviada antes, aguardando aprovação';
    return '<dl class="anterior"><div><dt>Registro anterior</dt><dd>Nota ' + esc(r.nota.numero) + ', ' + esc(r.nota.fornecedor) +
      '</dd></div><div><dt>CNPJ</dt><dd>' + esc(r.nota.cnpj) + '</dd></div><div><dt>Emissão e valor</dt><dd>' +
      E.formatarData(r.nota.dataEmissao) + ', ' + E.formatarMoeda(r.nota.valorTotal) + '</dd></div><div><dt>Situação</dt><dd>' +
      quando + '</dd></div><div><dt>Arquivo</dt><dd>' + esc(r.arquivo) + '</dd></div></dl>';
  }

  // Refaz a conferência sem redesenhar os campos, para não atrapalhar a digitação.
  function atualizarConferencia() {
    const doc = aberto;
    if (doc.estado === 'aprovada') {
      $('avisos').innerHTML = '<div class="aviso certo"><strong>Nota aprovada</strong><p>Já está no <a href="historico.html">histórico</a>, pronta para exportar.</p></div>';
      return;
    }
    const { problemas, podeAprovar } = conferir(doc);
    const erroLeitura = doc.estado === 'erro'
      ? '<div class="aviso bloqueio"><strong>Leitura não concluída</strong><p>' + esc(doc.erro) + ' Você também pode preencher os campos à mão.</p></div>' : '';
    $('avisos').innerHTML = erroLeitura + (problemas.map((p) => '<div class="aviso ' + (p.bloqueia ? 'bloqueio' : 'atencao') +
      '" data-codigo="' + p.codigo + '"><strong>' + p.titulo + '</strong><p>' + esc(p.mensagem) + '</p>' +
      (p.anterior ? registroAnteriorHtml(p.anterior) : '') + '</div>').join('') ||
      '<div class="aviso certo"><strong>Nenhum problema encontrado</strong><p>Confira os dados e aprove a nota.</p></div>');

    const vazios = problemas.filter((p) => p.codigo === 'obrigatorio').flatMap((p) => p.campos);
    const alertas = problemas.filter((p) => p.codigo !== 'obrigatorio').flatMap((p) => p.campos);
    document.querySelectorAll('#campos input').forEach((el) => {
      const caminho = el.dataset.caminho;
      el.classList.toggle('campo-vazio', vazios.includes(caminho));
      el.classList.toggle('campo-alerta', alertas.includes(caminho));
      el.setAttribute('aria-invalid', String(vazios.includes(caminho) || alertas.includes(caminho)));
    });

    $('soma-itens').textContent = E.formatarMoeda(doc.nota.itens.reduce((s, i) => s + E.centavos(i.valorTotal), 0) / 100);
    const avisos = problemas.filter((p) => !p.bloqueia).length;
    $('aprovar').disabled = !podeAprovar;
    $('aprovar').textContent = !podeAprovar || !avisos ? 'Aprovar nota'
      : 'Aprovar com ' + avisos + (avisos === 1 ? ' alerta' : ' alertas');
    $('motivo-bloqueio').textContent = podeAprovar ? ''
      : problemas.some((p) => p.codigo === 'duplicidade') ? 'Aprovação bloqueada: nota duplicada.'
        : 'Aprovação bloqueada: há campos obrigatórios vazios.';
  }

  function marcarCorrigido(caminho) {
    if (!aberto.corrigidos.includes(caminho)) aberto.corrigidos.push(caminho);
    const el = document.querySelector('[data-etiqueta="' + caminho + '"]');
    if (el) el.innerHTML = etiqueta(caminho);
  }

  // Um documento com erro de leitura passa a valer quando alguém preenche os dados.
  function assumirPreenchimentoManual() {
    if (aberto.estado !== 'erro') return;
    aberto.estado = 'lido';
    registrarLeitura(aberto);
  }

  function aoDigitar(evento) {
    const caminho = evento.target.dataset.caminho;
    if (!caminho) return;
    const [campo, indice, sub] = caminho.split('.');
    const definicao = sub ? CAMPOS_ITEM.find((c) => c.id === sub) : CAMPOS.find((c) => c.id === campo);
    const valor = definicao.numero ? E.lerNumero(evento.target.value) : evento.target.value.trim();
    assumirPreenchimentoManual();
    if (sub) {
      const item = aberto.nota.itens[indice];
      item[sub] = valor;
      // Mudou quantidade ou preço: o total da linha acompanha.
      if ((sub === 'quantidade' || sub === 'valorUnitario') && item.quantidade != null && item.valorUnitario != null) {
        item.valorTotal = E.centavos(item.quantidade * item.valorUnitario) / 100;
        $('c-itens-' + indice + '-valorTotal').value = E.formatarValor(item.valorTotal);
      }
      marcarCorrigido('itens.' + indice);
    } else {
      aberto.nota[campo] = valor;
      marcarCorrigido(campo);
    }
    atualizarConferencia();
    salvar();
  }

  // Ao sair do campo, mostra o valor no formato final.
  function aoSairDoCampo(evento) {
    const caminho = evento.target.dataset.caminho;
    if (!caminho) return;
    const [campo, indice, sub] = caminho.split('.');
    const definicao = sub ? CAMPOS_ITEM.find((c) => c.id === sub) : CAMPOS.find((c) => c.id === campo);
    if (campo === 'cnpj') aberto.nota.cnpj = E.formatarCnpj(aberto.nota.cnpj);
    evento.target.value = mostrar(definicao, sub ? aberto.nota.itens[indice][sub] : aberto.nota[campo]);
    atualizarConferencia();
    salvar();
  }

  function aprovar(evento) {
    evento.preventDefault();
    const doc = aberto;
    if (!doc || doc.estado === 'aprovada') return;
    // Confere de novo na hora: outra aba pode ter aprovado a mesma nota.
    const { problemas, podeAprovar } = conferir(doc);
    if (!podeAprovar) { atualizarConferencia(); return; }
    const gravou = window.Armazem.aprovar({ id: doc.id, arquivo: doc.nome, aprovadaEm: new Date().toISOString(),
      nota: doc.nota, alertas: problemas.map((p) => p.titulo), corrigida: doc.corrigidos.length > 0 });
    if (!gravou) {
      avisar('O navegador não permitiu gravar a aprovação. Libere o armazenamento local e tente de novo.', true);
      return;
    }
    doc.estado = 'aprovada';
    salvar();
    avisar('Nota ' + doc.nota.numero + ' aprovada. Ela já está no histórico.');
    location.hash = '';
  }

  /* ------------------------------------------------------------------ */
  /* Navegação e eventos                                                 */
  /* ------------------------------------------------------------------ */
  let relogioRecado;
  function avisar(texto, erro) {
    $('recado').textContent = texto;
    $('recado').classList.toggle('erro', !!erro);
    $('recado').hidden = false;
    clearTimeout(relogioRecado);
    relogioRecado = setTimeout(() => { $('recado').hidden = true; }, erro ? 8000 : 4500);
  }

  function navegar() {
    const id = (location.hash.match(/^#revisao=(\w+)$/) || [])[1];
    aberto = documentos.find((d) => d.id === id && d.estado !== 'fila' && d.estado !== 'lendo') || null;
    $('tela-envio').hidden = !!aberto;
    $('tela-revisao').hidden = !aberto;
    if (aberto) {
      desenharRevisao();
      $('revisao-titulo').focus({ preventScroll: true });
    } else desenharLista();
    window.scrollTo(0, 0);
  }

  const area = $('area-envio');
  let arrastando = 0;
  window.addEventListener('dragenter', () => { arrastando++; area.classList.add('sobre'); });
  window.addEventListener('dragleave', () => { if (--arrastando <= 0) { arrastando = 0; area.classList.remove('sobre'); } });
  // Soltar em qualquer ponto da tela de envio funciona e nunca abre o arquivo no navegador.
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => {
    e.preventDefault();
    arrastando = 0;
    area.classList.remove('sobre');
    if (!aberto && e.dataTransfer.files.length) receber([...e.dataTransfer.files]);
  });
  $('escolher').addEventListener('change', (e) => { receber([...e.target.files]); e.target.value = ''; });
  $('carregar-exemplos').addEventListener('click', carregarExemplos);

  $('lista').addEventListener('click', (e) => {
    const id = e.target.dataset.remover;
    if (!id) return;
    documentos = documentos.filter((d) => d.id !== id);
    salvar();
    desenharLista();
  });

  $('formulario').addEventListener('input', aoDigitar);
  $('formulario').addEventListener('focusout', aoSairDoCampo);
  $('formulario').addEventListener('submit', aprovar);
  $('adicionar-item').addEventListener('click', () => {
    assumirPreenchimentoManual();
    aberto.nota.itens.push({ descricao: '', quantidade: null, valorUnitario: null, valorTotal: null });
    aberto.corrigidos.push('itens.' + (aberto.nota.itens.length - 1));
    desenharItens();
    atualizarConferencia();
    salvar();
    $('c-itens-' + (aberto.nota.itens.length - 1) + '-descricao').focus();
  });
  $('itens').addEventListener('click', (e) => {
    if (e.target.dataset.removerItem === undefined) return;
    const i = Number(e.target.dataset.removerItem);
    aberto.nota.itens.splice(i, 1);
    (aberto.confianca.itens || []).splice(i, 1);
    // As marcas de correção acompanham a nova numeração dos itens.
    aberto.corrigidos = aberto.corrigidos.filter((c) => c !== 'itens.' + i).map((c) => {
      const n = Number(c.split('.')[1]);
      return n > i ? 'itens.' + (n - 1) : c;
    });
    desenharItens();
    atualizarConferencia();
    salvar();
  });
  $('extrair-novamente').addEventListener('click', () => {
    if (!$('texto').value.trim()) { avisar('Cole o texto da nota antes de extrair.', true); return; }
    aplicarTexto(aberto, { texto: $('texto').value, confianca: 100 });
    salvar();
    desenharRevisao();
    avisar('Campos extraídos do texto.');
  });
  window.addEventListener('hashchange', navegar);

  $('formas-pagamento').innerHTML = E.REGRAS.formasPagamento.map((f) => '<option value="' + f + '">').join('');

  // Deixa o OCR carregado antes do primeiro envio.
  $('estado-ocr').textContent = 'Preparando o leitor de imagens…';
  window.Leitor.prepararOcr().then(
    () => { $('estado-ocr').textContent = 'Leitor de imagens pronto. A leitura acontece neste computador.'; },
    () => { $('estado-ocr').textContent = 'Leitor de imagens sem conexão. As notas de exemplo usam texto pronto; em outros arquivos, cole o texto na revisão.'; });

  salvar();
  navegar();
})();
