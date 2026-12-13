/**
 * Conteúdo inicial do LSF Connect (/lsfconnect e /lsfconnect/estimativa).
 * Corre com:
 *
 *   npx tsx scripts/seed-lsf-connect.ts           # base local (.env)
 *   npx tsx scripts/seed-lsf-connect.ts --prod    # base de produção (.env.production.local)
 *
 * Só CRIA o que falta: uma secção, as definições ou o SEO que já existam
 * ficam como estão — correr de novo nunca apaga o que o cliente editou no
 * painel. Para repor uma secção, apaga-a no painel e corre outra vez.
 */
import "dotenv/config";
import { config as loadEnv } from "dotenv";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const isProd = process.argv.includes("--prod");
if (isProd) loadEnv({ path: ".env.production.local", override: true });

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

type Locale = "PT" | "EN" | "ES" | "FR";
const LOCALES: Locale[] = ["PT", "EN", "ES", "FR"];
type L = Record<Locale, string>;

type Section = {
  key: string;
  order: number;
  ctaKey?: string;
  eyebrow?: L;
  heading?: L;
  subheading?: L;
  ctaLabel?: L;
  items?: L[];
};

const mesmo = (texto: string): L => ({ PT: texto, EN: texto, ES: texto, FR: texto });

const SECTIONS: Section[] = [
  {
    key: "countdown",
    order: 0,
    eyebrow: {
      PT: "Ápice360 · Construção em LSF",
      EN: "Ápice360 · LSF construction",
      ES: "Ápice360 · Construcción en LSF",
      FR: "Ápice360 · Construction en LSF",
    },
    heading: mesmo("LSF *CONNECT*"),
  },
  {
    key: "opening",
    order: 1,
    heading: mesmo("LSF *CONNECT*"),
    subheading: {
      PT: "Ápice360 · As nossas obras, ao vivo",
      EN: "Ápice360 · Our projects, live",
      ES: "Ápice360 · Nuestras obras, en directo",
      FR: "Ápice360 · Nos chantiers, en direct",
    },
  },
  {
    key: "hero",
    order: 2,
    eyebrow: { PT: "Ao vivo agora", EN: "Live now", ES: "En directo ahora", FR: "En direct" },
    heading: {
      PT: "As nossas obras em Light Steel Framing, *em tempo real.*",
      EN: "Our Light Steel Framing projects, *in real time.*",
      ES: "Nuestras obras en Light Steel Framing, *en tiempo real.*",
      FR: "Nos chantiers en Light Steel Framing, *en temps réel.*",
    },
    subheading: {
      PT: "Acompanhe as moradias que a Ápice360 está a construir: em direto quando a câmara da obra está ligada, e através das fotografias quando não está.",
      EN: "Follow the homes Ápice360 is building: live when the site camera is on, and through photos when it is not.",
      ES: "Siga las viviendas que Ápice360 está construyendo: en directo cuando la cámara de la obra está encendida y a través de fotografías cuando no lo está.",
      FR: "Suivez les maisons qu'Ápice360 construit : en direct quand la caméra du chantier est allumée, et en photos quand elle ne l'est pas.",
    },
  },
  {
    key: "stats",
    order: 3,
    heading: { PT: "Números do topo", EN: "Top figures", ES: "Cifras superiores", FR: "Chiffres du haut" },
    items: [
      { PT: "Obras em execução", EN: "Projects underway", ES: "Obras en ejecución", FR: "Chantiers en cours" },
      { PT: "Câmaras ao vivo", EN: "Live cameras", ES: "Cámaras en directo", FR: "Caméras en direct" },
      { PT: "Obras entregues", EN: "Projects delivered", ES: "Obras entregadas", FR: "Chantiers livrés" },
    ],
  },
  {
    key: "in_progress",
    order: 4,
    heading: { PT: "Em execução", EN: "Underway", ES: "En ejecución", FR: "En cours" },
    subheading: {
      PT: "Fase atual e avanço de cada obra.",
      EN: "Current phase and progress of each project.",
      ES: "Fase actual y avance de cada obra.",
      FR: "Phase actuelle et avancement de chaque chantier.",
    },
  },
  {
    key: "delivered",
    order: 5,
    heading: { PT: "Obras entregues", EN: "Delivered projects", ES: "Obras entregadas", FR: "Chantiers livrés" },
    subheading: {
      PT: "Casas em LSF onde já se vive.",
      EN: "LSF homes that are already lived in.",
      ES: "Casas en LSF que ya están habitadas.",
      FR: "Des maisons en LSF déjà habitées.",
    },
  },
  {
    key: "cta",
    order: 6,
    ctaKey: "contact_whatsapp_commercial",
    eyebrow: { PT: "A próxima obra", EN: "The next project", ES: "La próxima obra", FR: "Le prochain chantier" },
    heading: { PT: "Pode ser a sua.", EN: "Could be yours.", ES: "Puede ser la suya.", FR: "Pourrait être le vôtre." },
    subheading: {
      PT: "Faça já a sua estimativa num dos tablets do evento, ou fale connosco e marcamos uma visita a uma obra em curso.",
      EN: "Get your estimate now on one of the event tablets, or talk to us and we will arrange a visit to a project underway.",
      ES: "Haga ya su estimación en una de las tabletas del evento, o hable con nosotros y concertamos una visita a una obra en curso.",
      FR: "Faites dès maintenant votre estimation sur l'une des tablettes de l'événement, ou contactez-nous pour visiter un chantier en cours.",
    },
    ctaLabel: { PT: "Falar no WhatsApp", EN: "Chat on WhatsApp", ES: "Hablar por WhatsApp", FR: "Écrire sur WhatsApp" },
  },
  {
    key: "footer",
    order: 7,
    heading: mesmo("© Ápice360 · LSF Connect"),
    subheading: {
      PT: "Localizações aproximadas: nunca mostramos a morada de uma obra.",
      EN: "Approximate locations: we never show a project's address.",
      ES: "Ubicaciones aproximadas: nunca mostramos la dirección de una obra.",
      FR: "Localisations approximatives : nous ne montrons jamais l'adresse d'un chantier.",
    },
  },
  {
    key: "phases",
    order: 8,
    heading: { PT: "Fases da obra", EN: "Project phases", ES: "Fases de la obra", FR: "Phases du chantier" },
    items: [
      { PT: "Fundações", EN: "Foundations", ES: "Cimentación", FR: "Fondations" },
      { PT: "Estrutura LSF", EN: "LSF structure", ES: "Estructura LSF", FR: "Ossature LSF" },
      { PT: "Cobertura e fecho", EN: "Roof and enclosure", ES: "Cubierta y cerramiento", FR: "Toiture et clos" },
      { PT: "Revestimentos exteriores", EN: "Exterior cladding", ES: "Revestimientos exteriores", FR: "Revêtements extérieurs" },
      { PT: "Acabamentos interiores", EN: "Interior finishes", ES: "Acabados interiores", FR: "Finitions intérieures" },
      { PT: "Arranjos exteriores", EN: "Landscaping", ES: "Urbanización exterior", FR: "Aménagements extérieurs" },
      { PT: "Entrega de chaves", EN: "Handover", ES: "Entrega de llaves", FR: "Remise des clés" },
    ],
  },
  {
    key: "tablet",
    order: 9,
    heading: {
      PT: "Simule o custo da sua casa em LSF em 1 minuto.",
      EN: "Estimate the cost of your LSF home in 1 minute.",
      ES: "Simule el coste de su casa en LSF en 1 minuto.",
      FR: "Estimez le coût de votre maison en LSF en 1 minute.",
    },
    ctaLabel: { PT: "Toque para começar", EN: "Tap to start", ES: "Toque para empezar", FR: "Touchez pour commencer" },
  },
  // tablet_form: criado à parte, com o título do simulador da landing page.
];

