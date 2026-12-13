import type { PageKeyValue } from "@/lib/content";

/**
 * Section keys each page already renders through a hand-built layout
 * component (not the generic fallback). Used to decide which sections on a
 * page are "extra"/admin-created and should go through GenericPageSection.
 */
export const KNOWN_PAGE_SECTION_KEYS: Record<PageKeyValue, string[]> = {
  HOME: ["hero", "partners", "testimonials", "why_choose", "results", "blog_preview"],
  QUEM_SOMOS: ["intro", "history", "method", "values", "cta_final"],
  SERVICOS: ["intro", "services_nav", "services_list", "management_model"],
  PORTFOLIO: ["intro", "projects_featured", "projects_lsf", "cta_final"],
  BLOG: ["intro", "posts"],
  CONTACTO: ["intro", "channels", "triagem", "form"],
  AREA_ARQUITETO: ["intro", "form"],
  LP: ["hero", "benefits", "simulator", "trust", "contact"],
  LSF: ["hero", "what_is", "systems", "why_portugal", "benefits", "anatomy", "facts", "process", "fit", "mistakes", "cta"],
  LSF_CONNECT: [
    "countdown",
    "opening",
    "hero",
    "stats",
    "in_progress",
    "delivered",
    "cta",
    "footer",
    "phases",
    "tablet",
    "tablet_form",
  ],
};

/**
 * For hand-built sections whose CTA slot is a specific hardcoded getCta()
 * key, picking that section in the CTA admin's "where does this appear?"
 * picker is really just a friendlier way to pick that same known key
 * directly — keyed by `${page}:${sectionKey}`. Every other hand-built
 * section (history/method/values/intro pages) instead links through
 * section.ctaKey like a generic section, since their layout component
 * accepts an optional `cta` prop.
 */
export const FIXED_CTA_KEY_BY_SECTION: Record<string, string> = {
  "HOME:hero": "home_hero",
  "HOME:why_choose": "why_choose_services",
  "HOME:results": "results_portfolio",
  "HOME:blog_preview": "blog_see_more",
  "SERVICOS:management_model": "services_final_cta",
  "CONTACTO:triagem": "contact_whatsapp_commercial",
};

/** Sections whose layout structurally has no CTA button (e.g. a logo grid) — hidden from the CTA picker entirely. */
export const NO_CTA_SECTIONS = new Set<string>(["HOME:partners"]);

export const PAGE_LABELS: Record<PageKeyValue, string> = {
  HOME: "Início",
  QUEM_SOMOS: "Quem Somos",
  SERVICOS: "Serviços",
  PORTFOLIO: "Portfólio",
  BLOG: "Blog",
  CONTACTO: "Contacto",
  AREA_ARQUITETO: "Área do Arquiteto",
  LP: "Landing Page (/lp)",
  LSF: "LSF (/lsf)",
  LSF_CONNECT: "LSF Connect (/lsfconnect)",
};

/**
 * Notas para quem edita, por secção (`${page}:${key}`): em páginas com
 * desenho próprio, nem todos os campos do formulário genérico aparecem no
 * site, e sem isto não há como saber quais.
 */
export const SECTION_HELP: Record<string, string> = {
  "LSF_CONNECT:countdown":
    "Ecrã da contagem. Usa o Texto de Destaque (linha laranja) e o Título. Põe entre *asteriscos* a parte do título que sai a laranja, ex: LSF *CONNECT*. A data e a hora editam-se em Conteúdos → LSF Connect.",
  "LSF_CONNECT:opening":
    "Animação de abertura no segundo zero. Usa o Título (entra letra a letra — curto, ex: LSF *CONNECT*) e o Subtítulo.",
  "LSF_CONNECT:hero":
    "Topo do portal. Usa o Texto de Destaque, o Título (*asteriscos* = laranja), o Subtítulo e a Imagem — a imagem da casa à direita, escolhida da galeria. Sem imagem, aparece o desenho da estrutura em LSF.",
  "LSF_CONNECT:stats":
    "Os três números do topo. Os valores são contados sozinhos; os itens desta secção são os rótulos, por ordem: obras em execução, câmaras ao vivo, obras entregues. Desativar a secção esconde os números.",
  "LSF_CONNECT:in_progress":
    "Lista das obras em execução. Usa o Título e o Subtítulo. Que obras entram, a fase e as câmaras definem-se em Conteúdos → LSF Connect → Obras.",
  "LSF_CONNECT:delivered": "Lista das obras entregues. Usa o Título e o Subtítulo.",
  "LSF_CONNECT:cta":
    "Faixa final. Usa o Texto de Destaque, o Título, o Subtítulo, o Texto do CTA (botão) e o Botão associado (para onde leva — por omissão, o WhatsApp comercial).",
  "LSF_CONNECT:footer": "Rodapé. O Título é a linha da esquerda e o Subtítulo a da direita.",
  "LSF_CONNECT:phases":
    "As fases de uma obra, por ordem: cada item é uma fase (usa só o título do item). É desta lista que se escolhe a fase atual de cada obra.",
  "LSF_CONNECT:tablet":
    "Ecrã inicial dos tablets (/lsfconnect/estimativa). Usa o Texto de Destaque, o Título, o Texto do CTA (botão \"Toque para começar\") e a Imagem. Vazio, ficam os textos do simulador.",
  "LSF_CONNECT:tablet_form":
    "Título e Subtítulo do formulário nos tablets. Vazio ou desativado, ficam os do simulador da landing page. Preços e perguntas: Conteúdos → Landing Page.",
};
