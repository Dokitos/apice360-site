import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { getCta, getPageSections, pickTranslation } from "@/lib/content";
import type { SiteLocale } from "@/lib/locale";
import {
  FASES_POR_OMISSAO,
  LSF_CONNECT_DEFAULT_EVENT_AT,
  TEXTOS_POR_OMISSAO,
  TEXTOS_TABLET_POR_OMISSAO,
  type LsfConnectConfig,
  type Obra,
  type TextosLsfConnect,
  type TextosTablet,
} from "@/lib/lsf-connect";

const ANUNCIO_POR_OMISSAO_DIAS = 45;

/** A linha de definições, ou os valores por omissão enquanto o painel não gravou nada. */
export const getLsfConnectConfig = cache(async (): Promise<LsfConnectConfig> => {
  const linha = await prisma.lsfConnectSettings.findUnique({ where: { id: "default" } });

  const doAmbiente = process.env.LSF_CONNECT_EVENT_AT;
  const eventoEm =
    linha?.eventAt ??
    new Date(doAmbiente && !Number.isNaN(Date.parse(doAmbiente)) ? doAmbiente : LSF_CONNECT_DEFAULT_EVENT_AT);
  const anunciadoEm =
    linha?.announcedAt ?? new Date(eventoEm.getTime() - ANUNCIO_POR_OMISSAO_DIAS * 24 * 60 * 60 * 1000);

  return {
    eventoEm: eventoEm.toISOString(),
    anunciadoEm: anunciadoEm.toISOString(),
    mostrarContagem: linha?.showCountdown ?? true,
    rotacaoSegundos: linha?.rotationSeconds ?? 14,
    quiosqueInatividadeSegundos: linha?.kioskIdleSeconds ?? 60,
    quiosqueAvisoSegundos: linha?.kioskWarningSeconds ?? 15,
    quiosqueMostrarIdiomas: linha?.kioskShowLanguages ?? true,
  };
});

type Seccao = Awaited<ReturnType<typeof getPageSections>>[number];

/** Texto da secção, ou o de omissão se o campo estiver vazio. */
function ou(valor: string | null | undefined, omissao: string): string {
  const limpo = valor?.trim();
  return limpo ? limpo : omissao;
}

function itens(seccao: Seccao | undefined): string[] {
  return (seccao?.items ?? []).map((i) => i.title.trim()).filter(Boolean);
}

/**
 * Textos do portal no idioma pedido. Uma secção que não existe usa os textos
 * por omissão; uma que o painel desligou esconde o seu bloco (onde isso faz
 * sentido — a contagem e a abertura não se escondem por aqui, mas sim em
 * "Mostrar contagem" nas definições).
 */
export const getLsfConnectTextos = cache(async (locale: SiteLocale): Promise<TextosLsfConnect> => {
  const seccoes = await getPageSections("LSF_CONNECT", locale);
  const s = (key: string) => seccoes.find((x) => x.key === key);
  const D = TEXTOS_POR_OMISSAO;

  const contagem = s("countdown");
  const abertura = s("opening");
  const hero = s("hero");
  const numeros = s("stats");
  const emExecucao = s("in_progress");
  const entregues = s("delivered");
  const cta = s("cta");
  const rodape = s("footer");
  const fases = itens(s("phases"));
  const [lblExecucao, lblAoVivo, lblEntregues] = itens(numeros);

  const ctaDoPainel = cta?.ctaKey ? await getCta(cta.ctaKey, locale) : null;
  const ctaPorOmissao = ctaDoPainel ?? (await getCta("contact_whatsapp_commercial", locale));

  return {
    contagem: { eyebrow: ou(contagem?.eyebrow, D.contagem.eyebrow), titulo: ou(contagem?.heading, D.contagem.titulo) },
    abertura: {
      titulo: ou(abertura?.heading, D.abertura.titulo),
      subtitulo: ou(abertura?.subheading, D.abertura.subtitulo),
    },
    hero: {
      eyebrow: hero ? (hero.eyebrow?.trim() ?? "") : D.hero.eyebrow,
      titulo: ou(hero?.heading, D.hero.titulo),
      texto: hero ? (hero.subheading?.trim() ?? "") : D.hero.texto,
      imagem: hero?.isActive === false ? null : hero?.imageUrl?.trim() || null,
    },
    numeros: {
      visivel: numeros?.isActive ?? true,
      emExecucao: lblExecucao ?? D.numeros.emExecucao,
      aoVivo: lblAoVivo ?? D.numeros.aoVivo,
      entregues: lblEntregues ?? D.numeros.entregues,
    },
    emExecucao: {
      visivel: emExecucao?.isActive ?? true,
      titulo: ou(emExecucao?.heading, D.emExecucao.titulo),
      subtitulo: emExecucao ? (emExecucao.subheading?.trim() ?? "") : D.emExecucao.subtitulo,
    },
    entregues: {
      visivel: entregues?.isActive ?? true,
      titulo: ou(entregues?.heading, D.entregues.titulo),
      subtitulo: entregues ? (entregues.subheading?.trim() ?? "") : D.entregues.subtitulo,
    },
    cta: {
      visivel: cta?.isActive ?? true,
      eyebrow: cta ? (cta.eyebrow?.trim() ?? "") : D.cta.eyebrow,
      titulo: ou(cta?.heading, D.cta.titulo),
      texto: cta ? (cta.subheading?.trim() ?? "") : D.cta.texto,
      botao: ou(cta?.ctaLabel, ctaPorOmissao?.label ?? D.cta.botao),
      url: ctaPorOmissao?.url ?? null,
    },
    rodape: {
      titulo: ou(rodape?.heading, D.rodape.titulo),
      texto: rodape ? (rodape.subheading?.trim() ?? "") : D.rodape.texto,
    },
    fases: fases.length > 0 ? fases : FASES_POR_OMISSAO,
  };
});

