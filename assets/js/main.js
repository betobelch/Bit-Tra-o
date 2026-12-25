// Menu, destaque da seção atual, copiar e-mail e formulário de contato.
(function () {
  'use strict';

  // Endereço do formulário no Formspree, no formato 'https://formspree.io/f/xxxxxxxx'.
  // Se ficar vazio, o formulário valida os campos e avisa que o envio não está ativo.
  // O domínio formspree.io já está liberado em "connect-src" na tag de CSP do index.html.
  var FORM_ENDPOINT = 'https://formspree.io/f/moejlkky';

  // WhatsApp que recebe as mensagens do botão do topo e dos "Quero um site assim", só números: 55 + DDD + número.
  // Se ficar vazio, os botões levam ao formulário de contato.
  var WHATSAPP = '5511912100452';

  var BT = window.BT;
  var $ = function (id) { return document.getElementById(id); };

  // mostra uma mensagem que acompanha a troca de idioma
  function showMsg(el, key) {
    if (!el) return;
    if (key) {
      el.setAttribute('data-msg', key);
      el.textContent = BT.t(key);
      el.hidden = false;
    } else {
      el.removeAttribute('data-msg');
      el.textContent = '';
      if (el.classList.contains('field-error')) el.hidden = true;
    }
  }

  // ano no rodapé
  var year = $('year');
  if (year) year.textContent = String(new Date().getFullYear());

  // menu no celular
  var menuBtn = $('menu-btn');
  var panel = $('panel');
  function setMenu(open) {
    if (!menuBtn || !panel) return;
    panel.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
  }
  if (menuBtn && panel) {
    menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
    panel.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('.nav a')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        menuBtn.focus();
      }
    });
    window.addEventListener('resize', function () { if (window.innerWidth >= 960) setMenu(false); });
  }

  // destaca no menu a seção que está na tela
  var links = {};
  Array.prototype.forEach.call(document.querySelectorAll('.nav a[href^="#"]'), function (a) {
    links[a.getAttribute('href').slice(1)] = a;
  });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        Object.keys(links).forEach(function (id) { links[id].removeAttribute('aria-current'); });
        var a = links[en.target.id];
        if (a) a.setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(links).forEach(function (id) {
      var sec = $(id);
      if (sec) io.observe(sec);
    });
  }

  // vitrine de projetos: um conjunto de abas por grupo, Sistemas próprios e Sites
  // (sem JavaScript, os projetos aparecem um embaixo do outro)
  Array.prototype.forEach.call(document.querySelectorAll('.showcase'), function (showcase) {
    var tabList = showcase.querySelector('.tabs');
    var cases = Array.prototype.slice.call(showcase.querySelectorAll('.case'));
    if (!tabList || !cases.length) return;
    var tabs = cases.map(function (panel) {
      var name = panel.querySelector('h4').textContent;
      var tab = document.createElement('button');
      tab.type = 'button';
      tab.className = 'tab';
      tab.id = panel.id.replace('case-', 'tab-');
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', panel.id);
      tab.textContent = name;
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tab.id);
      panel.tabIndex = 0;
      tabList.appendChild(tab);
      return tab;
    });

    // só os destaques (data-featured) aparecem no começo; o botão "Ver todos" ou um link direto mostra o resto
    var showAll = showcase.querySelector('.show-all');
    var expand = function () {
      tabs.forEach(function (tab) { tab.hidden = false; });
      tabList.classList.add('is-all');
      if (showAll) showAll.hidden = true;
    };
    if (showAll) {
      tabs.forEach(function (tab, i) { tab.hidden = !cases[i].hasAttribute('data-featured'); });
      showAll.hidden = false;
      showAll.addEventListener('click', function () {
        var first = tabs.find(function (tab) { return tab.hidden; });
        expand();
        tabList.scrollIntoView({ block: 'center' });
        if (first) first.focus({ preventScroll: true });
      });
    }

    var selectTab = function (index, focus) {
      if (tabs[index].hidden) expand();
      tabs.forEach(function (tab, i) {
        var on = i === index;
        tab.setAttribute('aria-selected', String(on));
        tab.tabIndex = on ? 0 : -1;
        cases[i].hidden = !on;
      });
      var cur = tabs[index];
      tabList.scrollLeft = cur.offsetLeft - (tabList.clientWidth - cur.offsetWidth) / 2;
      if (focus) cur.focus();
    };

    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { selectTab(i, false); });
      tab.addEventListener('keydown', function (e) {
        var shown = tabs.filter(function (t) { return !t.hidden; });
        var pos = shown.indexOf(tab);
        var next = null;
        if (e.key === 'ArrowRight') next = (pos + 1) % shown.length;
        else if (e.key === 'ArrowLeft') next = (pos - 1 + shown.length) % shown.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = shown.length - 1;
        if (next === null) return;
        e.preventDefault();
        selectTab(tabs.indexOf(shown[next]), true);
      });
    });

    // o nome da aba vem do título do card e acompanha a troca de idioma
    document.addEventListener('bt:langchange', function () {
      tabs.forEach(function (tab, i) { tab.textContent = cases[i].querySelector('h4').textContent; });
    });

    // link direto para um projeto, como /#case-8: abre a aba dele
    var openFromHash = function () {
      var i = cases.findIndex(function (c) { return '#' + c.id === location.hash; });
      if (i < 0) return;
      selectTab(i, false);
      showcase.scrollIntoView();
    };
    window.addEventListener('hashchange', openFromHash);
    // clicar de novo no mesmo link não muda o endereço, então o hashchange não dispara
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#case-"]');
      if (a && a.getAttribute('href') === location.hash) openFromHash();
    });

    tabList.hidden = false;
    selectTab(0, false);
    openFromHash();
  });

  // WhatsApp com mensagem pronta: o botão do topo e os "Quero um site assim", que levam também o link do projeto
  if (WHATSAPP) {
    var siteUrl = document.querySelector('link[rel="canonical"]').href;
    var linkWhats = function (a, text) {
      a.href = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(text);
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    };
    var setWhatsLinks = function () {
      if ($('whats-btn')) linkWhats($('whats-btn'), BT.t('whats.msg'));
      if ($('contact-whats')) { linkWhats($('contact-whats'), BT.t('whats.msg')); $('contact-whats').hidden = false; }
      Array.prototype.forEach.call(document.querySelectorAll('[data-plan]'), function (a) {
        linkWhats(a, BT.t('plan.msg').replace('{plano}', a.closest('.plan').querySelector('h3').textContent));
      });
      Array.prototype.forEach.call(document.querySelectorAll('[data-buy]'), function (a) {
        var card = a.closest('.case');
        linkWhats(a, BT.t('buy.msg').replace('{projeto}', card.querySelector('h4').textContent) + '\n' + siteUrl + '#' + card.id);
      });
    };
    document.addEventListener('bt:langchange', setWhatsLinks);
    setWhatsLinks();
  }

  // carrossel de capturas: as setas andam de uma em uma e, no fim, voltam ao início.
  // No celular dá para arrastar. A legenda da imagem atual vai para a barra de baixo.
  Array.prototype.forEach.call(document.querySelectorAll('.carousel'), function (car) {
    var track = car.querySelector('.carousel-track');
    var slides = track.children;
    var total = slides.length;
    var bar = car.querySelector('.carousel-bar');
    var cap = car.querySelector('.carousel-cap');
    var count = car.querySelector('.carousel-count');
    if (!bar || total < 2) return;
    var shown = -1;
    function current() {
      var w = track.clientWidth;
      return w ? Math.min(total - 1, Math.round(track.scrollLeft / w)) : 0;
    }
    function update(force) {
      var i = current();
      if (i === shown && !force) return;
      shown = i;
      cap.textContent = slides[i].querySelector('.slide-cap').textContent;
      count.textContent = (i + 1) + ' / ' + total;
    }
    function go(i) {
      i = (i + total) % total;
      track.scrollTo({ left: i * track.clientWidth });
    }
    var timer = 0;
    track.addEventListener('scroll', function () { clearTimeout(timer); timer = setTimeout(update, 80); }, { passive: true });
    car.querySelector('.carousel-prev').addEventListener('click', function () { go(current() - 1); });
    car.querySelector('.carousel-next').addEventListener('click', function () { go(current() + 1); });
    bar.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      go(current() + (e.key === 'ArrowRight' ? 1 : -1));
    });
    // a legenda acompanha a troca de idioma
    document.addEventListener('bt:langchange', function () { update(true); });
    car.classList.add('is-ready');
    bar.hidden = false;
    update(true);
  });

  // copiar e-mail
  var copyBtn = $('copy-btn');
  var copyStatus = $('copy-status');
  var copyTimer = 0;
  function copyFlash(key) {
    showMsg(copyStatus, key);
    clearTimeout(copyTimer);
    copyTimer = setTimeout(function () { showMsg(copyStatus, null); }, 4000);
  }
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var addr = $('email-addr').textContent.trim();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(addr).then(
          function () { copyFlash('copy.ok'); },
          function () { copyFlash('copy.fail'); }
        );
      } else {
        copyFlash('copy.fail');
      }
    });
  }

  // formulário
  var form = $('contact-form');
  if (!form) return;
  var status = $('form-status');
  var submit = $('submit-btn');
  var fields = [
    { input: $('f-name'), err: $('f-name-err'), kind: 'text' },
    { input: $('f-email'), err: $('f-email-err'), kind: 'email' },
    { input: $('f-msg'), err: $('f-msg-err'), kind: 'text' }
  ];
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function validate(f) {
    var v = f.input.value.trim();
    var key = null;
    if (!v) key = 'form.errRequired';
    else if (f.kind === 'email' && !EMAIL_RE.test(v)) key = 'form.errEmail';
    showMsg(f.err, key);
    if (key) {
      f.input.setAttribute('aria-invalid', 'true');
      f.input.setAttribute('aria-describedby', f.err.id);
    } else {
      f.input.removeAttribute('aria-invalid');
      f.input.removeAttribute('aria-describedby');
    }
    return !key;
  }

  fields.forEach(function (f) {
    f.input.addEventListener('input', function () {
      if (f.input.getAttribute('aria-invalid') === 'true') validate(f);
    });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    showMsg(status, null);
    var firstBad = null;
    fields.forEach(function (f) {
      if (!validate(f) && !firstBad) firstBad = f.input;
    });
    if (firstBad) { firstBad.focus(); return; }

    // Campo-isca preenchido = robô. Finge sucesso e não envia nada.
    var trap = $('f-gotcha');
    if (trap && trap.value) { form.reset(); showMsg(status, 'form.ok'); return; }

    if (!FORM_ENDPOINT) { showMsg(status, 'form.noEndpoint'); return; }

    submit.disabled = true;
    showMsg(status, 'form.sending');
    fetch(FORM_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        name: fields[0].input.value.trim(),
        email: fields[1].input.value.trim(),
        message: fields[2].input.value.trim(),
        _gotcha: ''
      })
    }).then(function (res) {
      if (!res.ok) throw new Error('http ' + res.status);
      form.reset();
      showMsg(status, 'form.ok');
    }).catch(function () {
      showMsg(status, 'form.fail');
    }).then(function () {
      submit.disabled = false;
    });
  });
})();
