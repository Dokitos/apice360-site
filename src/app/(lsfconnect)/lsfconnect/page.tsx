import type { Metadata, Viewport } from "next";
import { getCta } from "@/lib/content";
import { LSF_CONNECT_ANNOUNCED_AT, OBRAS_DEMO, lsfConnectEventAt } from "@/lib/lsf-connect";
import { LsfConnectExperience } from "@/components/lsf-connect/LsfConnectExperience";

export const metadata: Metadata = {
  title: "LSF Connect | Ápice 360",
  description: "As obras em Light Steel Framing da Ápice360, ao vivo. Evento LSF Connect — 13 de janeiro de 2027.",
  // Protótipo para validar com o cliente: fora do Google até haver domínio
  // e formato decididos.
  robots: { index: false, follow: false },
};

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
  const whatsapp = await getCta("contact_whatsapp_commercial");

  return (
    <LsfConnectExperience
      eventoEm={lsfConnectEventAt()}
      anunciadoEm={LSF_CONNECT_ANNOUNCED_AT}
      horaDoServidor={horaDoServidor()}
      obras={OBRAS_DEMO}
      whatsappUrl={whatsapp?.url ?? null}
      saltarParaPortal={params.portal === "1" || Boolean(params.obra) || params.modo === "evento"}
      demoInicial={params.demo === "1"}
      modoEvento={params.modo === "evento"}
      obraInicial={params.obra ?? null}
    />
  );
}
