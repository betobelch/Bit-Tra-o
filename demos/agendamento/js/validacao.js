// Validação de formulários em tempo real, acessível:
// - o campo mostra o "ok" enquanto a pessoa digita;
// - o erro aparece ao sair do campo (ou ao enviar) e some assim que é corrigido;
// - aria-invalid e aria-describedby ligam a mensagem ao campo para leitores de tela.

const soDigitos = (texto) => texto.replace(/\D/g, '');

export function mascaraTelefone(valor) {
  const d = soDigitos(valor).slice(0, 11);
  if (d.length === 0) return '';
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export const validadores = {
  nome(valor) {
    const texto = valor.trim().replace(/\s+/g, ' ');
    if (!texto) return 'Informe seu nome.';
    if (/[^A-Za-zÀ-ÖØ-öø-ÿ' .-]/.test(texto)) return 'Use apenas letras no nome.';
    if (texto.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ]/g, '').length < 3) return 'O nome precisa ter pelo menos 3 letras.';
    if (!texto.includes(' ')) return 'Informe nome e sobrenome.';
    return '';
  },

  telefone(valor) {
    const d = soDigitos(valor);
    if (!d) return 'Informe seu telefone com DDD.';
    if (d.length < 10) return 'Telefone incompleto. Use o formato (00) 00000-0000.';
    if (d[0] === '0' || d[1] === '0') return 'DDD inválido. Confira os dois primeiros números.';
    if (d.length === 11 && d[2] !== '9') return 'Celular com 11 dígitos deve começar com 9 após o DDD.';
    return '';
  },

  telefoneOpcional(valor) {
    return soDigitos(valor) ? validadores.telefone(valor) : '';
  },

  email(valor) {
    const texto = valor.trim();
    if (!texto) return 'Informe seu e-mail.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(texto)) return 'E-mail inválido. Use o formato nome@exemplo.com.';
    return '';
  },

  mensagem(valor) {
    const texto = valor.trim();
    if (!texto) return 'Escreva sua mensagem.';
    if (texto.length < 10) return `Mensagem muito curta: escreva pelo menos 10 caracteres (faltam ${10 - texto.length}).`;
    return '';
  },

  aceite(marcado) {
    return marcado ? '' : 'Para continuar, confirme que está de acordo.';
  },
};

function mostrarEstado(campo, mensagemErro, exibirErro) {
  const envoltorio = campo.closest('.campo');
  const erro = document.getElementById(`${campo.id}-erro`);
  const valido = !mensagemErro;

  if (exibirErro && !valido) {
    campo.setAttribute('aria-invalid', 'true');
    if (erro) erro.textContent = mensagemErro;
    envoltorio?.classList.add('campo--erro');
  } else if (valido) {
    campo.removeAttribute('aria-invalid');
    if (erro) erro.textContent = '';
    envoltorio?.classList.remove('campo--erro');
  }
  const preenchido = campo.type === 'checkbox' ? campo.checked : campo.value.trim() !== '';
  envoltorio?.classList.toggle('campo--valido', valido && preenchido);
}

/**
 * Liga a validação a um formulário.
 * @param {HTMLFormElement} formulario
 * @param {Record<string, (valor: string|boolean) => string>} regras  nome do campo -> validador
 * @returns {{ validarTudo: () => boolean, limpar: () => void }}
 */
export function prepararValidacao(formulario, regras) {
  const campos = Object.entries(regras).map(([nome, validar]) => {
    const campo = formulario.elements[nome];
    const lerValor = () => (campo.type === 'checkbox' ? campo.checked : campo.value);
    let exibir = false; // passa a exibir erros depois que a pessoa sai do campo

    const verificar = () => {
      const mensagem = validar(lerValor());
      mostrarEstado(campo, mensagem, exibir);
      return mensagem;
    };

    campo.addEventListener('input', () => {
      if (campo.dataset.mascara === 'telefone') campo.value = mascaraTelefone(campo.value);
      verificar();
    });
    campo.addEventListener('change', () => { if (campo.type === 'checkbox') { exibir = true; verificar(); } });
    campo.addEventListener('blur', () => {
      if (campo.type !== 'checkbox' && campo.value.trim() === '' && !exibir) return; // não acusa erro em campo que só recebeu foco
      exibir = true;
      verificar();
    });

    return {
      campo,
      validarAgora() { exibir = true; return !verificar(); },
      limpar() { exibir = false; mostrarEstado(campo, '', false); },
    };
  });

  return {
    validarTudo() {
      const invalidos = campos.filter((c) => !c.validarAgora());
      if (invalidos.length) invalidos[0].campo.focus();
      return invalidos.length === 0;
    },
    limpar() { campos.forEach((c) => c.limpar()); },
  };
}
