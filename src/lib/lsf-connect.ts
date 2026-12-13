/**
 * LSF Connect — o evento da Ápice360 e o portal das obras.
 *
 * ESTADO: protótipo para validar com o cliente (ver docs/lsf-connect.md).
 * As obras abaixo são de demonstração: nomes, localidades, fases e
 * percentagens são inventados, as fotografias são renders e a "câmara" é um
 * timelapse. Quando o formato for aprovado, isto passa a vir da base de
 * dados (obras, fases, fotos, estado das câmaras), idealmente alimentado
 * pelo app de gestão de obras.
 */

/**
 * Hora de abertura, sempre do servidor — nunca do relógio do tablet ou do
 * ecrã, para todos abrirem no mesmo segundo. 13/01/2027 às 19:00 em Lisboa
 * (em janeiro Lisboa está em UTC+0). Pode ser mudada sem deploy com a
 * variável de ambiente LSF_CONNECT_EVENT_AT.
 */
export const LSF_CONNECT_DEFAULT_EVENT_AT = "2027-01-13T19:00:00+00:00";

/** Início da barra de progresso da contagem: o dia em que o evento é anunciado. */
export const LSF_CONNECT_ANNOUNCED_AT = "2026-12-01T00:00:00+00:00";

export const LSF_CONNECT_TIMEZONE = "Europe/Lisbon";

export function lsfConnectEventAt(): string {
  const fromEnv = process.env.LSF_CONNECT_EVENT_AT;
  if (fromEnv && !Number.isNaN(Date.parse(fromEnv))) return fromEnv;
  return LSF_CONNECT_DEFAULT_EVENT_AT;
}

/** As fases de uma obra em LSF, pela ordem em que acontecem. */
export const FASES_DA_OBRA = [
  "Fundações",
  "Estrutura LSF",
  "Cobertura e fecho",
  "Revestimentos exteriores",
  "Acabamentos interiores",
  "Arranjos exteriores",
  "Entrega de chaves",
] as const;

export type EstadoDaCamara = "AO_VIVO" | "OFFLINE" | "SEM_CAMARA";

export type FotoDaObra = {
  src: string;
  /** Índice em FASES_DA_OBRA, ou -1 para o projeto 3D. */
  fase: number;
};

export type Obra = {
  slug: string;
  nome: string;
  /** Sempre aproximada — concelho ou região, nunca a morada. */
  localidade: string;
  /** Pisos — a tipologia (T3, T4) já vai no nome. */
  tipologia: string;
  areaM2: number;
  estado: "EM_EXECUCAO" | "CONCLUIDA";
  /** Índice em FASES_DA_OBRA. */
  faseAtual: number;
  progresso: number;
  inicio: string;
  /** Previsão de entrega (em execução) ou data de entrega (concluída). */
  entrega: string;
  camara: {
    estado: EstadoDaCamara;
    nome?: string;
    /** No protótipo, um timelapse em WebP animado; em produção, HLS/WebRTC. */
    stream?: string;
    /** Espelha a imagem, para duas câmaras de demonstração não parecerem iguais. */
    espelhar?: boolean;
  };
  fotos: FotoDaObra[];
};

const F = (n: number) => `/lsfconnect/fase-${n}.webp`;
const R = (n: number) => `/lsfconnect/obra-${String(n).padStart(2, "0")}.webp`;

/** Fotografias por fase da moradia de demonstração, até à fase indicada. */
function fotosAteFase(fase: number, projeto?: number): FotoDaObra[] {
  const todas: FotoDaObra[] = [
    { src: F(1), fase: 1 },
    { src: F(2), fase: 2 },
    { src: F(3), fase: 3 },
    { src: F(4), fase: 3 },
    { src: F(6), fase: 4 },
    { src: F(5), fase: 5 },
    { src: F(7), fase: 5 },
    { src: F(8), fase: 6 },
  ];
  const ate = todas.filter((f) => f.fase <= fase);
  return projeto ? [{ src: R(projeto), fase: -1 }, ...ate] : ate;
}

