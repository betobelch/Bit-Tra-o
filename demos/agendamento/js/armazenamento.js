// Persistência da demonstração no localStorage do navegador.
// Em produção, isso seria substituído por chamadas a um backend.

const CHAVE_AGENDAMENTOS = 'demoAgendamento.agendamentos';
const CHAVE_MENSAGENS = 'demoAgendamento.mensagens';

function ler(chave) {
  try {
    const bruto = localStorage.getItem(chave);
    const dados = bruto ? JSON.parse(bruto) : [];
    return Array.isArray(dados) ? dados : [];
  } catch {
    return [];
  }
}

function gravar(chave, lista) {
  try {
    localStorage.setItem(chave, JSON.stringify(lista));
    return true;
  } catch {
    return false;
  }
}

function gerarCodigo() {
  const alfabeto = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sem caracteres ambíguos (0/O, 1/I)
  const valores = crypto.getRandomValues(new Uint8Array(6));
  return 'AG-' + Array.from(valores, (v) => alfabeto[v % alfabeto.length]).join('');
}

// crypto.randomUUID só existe em contexto seguro (https/localhost); este id funciona também via IP da rede local.
const gerarId = () => Date.now().toString(36) + '-' + Array.from(crypto.getRandomValues(new Uint8Array(6)), (v) => v.toString(16).padStart(2, '0')).join('');

export const listarAgendamentos = () => ler(CHAVE_AGENDAMENTOS);

export function salvarAgendamento(dados) {
  const agendamento = { id: gerarId(), codigo: gerarCodigo(), status: 'pendente', criadoEm: new Date().toISOString(), ...dados };
  const lista = listarAgendamentos();
  lista.push(agendamento);
  return gravar(CHAVE_AGENDAMENTOS, lista) ? agendamento : null;
}

export function removerAgendamento(id) {
  return gravar(CHAVE_AGENDAMENTOS, listarAgendamentos().filter((a) => a.id !== id));
}

export const limparAgendamentos = () => gravar(CHAVE_AGENDAMENTOS, []);

export const listarMensagens = () => ler(CHAVE_MENSAGENS);

export function salvarMensagem(dados) {
  const mensagem = { id: gerarId(), criadaEm: new Date().toISOString(), ...dados };
  const lista = listarMensagens();
  lista.push(mensagem);
  return gravar(CHAVE_MENSAGENS, lista) ? mensagem : null;
}

export function removerMensagem(id) {
  return gravar(CHAVE_MENSAGENS, listarMensagens().filter((m) => m.id !== id));
}

export const limparMensagens = () => gravar(CHAVE_MENSAGENS, []);
