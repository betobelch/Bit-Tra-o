// Gera um arquivo .ics (iCalendar, RFC 5545) para adicionar o agendamento
// ao Google Agenda, Outlook, Apple Calendário etc.

const doisDigitos = (n) => String(n).padStart(2, '0');

/** Data em UTC no formato 20261218T130000Z. */
const paraUTC = (data) =>
  `${data.getUTCFullYear()}${doisDigitos(data.getUTCMonth() + 1)}${doisDigitos(data.getUTCDate())}` +
  `T${doisDigitos(data.getUTCHours())}${doisDigitos(data.getUTCMinutes())}${doisDigitos(data.getUTCSeconds())}Z`;

const escapar = (texto) => String(texto).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** Quebra linhas com mais de 75 octetos, como pede a especificação. */
function dobrarLinha(linha) {
  const bytes = new TextEncoder().encode(linha);
  if (bytes.length <= 75) return linha;
  const partes = [];
  let atual = '';
  let tamanho = 0;
  for (const caractere of linha) {
    const t = new TextEncoder().encode(caractere).length;
    if (tamanho + t > (partes.length ? 74 : 75)) {
      partes.push(atual);
      atual = '';
      tamanho = 0;
    }
    atual += caractere;
    tamanho += t;
  }
  partes.push(atual);
  return partes.join('\r\n ');
}

/**
 * @param {{ uid: string, inicio: Date, fim: Date, titulo: string, local: string, descricao: string }} evento
 */
export function gerarICS(evento) {
  const linhas = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Demo Agendamento//PT-BR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${evento.uid}`,
    `DTSTAMP:${paraUTC(new Date())}`,
    `DTSTART:${paraUTC(evento.inicio)}`,
    `DTEND:${paraUTC(evento.fim)}`,
    `SUMMARY:${escapar(evento.titulo)}`,
    `LOCATION:${escapar(evento.local)}`,
    `DESCRIPTION:${escapar(evento.descricao)}`,
    'STATUS:TENTATIVE',
    'BEGIN:VALARM',
    'TRIGGER:-PT1H',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapar(`Lembrete: ${evento.titulo}`)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return linhas.map(dobrarLinha).join('\r\n') + '\r\n';
}

export function baixarArquivo(conteudo, nomeArquivo, tipo = 'text/calendar;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  const link = document.createElement('a');
  link.href = url;
  link.download = nomeArquivo;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