export const OBRAS_DEMO: Obra[] = [
  {
    slug: "moradia-sintra",
    nome: "Moradia T4",
    localidade: "Sintra",
    tipologia: "2 pisos",
    areaM2: 210,
    estado: "EM_EXECUCAO",
    faseAtual: 3,
    progresso: 62,
    inicio: "2026-07",
    entrega: "2027-04",
    camara: { estado: "AO_VIVO", nome: "CAM 01 · Fachada", stream: "/lsfconnect/timelapse.webp" },
    fotos: fotosAteFase(3),
  },
  {
    slug: "moradia-leiria",
    nome: "Moradia T3",
    localidade: "Leiria",
    tipologia: "2 pisos",
    areaM2: 165,
    estado: "EM_EXECUCAO",
    faseAtual: 2,
    progresso: 41,
    inicio: "2026-09",
    entrega: "2027-06",
    camara: { estado: "OFFLINE", nome: "CAM 03 · Vista geral" },
    fotos: fotosAteFase(2, 5),
  },
  {
    slug: "moradia-setubal",
    nome: "Moradia T3 com piscina",
    localidade: "Setúbal",
    tipologia: "2 pisos",
    areaM2: 188,
    estado: "EM_EXECUCAO",
    faseAtual: 4,
    progresso: 81,
    inicio: "2026-04",
    entrega: "2027-02",
    camara: { estado: "AO_VIVO", nome: "CAM 02 · Vista geral", stream: "/lsfconnect/timelapse.webp", espelhar: true },
    fotos: fotosAteFase(4),
  },
  {
    slug: "moradia-caldas",
    nome: "Moradia térrea T2",
    localidade: "Caldas da Rainha",
    tipologia: "1 piso",
    areaM2: 118,
    estado: "EM_EXECUCAO",
    faseAtual: 1,
    progresso: 24,
    inicio: "2026-11",
    entrega: "2027-07",
    camara: { estado: "OFFLINE", nome: "CAM 04 · Estrutura" },
    fotos: fotosAteFase(1, 7),
  },
  {
    slug: "moradia-cascais",
    nome: "Moradia T4",
    localidade: "Cascais",
    tipologia: "2 pisos",
    areaM2: 240,
    estado: "CONCLUIDA",
    faseAtual: 6,
    progresso: 100,
    inicio: "2025-09",
    entrega: "2026-05",
    camara: { estado: "SEM_CAMARA" },
    fotos: [R(1), R(4)].map((src) => ({ src, fase: 6 })),
  },
  {
    slug: "moradia-obidos",
    nome: "Moradia T3",
    localidade: "Óbidos",
    tipologia: "2 pisos",
    areaM2: 172,
    estado: "CONCLUIDA",
    faseAtual: 6,
    progresso: 100,
    inicio: "2025-06",
    entrega: "2026-02",
    camara: { estado: "SEM_CAMARA" },
    fotos: [R(3), R(12), R(6)].map((src) => ({ src, fase: 6 })),
  },
  {
    slug: "moradia-torres-vedras",
    nome: "Moradia T3",
    localidade: "Torres Vedras",
    tipologia: "2 pisos",
    areaM2: 180,
    estado: "CONCLUIDA",
    faseAtual: 6,
    progresso: 100,
    inicio: "2025-03",
    entrega: "2025-11",
    camara: { estado: "SEM_CAMARA" },
    fotos: [R(2), R(11)].map((src) => ({ src, fase: 6 })),
  },
  {
    slug: "moradia-ericeira",
    nome: "Moradia com piscina",
    localidade: "Ericeira",
    tipologia: "2 pisos",
    areaM2: 226,
    estado: "CONCLUIDA",
    faseAtual: 6,
    progresso: 100,
    inicio: "2025-01",
    entrega: "2025-09",
    camara: { estado: "SEM_CAMARA" },
    fotos: [R(10), R(9)].map((src) => ({ src, fase: 6 })),
  },
];

export function rotuloDaFase(fase: number): string {
  return fase < 0 ? "Projeto 3D" : (FASES_DA_OBRA[fase] ?? "");
}
