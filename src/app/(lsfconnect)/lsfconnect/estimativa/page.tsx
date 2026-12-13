import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { getLpPriceTiers, getLpSimulatorFields, getPageSection, getSiteSettings } from "@/lib/content";
import { getLocale } from "@/lib/locale";
import { getLsfConnectConfig, getLsfConnectTextosTablet } from "@/lib/lsf-connect.server";
import { LpSimulator } from "@/components/lp/LpSimulator";
import { EventKiosk } from "@/components/lsf-connect/EventKiosk";

export const metadata: Metadata = {
  title: "Estimativa | LSF Connect · Ápice 360",
  robots: { index: false, follow: false },
  // "Adicionar ao ecrã principal" num tablet abre isto como uma app, em ecrã
  // inteiro e sem a barra do browser.
  manifest: "/lsfconnect/tablet.webmanifest",
  appleWebApp: { capable: true, title: "LSF Connect", statusBarStyle: "black-translucent" },
};

// Sem zoom: num quiosque, uma pinça por engano deixava o formulário meio
// fora do ecrã sem maneira óbvia de voltar.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#05070a",
};

/** O mesmo número do WhatsApp da landing page. */
function whatsappNumberFrom(...candidates: (string | null | undefined)[]): string {
  for (const candidate of candidates) {
    const digits = (candidate ?? "").replace(/\D/g, "");
    if (digits.length >= 9) return digits;
  }
  return "";
}

/**
 * /lsfconnect/estimativa — o simulador da landing page nos tablets do
 * evento. As leads ficam com a origem "/lsfconnect/estimativa", para a
 * equipa saber no painel quantas vieram do LSF Connect.
 */
export default async function LsfConnectEstimativaPage() {
  const locale = await getLocale();
  const [tiers, fields, simulator, settings, config, textos] = await Promise.all([
    getLpPriceTiers(locale),
    getLpSimulatorFields(locale),
    getPageSection("LP", "simulator", locale),
    getSiteSettings(locale),
    getLsfConnectConfig(),
    getLsfConnectTextosTablet(locale),
  ]);

  if (tiers.length === 0) notFound();

  return (
    <EventKiosk
      locale={locale}
      textos={textos}
      inatividadeSegundos={config.quiosqueInatividadeSegundos}
      avisoSegundos={config.quiosqueAvisoSegundos}
      mostrarIdiomas={config.quiosqueMostrarIdiomas}
    >
      <LpSimulator
        kiosk
        sourcePage="/lsfconnect/estimativa"
        locale={locale}
        // O título do formulário do tablet pode ser outro (LSF Connect → Tablet:
        // formulário); vazio, fica o do simulador da landing page.
        heading={textos.formularioTitulo ?? simulator?.heading ?? "Simule a sua estimativa em 1 minuto"}
        subheading={textos.formularioSubtitulo ?? simulator?.subheading}
        tiers={tiers}
        fields={fields}
        whatsappNumber={whatsappNumberFrom(
          settings?.whatsappCommercial,
          settings?.whatsappGeneral,
          settings?.phone,
        )}
      />
    </EventKiosk>
  );
}
