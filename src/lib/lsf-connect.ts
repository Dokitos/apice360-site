/**
 * LSF Connect — tipos e valores por omissão partilhados entre o servidor, o
 * portal e o painel. Sem acesso à base de dados: isso está em
 * lsf-connect.server.ts. Ver docs/lsf-connect.md.
 *
 * O que se edita onde:
 *   - textos e imagens: Secções de Página → LSF Connect (page = LSF_CONNECT);
 *   - data do evento e tablets: Conteúdos → LSF Connect;
 *   - obras: as do portefólio, com o estado/fase/câmaras definidos em
 *     Conteúdos → LSF Connect → Obras.
 */

export const LSF_CONNECT_TIMEZONE = "Europe/Lisbon";

/** Usado enquanto o painel não tiver gravado a data (13/01/2027, 19:00 em Lisboa = UTC+0). */
export const LSF_CONNECT_DEFAULT_EVENT_AT = "2027-01-13T19:00:00.000Z";

export type LsfConnectConfig = {
  eventoEm: string;
  anunciadoEm: string;
  mostrarContagem: boolean;
  rotacaoSegundos: number;
  quiosqueInatividadeSegundos: number;
  quiosqueAvisoSegundos: number;
  quiosqueMostrarIdiomas: boolean;
};

export type CamaraDaObra = { id: string; nome: string; url: string; tipo: string };
export type FotoDaObra = { src: string; alt: string };

export type Obra = {
  id: string;
  slug: string;
  nome: string;
  /** Sempre aproximada — a do portefólio, nunca a morada. */
  localidade: string | null;
  resumo: string | null;
  estado: "EM_EXECUCAO" | "CONCLUIDA";
  /** Índice em `fases`. */
  faseAtual: number;
  progresso: number;
  /** "AAAA-MM" */
  inicio: string | null;
  entrega: string | null;
  areaM2: number | null;
  fotos: FotoDaObra[];
  /** Só as câmaras ligadas. A primeira é a que aparece no cartão. */
  camaras: CamaraDaObra[];
};

/** Textos da página, já no idioma de quem a vê. Vêm das secções; faltando uma, valem os de baixo. */
export type TextosLsfConnect = {
  contagem: { eyebrow: string; titulo: string };
  abertura: { titulo: string; subtitulo: string };
  hero: { eyebrow: string; titulo: string; texto: string; imagem: string | null };
  numeros: { visivel: boolean; emExecucao: string; aoVivo: string; entregues: string };
  emExecucao: { visivel: boolean; titulo: string; subtitulo: string };
  entregues: { visivel: boolean; titulo: string; subtitulo: string };
  cta: { visivel: boolean; eyebrow: string; titulo: string; texto: string; botao: string; url: string | null };
  rodape: { titulo: string; texto: string };
  fases: string[];
};

/** Vazio = o texto fixo do simulador, no idioma escolhido no tablet. */
export type TextosTablet = {
  eyebrow: string;
  titulo: string | null;
  botao: string | null;
  imagem: string | null;
  formularioTitulo: string | null;
  formularioSubtitulo: string | null;
};

export const FASES_POR_OMISSAO = [
  "Fundações",
  "Estrutura LSF",
  "Cobertura e fecho",
  "Revestimentos exteriores",
  "Acabamentos interiores",
  "Arranjos exteriores",
  "Entrega de chaves",
];

