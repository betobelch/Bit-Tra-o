// Partes usadas pelas três telas: armazenamento, formatação, ícones e avisos.
(function () {
  const CHAVE = 'estudio-exemplo-leads';
  let memoria = null; // usada se o navegador bloquear o localStorage
  let aoMudar = () => {};

  // ---------------------------------------------------------------- Armazenamento

  function ler() {
    try {
      const texto = localStorage.getItem(CHAVE);
      const estado = texto && JSON.parse(texto);
      return estado && estado.versao === 1 && Array.isArray(estado.leads) ? estado : memoria;
    } catch { return memoria; }
  }

  function gravar(estado) {
    memoria = estado;
    try { localStorage.setItem(CHAVE, JSON.stringify(estado)); } catch { /* segue só em memória */ }
  }

  // Lê a versão mais recente, aplica a mudança, grava e redesenha.
  // Reler antes de mudar evita que duas abas abertas apaguem o trabalho uma da outra.
  function alterar(fn) {
    const estado = ler();
    const retorno = fn(estado, Date.now());
    gravar(estado);
    atualizar();
    return retorno;
  }

  async function carregarSeed() {
    // Em um servidor, lê o seed.json. Aberto com dois cliques, usa a cópia em seed.js.
    if (location.protocol.startsWith('http')) {
      try {
        const r = await fetch('seed.json');
        if (r.ok) return await r.json();
      } catch { /* cai na cópia */ }
    }
    return globalThis.SEED;
  }

  async function reiniciar() {
    gravar(Regras.semear(await carregarSeed(), Date.now()));
  }

  function atualizar() {
    const estado = ler();
    const atrasados = estado.leads.filter((l) => Regras.estaAtrasado(l, Date.now())).length;
    const selo = document.getElementById('selo-atrasados');
    selo.hidden = !atrasados;
    selo.textContent = `${atrasados} ${atrasados === 1 ? 'atrasado' : 'atrasados'}`;
    aoMudar(estado, Date.now());
  }

  async function iniciar(redesenhar) {
    aoMudar = redesenhar;
    if (!ler()) await reiniciar();
    const estado = ler();
    if (Regras.redistribuirOrfaos(estado)) gravar(estado);

    document.getElementById('reiniciar').addEventListener('click', async () => {
      if (!confirm('Voltar aos 40 leads iniciais? O que foi feito nesta demonstração será apagado.')) return;
      await reiniciar();
      location.reload();
    });
    // Outra aba mudou os dados: redesenha esta também.
    addEventListener('storage', (e) => { if (e.key === CHAVE && e.newValue) atualizar(); });
    // Relógio: faz os alertas aparecerem sem recarregar a página.
    setInterval(atualizar, 10000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) atualizar(); });
    atualizar();
  }

  // ---------------------------------------------------------------- Formatação

  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const moeda = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

  function duracao(ms) {
    const min = Math.floor(ms / 60000);
    if (min < 1) return 'menos de 1 min';
    if (min < 60) return `${min} min`;
    const h = Math.floor(min / 60);
    if (h < 48) return `${h} h`;
    return `${Math.floor(h / 24)} dias`;
  }

  const haQuanto = (ms) => (ms < 60000 ? 'agora' : `há ${duracao(ms)}`);

  function dataHora(ms) {
    const d = new Date(ms);
    const hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const inicio = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const dias = Math.round((inicio(d) - inicio(new Date())) / Regras.DIA);
    if (dias === 0) return `hoje às ${hora}`;
    if (dias === 1) return `amanhã às ${hora}`;
    if (dias === -1) return `ontem às ${hora}`;
    return `${d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} às ${hora}`;
  }

  const vendedor = (id) => CONFIG.vendedores.find((v) => v.id === id) || { nome: 'Sem responsável' };
  const iniciais = (nome) => nome.split(' ').map((p) => p[0]).slice(0, 2).join('');

  // ---------------------------------------------------------------- Ícones

  const TRACOS = {
    instagram: '<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.6"/><path d="M16.6 7.4h.01"/>',
    facebook: '<path d="M13 20v-7h3l.5-3.2H13V8.2c0-1 .5-1.7 1.8-1.7h1.7V3.8C16 3.7 15.2 3.6 14.3 3.6c-2.5 0-4.2 1.5-4.2 4.2v2H7.5V13h2.6v7"/>',
    whatsapp: '<path d="M4 20l1.3-3.9A8 8 0 1 1 8.2 19z"/><path d="M9 8.8c0 3.3 2.9 6.2 6.2 6.2l.8-1.7-2-1-.9.9c-1-.4-1.9-1.3-2.3-2.3l.9-.9-1-2z"/>',
    site: '<circle cx="12" cy="12" r="8.2"/><path d="M3.8 12h16.4M12 3.8c4.5 5 4.5 11.4 0 16.4M12 3.8c-4.5 5-4.5 11.4 0 16.4"/>',
    alerta: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
    frio: '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/>',
    fechar: '<path d="M6 6l12 12M18 6L6 18"/>',
    juntar: '<path d="M5 4v4c0 4 7 4 7 8v4M19 4v4c0 4-7 4-7 8"/>',
  };
  const icone = (id) => `<svg class="icone" viewBox="0 0 24 24" aria-hidden="true">${TRACOS[id]}</svg>`;
  const iconeOrigem = (id) =>
    `<span class="origem origem-${id}" title="${Regras.ORIGENS[id].nome}">${icone(id)}<span class="so-leitor">${Regras.ORIGENS[id].nome}</span></span>`;

  // ---------------------------------------------------------------- Avisos

  let relogioAviso;
  function avisar(texto) {
    const caixa = document.getElementById('aviso');
    // O painel lateral fica acima da página; o aviso precisa estar dentro dele para aparecer.
    (document.querySelector('dialog[open]') || document.body).append(caixa);
    caixa.textContent = texto;
    caixa.classList.add('visivel');
    clearTimeout(relogioAviso);
    relogioAviso = setTimeout(() => caixa.classList.remove('visivel'), 4500);
  }

  globalThis.App = {
    iniciar, ler, alterar, esc, moeda, duracao, haQuanto, dataHora, vendedor, iniciais, icone, iconeOrigem, avisar,
  };
})();
