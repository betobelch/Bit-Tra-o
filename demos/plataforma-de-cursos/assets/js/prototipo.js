// Simulações do protótipo estático: sessão, matrícula, progresso, vídeo e formulários.
// Tudo fica no localStorage deste navegador. Nada disso vai para o tema WordPress.
(() => {
  const CHAVE = 'ead-piloto';
  const raiz = document.documentElement.dataset.raiz ?? '';
  const { cursos, matriculas, cursoAtual } = window.EAD;

  const inicial = () => ({ sessao: null, matriculas: structuredClone(matriculas), cursoAtual, notas: {}, aviso: '' });
  let estado = inicial();
  try {
    estado = { ...estado, ...JSON.parse(localStorage.getItem(CHAVE) ?? '{}') };
  } catch {
    // Sem acesso ao armazenamento: a demonstração segue com o estado inicial.
  }
  const salvar = () => {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(estado));
    } catch {
      // Navegação privada ou armazenamento bloqueado.
    }
  };

  // Aplicado antes de o corpo carregar, para o cabeçalho certo aparecer de primeira.
  const aplicarSessao = () => {
    if (estado.sessao) document.documentElement.dataset.sessao = estado.sessao;
    else delete document.documentElement.dataset.sessao;
  };
  aplicarSessao();

  const $ = (s, e = document) => e.querySelector(s);
  const $$ = (s, e = document) => [...e.querySelectorAll(s)];

  const feitas = (slug) => estado.matriculas[slug] ?? [];
  const total = (slug) => cursos[slug].aulas.length;
  const concluido = (slug) => slug in estado.matriculas && feitas(slug).length === total(slug);
  const proxima = (slug) => {
    const i = cursos[slug].aulas.findIndex((_, k) => !feitas(slug).includes(k));
    return i < 0 ? 0 : i;
  };
  const matricular = (slug) => {
    if (slug in cursos && !(slug in estado.matriculas)) estado.matriculas[slug] = [];
    if (slug in cursos && !concluido(slug)) estado.cursoAtual = slug;
  };

  let relogioAviso;
  function avisar(texto) {
    $('.ead-aviso')?.remove();
    const caixa = document.createElement('div');
    caixa.className = 'ead-aviso';
    caixa.setAttribute('role', 'status');
    document.body.append(caixa);
    caixa.textContent = texto;
    clearTimeout(relogioAviso);
    relogioAviso = setTimeout(() => caixa.remove(), 6000);
  }

  function atualizar() {
    const aulaAberta = document.body.dataset.aula;
    for (const t of $$('[data-trilha]')) {
      const slug = t.dataset.trilha;
      const atual = aulaAberta !== undefined ? Number(aulaAberta) : concluido(slug) ? -1 : proxima(slug);
      $$('i', t).forEach((seg, k) => {
        seg.className = k === atual && (aulaAberta !== undefined || !feitas(slug).includes(k)) ? 'atual' : feitas(slug).includes(k) ? 'feita' : '';
      });
      t.setAttribute('aria-label', `${feitas(slug).length} de ${total(slug)} aulas concluídas`);
    }
    $$('[data-conta]').forEach((e) => (e.textContent = `${feitas(e.dataset.conta).length} de ${total(e.dataset.conta)} aulas`));
    $$('[data-pct]').forEach((e) => (e.textContent = `${Math.round((feitas(e.dataset.pct).length / total(e.dataset.pct)) * 100)}%`));
    $$('[data-proxima]').forEach((e) => (e.href = raiz + cursos[e.dataset.proxima].aulas[proxima(e.dataset.proxima)].url));
    $$('[data-proxima-titulo]').forEach((e) => (e.textContent = cursos[e.dataset.proximaTitulo].aulas[proxima(e.dataset.proximaTitulo)].titulo));
    $$('[data-se-matriculado]').forEach((e) => (e.hidden = !(e.dataset.seMatriculado in estado.matriculas)));
    $$('[data-se-nao-matriculado]').forEach((e) => (e.hidden = e.dataset.seNaoMatriculado in estado.matriculas));

    for (const item of $$('[data-item]')) {
      const feita = feitas(document.body.dataset.curso).includes(Number(item.dataset.item));
      item.classList.toggle('feita', feita);
      $('[data-estado]', item).textContent = feita ? ' (concluída)' : '';
    }
    if ($('.ead-painel')) atualizarPainel();
  }

  function atualizarPainel() {
    const slugs = Object.keys(estado.matriculas);
    $$('[data-matricula]').forEach((e) => (e.hidden = !slugs.includes(e.dataset.matricula)));
    $$('[data-andamento]').forEach((e) => (e.hidden = !slugs.includes(e.dataset.andamento) || concluido(e.dataset.andamento)));
    $$('[data-concluido]').forEach((e) => (e.hidden = !concluido(e.dataset.concluido)));

    const tudo = slugs.reduce((n, s) => n + total(s), 0);
    const prontas = slugs.reduce((n, s) => n + feitas(s).length, 0);
    $('[data-geral="pct"]').textContent = `${Math.round((prontas / tudo) * 100)}%`;
    $('[data-geral="conta"]').textContent = `${prontas} de ${tudo} aulas`;

    const abertos = slugs.filter((s) => !concluido(s));
    $('[data-vazio-andamento]').hidden = abertos.length > 0;
    const slug = abertos.includes(estado.cursoAtual) ? estado.cursoAtual : abertos[0];
    $('.ead-proxima').hidden = !slug;
    if (!slug) return;
    const aula = cursos[slug].aulas[proxima(slug)];
    const agora = (n) => $(`[data-agora="${n}"]`);
    agora('titulo').textContent = aula.titulo;
    agora('curso').textContent = cursos[slug].titulo;
    agora('modulo').textContent = aula.modulo;
    agora('resumo').textContent = aula.resumo;
    agora('min').textContent = `${aula.min} min`;
    agora('link').href = raiz + aula.url;
    const modelo = $(`.ead-geral [data-trilha="${slug}"]`).cloneNode(true);
    agora('trilha').replaceChildren(modelo);
  }

  function prepararPlayer() {
    const player = $('[data-player]');
    if (!player) return;
    const fim = Number(player.dataset.segundos);
    const barra = $('input', player);
    const tempo = $('[data-player-tempo]', player);
    const formato = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    let intervalo = null;
    const mostrar = () => {
      tempo.textContent = `${formato(barra.value)} / ${formato(fim)}`;
      barra.setAttribute('aria-valuetext', `${formato(barra.value)} de ${formato(fim)}`);
    };
    const tocar = (sim) => {
      clearInterval(intervalo);
      player.classList.toggle('tocando', sim);
      $('[data-icone="play"]', player).hidden = sim;
      $('[data-icone="pausa"]', player).hidden = !sim;
      $$('[data-player-botao]', player).forEach((b) => b.setAttribute('aria-label', sim ? 'Pausar aula' : 'Reproduzir aula'));
      if (sim) {
        intervalo = setInterval(() => {
          barra.value = Number(barra.value) + 1;
          mostrar();
          if (Number(barra.value) >= fim) tocar(false);
        }, 1000);
      }
    };
    $$('[data-player-botao]', player).forEach((b) =>
      b.addEventListener('click', () => {
        tocar(!player.classList.contains('tocando'));
        if (b.classList.contains('ead-player__grande')) $('.ead-player__controles button', player).focus();
      })
    );
    barra.addEventListener('input', mostrar);
  }

  function mensagemDeErro(campo, form) {
    const v = campo.value.trim();
    if (campo.name === 'confirmar' && v && v !== form.elements.senha.value) return 'As senhas não são iguais.';
    if (campo.validity.valueMissing) {
      return { email: 'Informe seu e-mail.', senha: 'Informe sua senha.', confirmar: 'Repita a senha.', nome: 'Informe seu nome.', sobrenome: 'Informe seu sobrenome.' }[campo.name];
    }
    if (campo.validity.typeMismatch) return 'Confira o e-mail. Ele deve ter o formato nome@provedor.com.';
    if (campo.validity.tooShort || (campo.minLength > 0 && v.length < campo.minLength)) return `Use pelo menos ${campo.minLength} caracteres.`;
    return '';
  }

  function prepararFormularios() {
    const pedido = new URLSearchParams(location.search).get('curso');
    const curso = pedido && Object.hasOwn(cursos, pedido) ? pedido : null;
    if (curso) {
      $$('[data-manter-curso]').forEach((a) => (a.href += `?curso=${curso}`));
      const intro = $('[data-intro]');
      if (intro) intro.textContent = `Para se matricular em ${cursos[curso].titulo}, ${$('[data-form="cadastro"]') ? 'crie sua conta' : 'entre na sua conta'}.`;
    }
    const form = $('[data-form]');
    if (!form) return;
    const campos = $$('.ead-campo input', form);
    const validar = (campo) => {
      const erro = mensagemDeErro(campo, form);
      const alvo = document.getElementById(`${campo.id}-erro`);
      alvo.textContent = erro;
      alvo.hidden = !erro;
      if (erro) campo.setAttribute('aria-invalid', 'true');
      else campo.removeAttribute('aria-invalid');
      return !erro;
    };
    campos.forEach((c) => c.addEventListener('input', () => c.getAttribute('aria-invalid') && validar(c)));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const invalidos = campos.filter((c) => !validar(c));
      if (invalidos.length) return invalidos[0].focus();

      const tipo = form.dataset.form;
      if (tipo === 'recuperar') {
        form.hidden = true;
        $('[data-intro]').hidden = true;
        const ok = $('[data-enviado]');
        ok.hidden = false;
        return ok.focus();
      }
      if (tipo === 'nova-senha') {
        estado.aviso = 'Senha alterada (simulação). Entre com a nova senha.';
        salvar();
        location.href = `${raiz}entrar.html`;
        return;
      }
      estado.sessao = 'aluno';
      if (tipo === 'cadastro') estado.aviso = 'Conta criada (simulação). Este é o painel de uma aluna de demonstração.';
      if (curso) {
        matricular(curso);
        estado.aviso = `Matrícula confirmada em ${cursos[curso].titulo} (simulação).`;
      }
      salvar();
      location.href = `${raiz}painel.html`;
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    const { exige, curso, aula } = document.body.dataset;
    if (exige) {
      estado.sessao = exige;
      if (curso) matricular(curso);
      aplicarSessao();
      salvar();
    }
    atualizar();
    prepararPlayer();
    prepararFormularios();

    if (estado.aviso) {
      avisar(estado.aviso);
      estado.aviso = '';
      salvar();
    }

    const notas = $('[data-notas]');
    if (notas) {
      const chave = `${curso}:${aula}`;
      notas.value = estado.notas[chave] ?? '';
      notas.addEventListener('input', () => {
        estado.notas[chave] = notas.value;
        salvar();
      });
    }

    document.addEventListener('click', (e) => {
      const alvo = e.target.closest('[data-sair], [data-reiniciar], [data-matricular], [data-concluir], [data-aviso]');
      if (!alvo) return;
      if ('sair' in alvo.dataset) {
        estado.sessao = null;
        salvar();
      } else if ('reiniciar' in alvo.dataset) {
        estado = { ...inicial(), aviso: 'Demonstração reiniciada.' };
        salvar();
        location.href = `${raiz}index.html`;
      } else if (alvo.dataset.matricular) {
        matricular(alvo.dataset.matricular);
        salvar();
        atualizar();
        $('#matricula-ok').showModal();
      } else if ('concluir' in alvo.dataset) {
        const lista = feitas(curso);
        if (!lista.includes(Number(aula))) lista.push(Number(aula));
        estado.matriculas[curso] = lista;
        const acabou = concluido(curso);
        if (acabou) estado.aviso = `Você concluiu ${cursos[curso].titulo}. Parabéns!`;
        salvar();
        location.href = acabou ? `${raiz}painel.html#concluidos` : alvo.dataset.destino;
      } else {
        avisar(alvo.dataset.aviso);
      }
    });
  });

  // Voltar pelo navegador restaura a página do cache: recarrega o estado salvo.
  window.addEventListener('pageshow', (e) => e.persisted && location.reload());
})();