const SEO = {
  title: {
    PT: "LSF Connect — as nossas obras ao vivo | Ápice 360",
    EN: "LSF Connect — our projects live | Ápice 360",
    ES: "LSF Connect — nuestras obras en directo | Ápice 360",
    FR: "LSF Connect — nos chantiers en direct | Ápice 360",
  } satisfies L,
  description: {
    PT: "As moradias em Light Steel Framing da Ápice360, em direto e por fases.",
    EN: "Ápice360's Light Steel Framing homes, live and phase by phase.",
    ES: "Las viviendas en Light Steel Framing de Ápice360, en directo y por fases.",
    FR: "Les maisons en Light Steel Framing d'Ápice360, en direct et phase par phase.",
  } satisfies L,
};

async function criarSeccao(section: Section) {
  const existente = await prisma.pageSection.findUnique({
    where: { page_key: { page: "LSF_CONNECT", key: section.key } },
    select: { id: true },
  });
  if (existente) {
    console.log(`  = ${section.key} (já existe, não mexo)`);
    return;
  }
  await prisma.pageSection.create({
    data: {
      page: "LSF_CONNECT",
      key: section.key,
      order: section.order,
      ctaKey: section.ctaKey ?? null,
      translations: {
        create: LOCALES.map((locale) => ({
          locale,
          isAutoTranslated: false,
          eyebrow: section.eyebrow?.[locale] ?? null,
          heading: section.heading?.[locale] ?? null,
          subheading: section.subheading?.[locale] ?? null,
          ctaLabel: section.ctaLabel?.[locale] ?? null,
        })),
      },
      items: {
        create: (section.items ?? []).map((titulo, order) => ({
          order,
          translations: {
            create: LOCALES.map((locale) => ({ locale, isAutoTranslated: false, title: titulo[locale] })),
          },
        })),
      },
    },
  });
  console.log(`  + ${section.key}`);
}