export const getLsfConnectTextosTablet = cache(async (locale: SiteLocale): Promise<TextosTablet> => {
  const seccoes = await getPageSections("LSF_CONNECT", locale);
  const tablet = seccoes.find((x) => x.key === "tablet");
  const formulario = seccoes.find((x) => x.key === "tablet_form" && x.isActive);
  const D = TEXTOS_TABLET_POR_OMISSAO;
  return {
    eyebrow: tablet?.eyebrow?.trim() ?? D.eyebrow,
    titulo: tablet?.heading?.trim() || null,
    botao: tablet?.ctaLabel?.trim() || null,
    imagem: tablet?.isActive === false ? null : tablet?.imageUrl?.trim() || null,
    formularioTitulo: formulario?.heading?.trim() || null,
    formularioSubtitulo: formulario?.subheading?.trim() || null,
  };
});

/**
 * Projetos do portefólio que, sem configuração no painel, entram no portal:
 * os de LSF. Uma remodelação só aparece se o painel a ligar.
 */
export function visivelPorOmissao(categoria: string): boolean {
  return categoria === "LSF";
}

/** As obras do portal: os projetos publicados do portefólio, com o que o painel do LSF Connect lhes acrescenta. */
export const getLsfConnectObras = cache(async (locale: SiteLocale, totalDeFases: number): Promise<Obra[]> => {
  const projetos = await prisma.portfolioProject.findMany({
    where: { isPublished: true },
    orderBy: { order: "asc" },
    include: {
      translations: true,
      images: { where: { mediaType: "IMAGE" }, orderBy: { order: "asc" } },
      lsfConnect: { include: { cameras: { where: { isOnline: true }, orderBy: { order: "asc" } } } },
    },
  });

  const ultimaFase = Math.max(0, totalDeFases - 1);

  return projetos
    .filter((p) => (p.lsfConnect ? p.lsfConnect.isVisible : visivelPorOmissao(p.category)))
    .map((p, indice) => ({ p, indice }))
    // A ordem do LSF Connect manda; em empate (ou sem linha) fica a do portefólio.
    .sort((a, b) => (a.p.lsfConnect?.order ?? 0) - (b.p.lsfConnect?.order ?? 0) || a.indice - b.indice)
    .map(({ p }) => {
      const t = pickTranslation(p.translations, locale);
      const lsf = p.lsfConnect;
      const nome = t?.title ?? p.slug;
      const fotos = [p.coverImageUrl, ...p.images.map((i) => i.url)]
        .filter((src): src is string => Boolean(src))
        .filter((src, i, todas) => todas.indexOf(src) === i)
        .map((src) => ({ src, alt: p.images.find((i) => i.url === src)?.alt ?? nome }));
      const emCurso = lsf?.status === "EM_EXECUCAO" ? lsf : null;

      return {
        id: p.id,
        slug: p.slug,
        nome,
        localidade: p.locationLabel,
        resumo: t?.shortDescription ?? null,
        estado: emCurso ? "EM_EXECUCAO" : "CONCLUIDA",
        faseAtual: emCurso ? Math.min(Math.max(emCurso.currentPhase, 0), ultimaFase) : ultimaFase,
        progresso: emCurso ? Math.min(Math.max(emCurso.progress, 0), 100) : 100,
        inicio: lsf?.startMonth ?? null,
        entrega: lsf?.deliveryMonth ?? null,
        areaM2: lsf?.areaM2 ?? null,
        fotos,
        camaras: (lsf?.cameras ?? []).map((c) => ({ id: c.id, nome: c.name, url: c.url, tipo: c.type })),
      } satisfies Obra;
    });
});
