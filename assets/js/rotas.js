// O site já foi uma página só. Links antigos, como /#case-12, vão para a página nova.
// Roda antes de a página aparecer.
(function () {
  var id = location.hash.slice(1);
  var destino = /^(cases|case-\d+|projetos-sites|projetos-sistemas)$/.test(id) ? '/projetos/'
    : /^(precos|duvidas)$/.test(id) ? '/precos/'
    : /^(sobre|processo)$/.test(id) ? '/sobre/'
    : /^(contato|privacidade)$/.test(id) ? '/contato/'
    : '';
  if (destino && location.pathname.replace(/index\.html$/, '') === '/') {
    location.replace(destino + (/^(case-|projetos-|duvidas|processo|privacidade)/.test(id) ? '#' + id : ''));
  }
})();
