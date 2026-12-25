/*
 * leitor.js
 * Transforma um arquivo em texto. Imagens passam pelo OCR (Tesseract.js); PDFs
 * usam o texto embutido (PDF.js) e só vão para o OCR quando são digitalizados.
 * Tudo roda no navegador: o arquivo não é enviado a lugar nenhum.
 *
 * Para usar outro OCR, troque o conteúdo de reconhecer(canvas): ela só precisa
 * devolver { texto, confianca }.
 */
(function () {
  'use strict';

  const CDN = {
    tesseract: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js',
    pdf: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js',
    pdfWorker: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js'
  };
  const PAGINAS_MAXIMAS = 3;      // páginas de PDF lidas por documento
  const LADO_MAXIMO = 2200;       // fotos maiores são reduzidas antes do OCR
  const LARGURA_PREVIA = 1000;
  const ESPERA_MAXIMA = 45000;    // para baixar o OCR, em milissegundos

  function comPrazo(promessa, ms, mensagem) {
    let relogio;
    return Promise.race([
      promessa,
      new Promise((_, falhar) => { relogio = setTimeout(() => falhar(new Error(mensagem)), ms); })
    ]).finally(() => clearTimeout(relogio));
  }

  const scripts = {};
  function carregarScript(url) {
    scripts[url] = scripts[url] || new Promise((pronto, falhar) => {
      const s = document.createElement('script');
      s.src = url;
      s.onload = pronto;
      s.onerror = () => { delete scripts[url]; s.remove(); falhar(new Error('Sem acesso à internet para carregar o leitor.')); };
      document.head.append(s);
    });
    return scripts[url];
  }

  /* ---------- OCR ---------- */
  let ocr = null;
  function prepararOcr() {
    if (!ocr) {
      ocr = comPrazo((async () => {
        await carregarScript(CDN.tesseract);
        const trabalhador = await window.Tesseract.createWorker('por', 1, { errorHandler: () => {} });
        // Modo 6: trata a página como um bloco só, o que mantém cada item em uma linha.
        await trabalhador.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '0' });
        return trabalhador;
      })(), ESPERA_MAXIMA, 'O leitor de imagens demorou demais para carregar.');
      // Se falhar, a próxima leitura tenta de novo.
      ocr.catch(() => { ocr = null; });
    }
    return ocr;
  }

  async function reconhecer(canvas) {
    const trabalhador = await prepararOcr();
    const { data } = await trabalhador.recognize(canvas);
    return { texto: data.text, confianca: data.confidence };
  }

  /* ---------- Imagens e PDFs ---------- */
  function redimensionar(origem, largura, altura, escala) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(largura * escala);
    canvas.height = Math.round(altura * escala);
    const c = canvas.getContext('2d');
    c.fillStyle = '#fff';
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.drawImage(origem, 0, 0, canvas.width, canvas.height);
    return canvas;
  }
  const previa = (canvas) => redimensionar(canvas, canvas.width, canvas.height,
    Math.min(1, LARGURA_PREVIA / canvas.width)).toDataURL('image/jpeg', 0.8);

  async function abrirImagem(arquivo) {
    let imagem;
    try {
      imagem = await createImageBitmap(arquivo);
    } catch (e) {
      throw new Error('A imagem está corrompida ou não é JPG nem PNG.');
    }
    const escala = Math.min(1, LADO_MAXIMO / Math.max(imagem.width, imagem.height));
    return [{ canvas: redimensionar(imagem, imagem.width, imagem.height, escala), texto: '' }];
  }

  // Junta os pedaços de texto do PDF em linhas, pela altura na página.
  function linhasDoPdf(conteudo) {
    const linhas = [];
    conteudo.items.filter((i) => i.str.trim()).forEach((i) => {
      const [x, y] = [i.transform[4], i.transform[5]];
      let linha = linhas.find((l) => Math.abs(l.y - y) < 4);
      if (!linha) linhas.push(linha = { y, partes: [] });
      linha.partes.push({ x, texto: i.str });
    });
    return linhas.sort((a, b) => b.y - a.y)
      .map((l) => l.partes.sort((a, b) => a.x - b.x).map((p) => p.texto).join(' ')).join('\n');
  }

  async function abrirPdf(arquivo) {
    await comPrazo(carregarScript(CDN.pdf), ESPERA_MAXIMA, 'O leitor de PDF demorou demais para carregar.');
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = CDN.pdfWorker;
    let pdf;
    try {
      pdf = await window.pdfjsLib.getDocument({ data: await arquivo.arrayBuffer(), isEvalSupported: false }).promise;
    } catch (e) {
      throw new Error(e && e.name === 'PasswordException'
        ? 'O PDF está protegido por senha.' : 'O PDF está corrompido ou não pôde ser aberto.');
    }
    const paginas = [];
    for (let n = 1; n <= Math.min(pdf.numPages, PAGINAS_MAXIMAS); n++) {
      const pagina = await pdf.getPage(n);
      const base = pagina.getViewport({ scale: 1 });
      const vista = pagina.getViewport({ scale: Math.min(2.2, LADO_MAXIMO / Math.max(base.width, base.height)) });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(vista.width);
      canvas.height = Math.round(vista.height);
      await pagina.render({ canvasContext: canvas.getContext('2d'), viewport: vista }).promise;
      paginas.push({ canvas, texto: linhasDoPdf(await pagina.getTextContent()) });
    }
    pdf.destroy();
    return paginas;
  }

  const ehPdf = (arquivo) => arquivo.type === 'application/pdf' || /\.pdf$/i.test(arquivo.name);

  /*
   * Lê um arquivo e devolve { texto, confianca, origem, previas, tempoMs }.
   * Em caso de erro, a exceção leva as prévias que já existirem em erro.previas.
   */
  async function lerArquivo(arquivo) {
    const inicio = performance.now();
    const paginas = await (ehPdf(arquivo) ? abrirPdf(arquivo) : abrirImagem(arquivo));
    const previas = paginas.map((p) => previa(p.canvas));
    try {
      let origem = 'pdf';
      const confiancas = [];
      for (const pagina of paginas) {
        if (pagina.texto.replace(/\s/g, '').length >= 40) { confiancas.push(100); continue; }
        origem = 'ocr';
        const lido = await reconhecer(pagina.canvas);
        pagina.texto = lido.texto;
        confiancas.push(lido.confianca);
      }
      const texto = paginas.map((p) => p.texto).join('\n').trim();
      if (!texto) throw new Error('Nenhum texto foi encontrado no documento.');
      return { texto, origem, previas, confianca: Math.min(...confiancas), tempoMs: performance.now() - inicio };
    } catch (erro) {
      const e = erro instanceof Error ? erro : new Error('O leitor de imagens não pôde ser carregado.');
      e.previas = previas;
      throw e;
    }
  }

  window.Leitor = { lerArquivo, prepararOcr };
})();
