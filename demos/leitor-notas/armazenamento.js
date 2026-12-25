/*
 * armazenamento.js
 * Guarda tudo no próprio navegador:
 *   localStorage    notas aprovadas e registro das leituras (sobrevivem ao fechar)
 *   sessionStorage  fila de documentos e prévias (somem ao fechar a aba)
 */
(function () {
  'use strict';
  const CHAVES = { aprovadas: 'leitor-notas:aprovadas', leituras: 'leitor-notas:leituras', fila: 'leitor-notas:fila' };

  function ler(area, chave) {
    try {
      const valor = JSON.parse(window[area].getItem(chave));
      return Array.isArray(valor) ? valor : [];
    } catch (e) {
      return [];
    }
  }
  function gravar(area, chave, valor) {
    try {
      window[area].setItem(chave, JSON.stringify(valor));
      return true;
    } catch (e) {
      return false;
    }
  }

  window.Armazem = {
    aprovadas: () => ler('localStorage', CHAVES.aprovadas),
    // Devolve false se o navegador recusar a gravação.
    aprovar(registro) {
      return gravar('localStorage', CHAVES.aprovadas, [...this.aprovadas(), registro]);
    },

    leituras: () => ler('localStorage', CHAVES.leituras),
    registrarLeitura(leitura) {
      const outras = this.leituras().filter((l) => l.id !== leitura.id);
      gravar('localStorage', CHAVES.leituras, [...outras, leitura]);
    },

    fila: () => ler('sessionStorage', CHAVES.fila),
    // Sem espaço para as prévias, guarda pelo menos os dados.
    salvarFila(documentos) {
      if (!gravar('sessionStorage', CHAVES.fila, documentos)) {
        gravar('sessionStorage', CHAVES.fila, documentos.map((d) => ({ ...d, previas: [] })));
      }
    },

    limpar() {
      try {
        localStorage.removeItem(CHAVES.aprovadas);
        localStorage.removeItem(CHAVES.leituras);
        sessionStorage.removeItem(CHAVES.fila);
      } catch (e) { /* armazenamento bloqueado: não há o que limpar */ }
    }
  };
})();
