"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { getDictionary } from "@/lib/dictionary";
import type { SiteLocale } from "@/lib/site-locales";

type ContextoLsfConnect = {
  locale: SiteLocale;
  /** Os textos fixos da interface (botões, rótulos), no idioma de quem vê. */
  t: ReturnType<typeof getDictionary>["lsfConnect"];
  /** As fases de uma obra, editáveis no painel (secção "Fases da obra"). */
  fases: string[];
  /** "2027-04" → "abril de 2027", no idioma de quem vê. */
  formatarMes: (valor: string) => string;
};

const Contexto = createContext<ContextoLsfConnect | null>(null);

export function LsfConnectProvider({ locale, fases, children }: { locale: SiteLocale; fases: string[]; children: ReactNode }) {
  const valor = useMemo<ContextoLsfConnect>(() => {
    const t = getDictionary(locale).lsfConnect;
    const mesAno = new Intl.DateTimeFormat(t.intlLocale, { month: "long", year: "numeric", timeZone: "UTC" });
    return {
      locale,
      t,
      fases,
      formatarMes(valor: string) {
        const [ano, mes] = valor.split("-").map(Number);
        if (!ano || !mes) return valor;
        return mesAno.format(new Date(Date.UTC(ano, mes - 1, 1)));
      },
    };
  }, [locale, fases]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useLsfConnect(): ContextoLsfConnect {
  const valor = useContext(Contexto);
  if (!valor) throw new Error("useLsfConnect fora de LsfConnectProvider");
  return valor;
}
