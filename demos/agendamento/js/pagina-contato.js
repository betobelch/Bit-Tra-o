import { iniciarPagina, h, icone, anunciar, linkWhatsApp, linkTelefone, enderecoCompleto } from './nucleo.js';
import { prepararValidacao, validadores } from './validacao.js';
import { salvarMensagem } from './armazenamento.js';

const config = await iniciarPagina('contato', 'Contato');

if (config) {
  const whatsapp = document.querySelector('[data-whatsapp]');
  whatsapp.href = linkWhatsApp(config);
  whatsapp.prepend(icone('conversa'));

  document.querySelector('[data-canais]').replaceChildren(
    h('li', {}, icone('telefone'), h('a', { href: linkTelefone(config), text: config.contato.telefone })),
    h('li', {}, icone('email'), h('a', { href: `mailto:${config.contato.email}`, text: config.contato.email })),
    h('li', {}, icone('local'), h('span', { text: enderecoCompleto(config) })));

  const formulario = document.querySelector('[data-formulario-contato]');
  const sucesso = document.querySelector('[data-sucesso]');
  const contador = document.querySelector('[data-contador]');
  const mensagem = formulario.elements.mensagem;
  const limite = Number(mensagem.getAttribute('maxlength'));

  const validacao = prepararValidacao(formulario, {
    nome: validadores.nome,
    email: validadores.email,
    telefone: validadores.telefoneOpcional,
    mensagem: validadores.mensagem,
  });

  const atualizarContador = () => { contador.textContent = `${mensagem.value.length} de ${limite} caracteres`; };
  mensagem.addEventListener('input', atualizarContador);

  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    sucesso.hidden = true;
    if (!validacao.validarTudo()) {
      anunciar('Há campos para corrigir no formulário.');
      return;
    }
    const dados = new FormData(formulario);
    const salvo = salvarMensagem({
      nome: String(dados.get('nome')).trim().replace(/\s+/g, ' '),
      email: String(dados.get('email')).trim(),
      telefone: String(dados.get('telefone') || ''),
      assunto: String(dados.get('assunto')),
      mensagem: String(dados.get('mensagem')).trim(),
    });
    const primeiroNome = String(dados.get('nome')).trim().split(' ')[0];
    sucesso.replaceChildren(
      icone('check'),
      h('div', {},
        h('p', { class: 'aviso-sucesso__titulo', text: salvo ? `Mensagem enviada, ${primeiroNome}!` : 'Não foi possível salvar a mensagem.' }),
        h('p', { text: salvo
          ? 'Nesta demonstração ela foi guardada no navegador e aparece na área administrativa. Em produção, chegaria por e-mail.'
          : 'O armazenamento do navegador está bloqueado ou cheio. Tente pelo WhatsApp.' })));
    sucesso.hidden = false;
    sucesso.focus();
    if (salvo) {
      formulario.reset();
      validacao.limpar();
      atualizarContador();
    }
  });
}