/** O formulário do tablet começa com o mesmo título do simulador da landing page. */
async function criarFormularioDoTablet() {
  const lp = await prisma.pageSection.findUnique({
    where: { page_key: { page: "LP", key: "simulator" } },
    include: { translations: true },
  });
  const porIdioma = new Map(lp?.translations.map((t) => [t.locale, t]) ?? []);
  const omissao: L = {
    PT: "Simule a sua estimativa em 1 minuto",
    EN: "Get your estimate in 1 minute",
    ES: "Simule su estimación en 1 minuto",
    FR: "Obtenez votre estimation en 1 minute",
  };
  const heading = Object.fromEntries(LOCALES.map((l) => [l, porIdioma.get(l)?.heading || omissao[l]])) as L;
  const subheading = Object.fromEntries(LOCALES.map((l) => [l, porIdioma.get(l)?.subheading ?? ""])) as L;
  await criarSeccao({ key: "tablet_form", order: 10, heading, subheading });
}

async function criarDefinicoes() {
  const existente = await prisma.lsfConnectSettings.findUnique({ where: { id: "default" } });
  if (existente) {
    console.log("Definições: já existem, não mexo");
    return;
  }
  await prisma.lsfConnectSettings.create({
    data: {
      id: "default",
      // 13/01/2027, 19:00 em Lisboa (inverno = UTC+0).
      eventAt: new Date("2027-01-13T19:00:00.000Z"),
      announcedAt: new Date("2026-12-01T00:00:00.000Z"),
    },
  });
  console.log("Definições: criadas (evento a 13/01/2027 às 19:00)");
}

async function criarSeo() {
  const existente = await prisma.pageSeo.findUnique({ where: { page: "LSF_CONNECT" }, select: { id: true } });
  if (existente) {
    console.log("SEO: já existe, não mexo");
    return;
  }
  await prisma.pageSeo.create({
    data: {
      page: "LSF_CONNECT",
      translations: {
        create: LOCALES.map((locale) => ({
          locale,
          isAutoTranslated: false,
          title: SEO.title[locale],
          description: SEO.description[locale],
        })),
      },
    },
  });
  console.log("SEO: criado");
}

async function main() {
  console.log(`Base: ${isProd ? "PRODUÇÃO" : "local"}\n`);
  console.log("Secções:");
  for (const section of SECTIONS) await criarSeccao(section);
  await criarFormularioDoTablet();
  await criarDefinicoes();
  await criarSeo();
  console.log("\nLSF Connect semeado.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
