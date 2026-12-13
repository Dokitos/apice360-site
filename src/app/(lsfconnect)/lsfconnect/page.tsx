import type { Metadata, Viewport } from "next";
import { getPageSeo } from "@/lib/content";
import { getLocale } from "@/lib/locale";
import { getLsfConnectConfig, getLsfConnectObras, getLsfConnectTextos } from "@/lib/lsf-connect.server";
import { LsfConnectExperience } from "@/components/lsf-connect/LsfConnectExperience";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const seo = await getPageSeo("LSF_CONNECT", locale);
  return {
    title: seo?.title || "LSF Connect | Ápice 360",
    description: seo?.description || "As obras em Light Steel Framing da Ápice360, ao vivo.",
    // Fora do Google até haver domínio e formato decididos com o cliente.
    robots: { index: false, follow: false },
  };
}

export const viewport: Viewport = {
  themeColor: "#05070a",
  colorScheme: "dark",
};

/**
 * A hora deste pedido no servidor. Vai com a página para o browser acertar o
 * relógio logo no primeiro instante, antes de confirmar com /api/public/lsfconnect/hora.
 */
function horaDoServidor(): number {
  return Date.now();
}

type PageProps = {
  searchParams: Promise<{ portal?: string; demo?: string; modo?: string; obra?: string }>;
};

/**
 * /lsfconnect — contagem até ao evento, abertura e portal das obras.
 *
 * Parâmetros úteis para apresentar antes do dia:
 *   ?demo=1         corre a contagem final e a abertura (10 s)
 *   ?portal=1       salta direto para o portal
 *   ?modo=evento    portal em rotação automática (ecrã grande da sala)
 *   ?obra=<slug>    abre a ficha de uma obra (é para onde aponta o QR)
 */
export default async function LsfConnectPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const locale = await getLocale();
  const [config, textos] = await Promise.all([getLsfConnectConfig(), getLsfConnectTextos(locale)]);
  const obras = await getLsfConnectObras(locale, textos.fases.length);

  return (
    <LsfConnectExperience
      locale={locale}
      config={config}
      textos={textos}
      horaDoServidor={horaDoServidor()}
      obras={obras}
      saltarParaPortal={params.portal === "1" || Boolean(params.obra) || params.modo === "evento"}
      demoInicial={params.demo === "1"}
      modoEvento={params.modo === "evento"}
      obraInicial={params.obra ?? null}
    />
  );
}
