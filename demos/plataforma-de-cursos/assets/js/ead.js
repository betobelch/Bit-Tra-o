// Interações comuns ao protótipo e ao tema: menu, lista de aulas, abas e mostrar senha.
(() => {
  const $ = (s, e = document) => e.querySelector(s);
  const $$ = (s, e = document) => [...e.querySelectorAll(s)];

  // Menu do topo em telas pequenas
  const botaoMenu = $('.ead-topo__botao');
  const menu = $('#menu-principal');
  if (botaoMenu && menu) {
    const alternar = (aberto) => {
      menu.classList.toggle('aberta', aberto);
      botaoMenu.setAttribute('aria-expanded', aberto);
    };
    botaoMenu.addEventListener('click', () => alternar(!menu.classList.contains('aberta')));
    menu.addEventListener('click', (e) => e.target.closest('a') && alternar(false));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menu.classList.contains('aberta')) {
        alternar(false);
        botaoMenu.focus();
      }
    });
  }

  // Lista de aulas: barra lateral no computador, gaveta em tablet e celular
  const lateral = $('.ead-aula__lateral');
  const abrir = $('.ead-aula__abrir');
  if (lateral && abrir) {
    const fundo = $('.ead-aula__fundo');
    const estreita = matchMedia('(max-width: 1023px)');
    const alternar = (aberta) => {
      lateral.classList.toggle('aberta', aberta);
      abrir.setAttribute('aria-expanded', aberta);
      if (fundo) fundo.hidden = !aberta;
      document.body.style.overflow = aberta ? 'hidden' : '';
    };
    const fechar = () => {
      if (!lateral.classList.contains('aberta')) return;
      alternar(false);
      abrir.focus();
    };
    abrir.addEventListener('click', () => {
      alternar(true);
      $('[data-fechar-lateral]', lateral)?.focus();
    });
    $$('[data-fechar-lateral]').forEach((b) => b.addEventListener('click', fechar));
    lateral.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') fechar();
      if (e.key !== 'Tab' || !lateral.classList.contains('aberta')) return;
      const focaveis = $$('a, button, summary', lateral).filter((x) => x.checkVisibility());
      const borda = e.shiftKey ? focaveis[0] : focaveis.at(-1);
      if (document.activeElement === borda) {
        e.preventDefault();
        (e.shiftKey ? focaveis.at(-1) : focaveis[0]).focus();
      }
    });
    estreita.addEventListener('change', () => alternar(false));

    // Deixa a aula atual visível na lista quando ela é longa
    const atual = $('[aria-current]', lateral);
    if (atual) lateral.scrollTop = Math.max(0, atual.offsetTop - lateral.clientHeight / 2);
  }

  // Abas com setas do teclado
  for (const abas of $$('[data-abas]')) {
    const botoes = $$('[role="tab"]', abas);
    const ativar = (b, foco) => {
      for (const x of botoes) {
        const ativo = x === b;
        x.setAttribute('aria-selected', ativo);
        x.tabIndex = ativo ? 0 : -1;
        document.getElementById(x.getAttribute('aria-controls')).hidden = !ativo;
      }
      if (foco) b.focus();
    };
    botoes.forEach((b, i) => {
      b.addEventListener('click', () => ativar(b));
      b.addEventListener('keydown', (e) => {
        const destino = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: botoes.length - 1 }[e.key];
        if (destino === undefined) return;
        e.preventDefault();
        ativar(botoes[(destino + botoes.length) % botoes.length], true);
      });
    });
  }

  // Mostrar e ocultar senha
  for (const botao of $$('[data-ver-senha]')) {
    botao.addEventListener('click', () => {
      const campo = botao.parentElement.querySelector('input');
      const mostrar = campo.type === 'password';
      campo.type = mostrar ? 'text' : 'password';
      botao.setAttribute('aria-pressed', mostrar);
      botao.firstChild.textContent = mostrar ? 'Ocultar' : 'Mostrar';
    });
  }
})();