export const TEXTOS_POR_OMISSAO: TextosLsfConnect = {
  contagem: { eyebrow: "Ápice360 · Construção em LSF", titulo: "LSF *CONNECT*" },
  abertura: { titulo: "LSF *CONNECT*", subtitulo: "Ápice360 · As nossas obras, ao vivo" },
  hero: {
    eyebrow: "Ao vivo agora",
    titulo: "As nossas obras em Light Steel Framing, *em tempo real.*",
    texto:
      "Acompanhe as moradias que a Ápice360 está a construir: em direto quando a câmara da obra está ligada, e através das fotografias quando não está.",
    imagem: null,
  },
  numeros: { visivel: true, emExecucao: "Obras em execução", aoVivo: "Câmaras ao vivo", entregues: "Obras entregues" },
  emExecucao: { visivel: true, titulo: "Em execução", subtitulo: "Fase atual e avanço de cada obra." },
  entregues: { visivel: true, titulo: "Obras entregues", subtitulo: "Casas em LSF onde já se vive." },
  cta: {
    visivel: true,
    eyebrow: "A próxima obra",
    titulo: "Pode ser a sua.",
    texto: "Faça já a sua estimativa num dos tablets do evento, ou fale connosco e marcamos uma visita a uma obra em curso.",
    botao: "Falar no WhatsApp",
    url: null,
  },
  rodape: {
    titulo: "© Ápice360 · Construção em LSF — LSF Connect",
    texto: "Localizações aproximadas: nunca mostramos a morada de uma obra.",
  },
  fases: FASES_POR_OMISSAO,
};

export const TEXTOS_TABLET_POR_OMISSAO: TextosTablet = {
  eyebrow: "",
  titulo: "Simule o custo da sua casa em LSF em 1 minuto.",
  botao: "Toque para começar",
  imagem: null,
  formularioTitulo: null,
  formularioSubtitulo: null,
};

/**
 * "As nossas obras, *em tempo real.*" → partes normais e realçadas. Os
 * asteriscos são a forma de, no painel, pôr parte de um título a laranja.
 */
export function partesRealcadas(texto: string): { texto: string; realce: boolean }[] {
  return texto
    .split(/(\*[^*]+\*)/g)
    .filter(Boolean)
    .map((parte) =>
      parte.startsWith("*") && parte.endsWith("*") && parte.length > 2
        ? { texto: parte.slice(1, -1), realce: true }
        : { texto: parte, realce: false },
    );
}

/** Sem os asteriscos — para títulos de separador, leitores de ecrã, etc. */
export function semRealce(texto: string): string {
  return texto.replace(/\*([^*]+)\*/g, "$1");
}

// ---------- Hora de Lisboa ----------

function partesEmLisboa(data: Date) {
  const partes = new Intl.DateTimeFormat("en-GB", {
    timeZone: LSF_CONNECT_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(data);
  const valor = (tipo: string) => Number(partes.find((p) => p.type === tipo)?.value ?? 0);
  return { ano: valor("year"), mes: valor("month"), dia: valor("day"), hora: valor("hour"), minuto: valor("minute") };
}

const dois = (n: number) => String(n).padStart(2, "0");

/** Data → "AAAA-MM-DDTHH:MM" na hora de Lisboa, para um <input type="datetime-local">. */
export function paraCampoDeLisboa(data: Date): string {
  const p = partesEmLisboa(data);
  return `${p.ano}-${dois(p.mes)}-${dois(p.dia)}T${dois(p.hora)}:${dois(p.minuto)}`;
}

/**
 * "AAAA-MM-DDTHH:MM" escrito como hora de Lisboa → a Date certa, com a hora
 * de verão tratada. O painel pede a hora "de Lisboa" seja qual for o fuso de
 * quem está a editar.
 */
export function deCampoDeLisboa(valor: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(valor.trim());
  if (!m) return null;
  const [ano, mes, dia, hora, minuto] = m.slice(1).map(Number);
  const pretendido = Date.UTC(ano, mes - 1, dia, hora, minuto);
  let palpite = pretendido;
  // Duas voltas chegam para acertar a diferença para UTC, mesmo perto da mudança de hora.
  for (let i = 0; i < 2; i++) {
    const p = partesEmLisboa(new Date(palpite));
    palpite += pretendido - Date.UTC(p.ano, p.mes - 1, p.dia, p.hora, p.minuto);
  }
  return new Date(palpite);
}
