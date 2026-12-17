// Regras de agendamento (simuladas no navegador).
// Os horários livres são calculados a partir do config.json:
// expediente de cada dia, pausas, duração do serviço, intervalo entre atendimentos,
// datas fechadas, ocupações fictícias e os agendamentos salvos no localStorage.
//
// Modelo: um único profissional/sala atende um cliente por vez.
// Horários usam o fuso do navegador de quem acessa.

import { listarAgendamentos } from './armazenamento.js';

export const DIAS_DA_SEMANA = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
export const NOMES_DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

export function paraMinutos(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export const deMinutos = (minutos) =>
  `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`;

const doisDigitos = (n) => String(n).padStart(2, '0');

/** "AAAA-MM-DD" no horário local. */
export const chaveData = (data) => `${data.getFullYear()}-${doisDigitos(data.getMonth() + 1)}-${doisDigitos(data.getDate())}`;

export function dataDeChave(chave) {
  const [ano, mes, dia] = chave.split('-').map(Number);
  return new Date(ano, mes - 1, dia);
}

export const inicioDoDia = (data) => new Date(data.getFullYear(), data.getMonth(), data.getDate());
export const somarDias = (data, dias) => new Date(data.getFullYear(), data.getMonth(), data.getDate() + dias);

/** Expediente do dia em minutos, ou null se fechado (dia da semana sem horário ou data fechada). */
export function expedienteDoDia(config, data) {
  if ((config.agenda.datasFechadas || []).includes(chaveData(data))) return null;
  const dia = config.agenda.horarioSemanal[DIAS_DA_SEMANA[data.getDay()]];
  if (!dia) return null;
  return {
    abre: paraMinutos(dia.abre),
    fecha: paraMinutos(dia.fecha),
    pausas: (dia.pausas || []).map((p) => ({ inicio: paraMinutos(p.inicio), fim: paraMinutos(p.fim) })),
  };
}

/** Último dia que pode ser agendado. */
export const ultimoDiaAgendavel = (config, agora = new Date()) =>
  somarDias(inicioDoDia(agora), config.agenda.diasDisponiveisAFrente ?? 60);

/**
 * As ocupações fictícias são definidas por "dia de funcionamento" relativo a hoje
 * (0 = hoje, se estiver aberto; 1 = próximo dia aberto...), para a demo sempre
 * ter horários ocupados, não importa quando for apresentada.
 */
function ocupacoesSimuladasPorData(config, agora) {
  const simuladas = config.agenda.ocupacoesSimuladas || [];
  const mapa = new Map();
  if (!simuladas.length) return mapa;

  const maiorIndice = Math.max(...simuladas.map((o) => o.diaDeFuncionamento));
  const hoje = inicioDoDia(agora);
  const diasAbertos = [];
  for (let i = 0; diasAbertos.length <= maiorIndice && i < 180; i++) {
    const dia = somarDias(hoje, i);
    if (expedienteDoDia(config, dia)) diasAbertos.push(chaveData(dia));
  }

  for (const ocupacao of simuladas) {
    const chave = diasAbertos[ocupacao.diaDeFuncionamento];
    if (!chave) continue;
    const intervalo = ocupacao.diaInteiro
      ? { inicio: 0, fim: 24 * 60, simulada: true }
      : { inicio: paraMinutos(ocupacao.inicio), fim: paraMinutos(ocupacao.inicio) + ocupacao.duracaoMinutos, simulada: true };
    if (!mapa.has(chave)) mapa.set(chave, []);
    mapa.get(chave).push(intervalo);
  }
  return mapa;
}

/** Cria um "contexto" com os dados lidos uma única vez (evita reler o localStorage a cada dia). */
export function criarContexto(config, agora = new Date()) {
  const porData = ocupacoesSimuladasPorData(config, agora);
  for (const agendamento of listarAgendamentos()) {
    if (agendamento.status === 'cancelado') continue;
    if (!porData.has(agendamento.data)) porData.set(agendamento.data, []);
    porData.get(agendamento.data).push({ inicio: paraMinutos(agendamento.inicio), fim: paraMinutos(agendamento.fim) });
  }
  return { config, agora, ocupacoes: porData };
}

/** Lista de horários livres { inicio: "09:00", fim: "10:00" } para um serviço em uma data. */
export function gerarHorarios(contexto, servico, data) {
  const { config, agora } = contexto;
  const expediente = expedienteDoDia(config, data);
  if (!expediente) return [];

  const hoje = inicioDoDia(agora);
  if (data < hoje || data > ultimoDiaAgendavel(config, agora)) return [];

  const regras = config.agenda;
  const passo = regras.passoDaGradeMinutos || 30;
  const intervalo = regras.intervaloEntreAtendimentosMinutos || 0;
  const duracao = servico.duracaoMinutos;
  const minimoHoje = data.getTime() === hoje.getTime()
    ? agora.getHours() * 60 + agora.getMinutes() + (regras.antecedenciaMinimaMinutos || 0)
    : -Infinity;
  const ocupacoes = contexto.ocupacoes.get(chaveData(data)) || [];

  const livres = [];
  for (let inicio = expediente.abre; inicio + duracao <= expediente.fecha; inicio += passo) {
    const fim = inicio + duracao;
    if (inicio < minimoHoje) continue;
    if (expediente.pausas.some((p) => inicio < p.fim && p.inicio < fim)) continue;
    // O intervalo de preparo vale antes e depois de cada atendimento.
    if (ocupacoes.some((o) => inicio < o.fim + intervalo && o.inicio < fim + intervalo)) continue;
    livres.push({ inicio: deMinutos(inicio), fim: deMinutos(fim) });
  }
  return livres;
}

/** Confere se um horário específico continua livre (usado antes de gravar). */
export function horarioEstaLivre(config, servico, chave, inicio, agora = new Date()) {
  return gerarHorarios(criarContexto(config, agora), servico, dataDeChave(chave)).some((h) => h.inicio === inicio);
}

/** Map "AAAA-MM-DD" -> quantidade de horários livres, para os dias de um mês. */
export function disponibilidadeDoMes(contexto, servico, ano, mes) {
  const resultado = new Map();
  const totalDias = new Date(ano, mes + 1, 0).getDate();
  for (let dia = 1; dia <= totalDias; dia++) {
    const data = new Date(ano, mes, dia);
    resultado.set(chaveData(data), gerarHorarios(contexto, servico, data).length);
  }
  return resultado;
}

/** Primeiro horário livre a partir de agora, para o serviço informado. */
export function proximoHorarioLivre(contexto, servico) {
  const hoje = inicioDoDia(contexto.agora);
  const limite = ultimoDiaAgendavel(contexto.config, contexto.agora);
  for (let data = hoje; data <= limite; data = somarDias(data, 1)) {
    const horarios = gerarHorarios(contexto, servico, data);
    if (horarios.length) return { data, ...horarios[0] };
  }
  return null;
}
