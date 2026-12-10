// Português fica no HTML (bom para buscadores e para quem está sem JavaScript).
// O inglês vem deste dicionário. Elementos usam data-i18n="chave" (texto)
// e data-i18n-attr="atributo:chave, atributo2:chave2" (atributos).
(function () {
  'use strict';

  // Textos que só existem no JavaScript (mensagens do formulário, rótulos dos botões).
  var PT_JS = {
    'theme.toLight': 'Mudar para o tema claro',
    'theme.toDark': 'Mudar para o tema escuro',
    'anim.pause': 'Pausar animação de fundo',
    'anim.play': 'Retomar animação de fundo',
    'copy.ok': 'E-mail copiado.',
    'copy.fail': 'Não foi possível copiar. Selecione o endereço e copie manualmente.',
    'form.errRequired': 'Preencha este campo.',
    'form.errEmail': 'Digite um e-mail válido, como nome@exemplo.com.',
    'form.sending': 'Enviando…',
    'form.ok': 'Mensagem enviada. Respondo por e-mail.',
    'form.fail': 'Não foi possível enviar. Tente de novo ou escreva para o e-mail ao lado.',
    'form.noEndpoint': 'O formulário ainda não está ativo. Escreva direto para o e-mail ao lado.'
  };

  var EN = {
    'meta.title': 'Bit & Traço — web and software development',
    'meta.desc': 'Roberto, web and software developer. Websites and systems from first sketch to launch, for clients in Brazil and abroad.',
    'skip': 'Skip to content',
    'nav.home': 'Bit & Traço, home',
    'nav.aria': 'Main',
    'nav.services': 'Services',
    'nav.cases': 'Projects',
    'nav.about': 'About me',
    'nav.process': 'Process',
    'nav.contact': 'Contact',
    'lang.aria': 'Language',
    'menu.label': 'Menu',
    'hero.title': 'Websites designed and built by the same person.',
    'hero.lead': 'I’m Roberto, a web and software developer. You talk directly to the person doing the work, from the first sketch to a live project.',
    'hero.cta1': 'See projects',
    'hero.cta2': 'Get in touch',
    'hero.legendL': 'design',
    'hero.legendR': 'code',
    'services.title': 'What I do',
    'svc1.t': 'Company websites and portfolios',
    'svc1.d': 'Clear, fast pages to present your business or your work, in one or two languages.',
    'svc2.t': 'Menus, stores and online ordering',
    'svc2.d': 'From catalog to cart to checkout, built for people shopping on their phones.',
    'svc3.t': 'Visual identity and interfaces',
    'svc3.d': 'Colors, typography and screens designed in Figma, with a design system ready for code.',
    'svc4.t': 'Code review and security',
    'svc4.d': 'I read the code you already have, point out flaws such as SQL injection and XSS, and deliver tested fixes.',
    'tag.design': 'design',
    'tag.frontend': 'front-end',
    'tag.security': 'security',
    'tag.tests': 'tests',
    'tag.fictional': 'fictional brand',
    'cases.title': 'Projects',
    'cases.lead': 'A few projects that show how I think and work.',
    'cases.tabs': 'Projects',
    'case1.alt': 'Home screen of the Yakisoba Lucky prototype: dark background with a bowl of yakisoba front and center.',
    'case1.kind': 'Restaurant website prototype',
    'case1.d': 'Seven pages: home, menu, product, cart, checkout, confirmation and the design system page.',
    'case2.alt': 'Top of the Feirinha landing page: the headline “Saiba onde tem feira hoje e quando começa a xepa” (find out where the street market is today and when the xepa starts), two buttons and the first blocks, with the markets open now and the xepa alert.',
    'case2.kind': 'Landing page for a street-market app',
    'case2.d': 'A page for a fictional app that finds street markets: what is open now, the week’s schedule by day, the xepa alert and an email waitlist. Markets and times are sample data.',
    'case3.alt': 'Top of the Barro Vivo landing page: the headline “Uma xícara feita por você. Queimada a 1.240 °C.” (A cup made by you. Fired at 1,240 °C.), the book-a-class button and an illustration of a vase, a bowl and a mug.',
    'case3.kind': 'Landing page for a ceramics studio',
    'case3.d': 'A page for a fictional ceramics studio: wheel and hand-building classes, the steps of the two firings, glazes, three plans and frequently asked questions. Prices and classes are sample data.',
    'about.title': 'About me',
    'about.lead': 'I work with clients in Brazil and abroad, in Portuguese and in English.',
    'about.roberto.role': 'Web and Software Developer',
    'about.roberto.d': 'I build websites and software, from the first sketch to launch, and take care of performance, security and testing.',
    'process.title': 'How I work',
    'step1.t': 'Conversation',
    'step1.d': 'I learn about your goal, your audience and your deadline.',
    'step2.t': 'Design',
    'step2.d': 'I design the screens and show them to you. You approve them before a single line of code is written.',
    'step3.t': 'Code',
    'step3.d': 'I build the project and test it on phones and computers.',
    'step4.t': 'Launch',
    'step4.d': 'I publish the project and show you how to update it.',
    'contact.title': 'Let’s talk about your project',
    'contact.lead': 'Tell me what you need and I will reply by email.',
    'contact.emailLabel': 'Email',
    'contact.copy': 'Copy email',
    'contact.insta': 'Instagram:',
    'form.name': 'Name',
    'form.email': 'Your email',
    'form.msg': 'About the project',
    'form.msgPh': 'What do you want to build? By when?',
    'form.submit': 'Send message',
    'nf.meta': 'Page not found — Bit & Traço',
    'nf.title': 'Page not found.',
    'nf.lead': 'The address may be wrong or the page may have moved. Go back to the home page to see my work.',
    'nf.cta': 'Back to home',
    'footer.credit': 'Roberto, web and software developer',
    'theme.toLight': 'Switch to light theme',
    'theme.toDark': 'Switch to dark theme',
    'anim.pause': 'Pause background animation',
    'anim.play': 'Resume background animation',
    'copy.ok': 'Email copied.',
    'copy.fail': 'Could not copy. Select the address and copy it manually.',
    'form.errRequired': 'Fill in this field.',
    'form.errEmail': 'Enter a valid email, like name@example.com.',
    'form.sending': 'Sending…',
    'form.ok': 'Message sent. I will reply by email.',
    'form.fail': 'Could not send. Try again or write to the email beside it.',
    'form.noEndpoint': 'The form is not active yet. Write directly to the email beside it.'
  };

  var root = document.documentElement;
  var PT = {};
  Object.keys(PT_JS).forEach(function (k) { PT[k] = PT_JS[k]; });

  var textEls = Array.prototype.slice.call(document.querySelectorAll('[data-i18n]'));
  var attrEls = Array.prototype.slice.call(document.querySelectorAll('[data-i18n-attr]'));

  function pairs(el) {
    return el.getAttribute('data-i18n-attr').split(',').map(function (p) {
      var i = p.indexOf(':');
      return [p.slice(0, i).trim(), p.slice(i + 1).trim()];
    });
  }

  // Guarda o português que já está no HTML.
  textEls.forEach(function (el) { PT[el.getAttribute('data-i18n')] = el.textContent; });
  attrEls.forEach(function (el) {
    pairs(el).forEach(function (p) { PT[p[1]] = el.getAttribute(p[0]); });
  });

  var lang = 'pt';

  function t(key) {
    var dict = lang === 'en' ? EN : PT;
    return Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : key;
  }

  function apply() {
    root.lang = lang === 'en' ? 'en' : 'pt-BR';
    textEls.forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    attrEls.forEach(function (el) {
      pairs(el).forEach(function (p) { el.setAttribute(p[0], t(p[1])); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-lang]'), function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === lang));
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-msg]'), function (el) {
      el.textContent = t(el.getAttribute('data-msg'));
    });
    document.dispatchEvent(new CustomEvent('bt:langchange'));
  }

  function setLang(next) {
    if (next !== 'pt' && next !== 'en') return;
    lang = next;
    try { localStorage.setItem('bt-lang', next); } catch (e) { /* ignora */ }
    apply();
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-lang]'), function (b) {
    b.addEventListener('click', function () { setLang(b.getAttribute('data-lang')); });
  });

  var initial = null;
  try { initial = localStorage.getItem('bt-lang'); } catch (e) { /* ignora */ }
  // Sem escolha salva, o site abre em português, qualquer que seja o idioma do navegador.
  if (initial !== 'pt' && initial !== 'en') initial = 'pt';

  window.BT = { t: t, getLang: function () { return lang; } };
  lang = initial;
  if (lang === 'en') { apply(); } else { document.dispatchEvent(new CustomEvent('bt:langchange')); }
})();
