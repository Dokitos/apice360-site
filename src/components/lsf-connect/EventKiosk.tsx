"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/ui/Logo";
import { Icon } from "@/components/ui/Icon";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { useKioskLockdown } from "@/components/kiosk/useKioskLockdown";
import { getDictionary } from "@/lib/dictionary";
import { imageDisplayStyle, parseImageDisplay } from "@/lib/image-display";
import type { TextosTablet } from "@/lib/lsf-connect";
import type { SiteLocale } from "@/lib/locale";
import { LsfStructure } from "./LsfStructure";
import { Particulas } from "./Particulas";

/** Saída para a equipa: cinco toques seguidos no logótipo. */
const TOQUES_PARA_SAIR = 5;
const JANELA_DOS_TOQUES = 3000;

type EventKioskProps = {
  locale: SiteLocale;
  /** Textos e imagem do ecrã de convite (painel: LSF Connect → Tablet). */
  textos: TextosTablet;
  /** Sem toques durante este tempo, aparece o aviso "Ainda está aí?". */
  inatividadeSegundos: number;
  /** Segundos do aviso antes de o formulário recomeçar sozinho. */
  avisoSegundos: number;
  mostrarIdiomas: boolean;
  /** O simulador. Volta a ser montado do zero a cada pessoa nova. */
  children: ReactNode;
};

/**
 * Os tablets do LSF Connect. Ocupam o ecrã todo e só deixam fazer a
 * estimativa:
 *
 * - abrem num ecrã de convite; o primeiro toque entra em ecrã inteiro e
 *   começa o formulário (o ecrã inteiro só pode ser pedido a partir de um
 *   toque — e é pedido de novo no toque seguinte, se alguém sair dele);
 * - sem menu, rodapé nem links para fora; o resultado leva-se para o
 *   telemóvel por QR, em vez de abrir o WhatsApp no tablet;
 * - um minuto sem toques mostra "Ainda está aí?" e, 15 s depois, apaga tudo
 *   e volta ao convite — a pessoa seguinte nunca vê os dados da anterior;
 * - a saída para a equipa são cinco toques seguidos no logótipo.
 *
 * O que a página não consegue bloquear (botão de início, notificações,
 * mudar de app) trata-se no próprio tablet: ver docs/lsf-connect.md.
 */
export function EventKiosk({
  locale,
  textos,
  inatividadeSegundos,
  avisoSegundos,
  mostrarIdiomas,
  children,
}: EventKioskProps) {
  const t = getDictionary(locale).lp.simulator;
  const INATIVIDADE_MS = Math.max(15, inatividadeSegundos) * 1000;
  const AVISO_S = Math.max(5, avisoSegundos);
  const imagem = textos.imagem ? parseImageDisplay(textos.imagem) : null;
  const router = useRouter();
  const [ecra, setEcra] = useState<"convite" | "formulario">("convite");
  const [sessao, setSessao] = useState(0);
  const [aviso, setAviso] = useState<number | null>(null);
  const ultimaAtividade = useRef(0);
  const toques = useRef<number[]>([]);

  useKioskLockdown({ keepFullscreen: true });

  const recomecar = useCallback(() => {
    setSessao((s) => s + 1);
    setAviso(null);
    setEcra("convite");
    window.scrollTo({ top: 0 });
  }, []);

  function comecar() {
    ultimaAtividade.current = Date.now();
    setEcra("formulario");
    if (!document.fullscreenElement && document.fullscreenEnabled) {
      void document.documentElement.requestFullscreen().catch(() => {});
    }
  }

  // Qualquer toque ou tecla conta como "ainda cá está alguém".
  useEffect(() => {
    if (ecra !== "formulario") return;
    function atividade() {
      ultimaAtividade.current = Date.now();
    }
    const eventos = ["pointerdown", "keydown", "input", "scroll"] as const;
    eventos.forEach((e) => window.addEventListener(e, atividade, { passive: true, capture: true }));

    const id = setInterval(() => {
      const parado = Date.now() - ultimaAtividade.current;
      if (parado < INATIVIDADE_MS) {
        setAviso(null);
        return;
      }
      const restante = Math.ceil((INATIVIDADE_MS + AVISO_S * 1000 - parado) / 1000);
      if (restante <= 0) recomecar();
      else setAviso(restante);
    }, 500);

    return () => {
      eventos.forEach((e) => window.removeEventListener(e, atividade, { capture: true }));
      clearInterval(id);
    };
  }, [ecra, recomecar, INATIVIDADE_MS, AVISO_S]);

  function tocarNoLogotipo() {
    const agora = Date.now();
    toques.current = [...toques.current.filter((x) => agora - x < JANELA_DOS_TOQUES), agora];
    if (toques.current.length >= TOQUES_PARA_SAIR) {
      toques.current = [];
      if (document.fullscreenElement) void document.exitFullscreen();
      router.push("/lsfconnect?portal=1");
    }
  }

  if (ecra === "convite") {
    return (
      <button
        type="button"
        onClick={comecar}
        className="lsfc fixed inset-0 flex flex-col items-center justify-between overflow-hidden px-6 py-10 text-center !normal-case"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,rgba(255,106,19,0.18),transparent_60%)]" />
        <div className="lsfc-grid pointer-events-none" />
        <Particulas />

        <div className="relative flex items-center gap-4">
          <Logo variant="light" className="h-10 md:h-12" />
          <span className="h-8 w-px bg-white/20" />
          <span className="font-heading text-sm font-extrabold tracking-[0.32em] text-white">
            LSF <span className="text-[#ff6a13]">CONNECT</span>
          </span>
        </div>

        <div className="relative w-full max-w-3xl">
          {imagem ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imagem.src}
              alt=""
              className="mx-auto aspect-[16/10] w-[min(80vw,640px)] rounded-2xl"
              style={imageDisplayStyle(imagem)}
            />
          ) : (
            <LsfStructure progresso={1} className="mx-auto w-[min(80vw,640px)] opacity-90" />
          )}
          {textos.eyebrow ? (
            <p className="mt-8 text-xs font-bold uppercase tracking-[0.32em] text-[#ff6a13] md:text-sm">{textos.eyebrow}</p>
          ) : null}
          <h1
            className={`${textos.eyebrow ? "mt-3" : "mt-8"} text-balance font-heading text-4xl font-extrabold leading-tight tracking-tight text-white md:text-6xl`}
          >
            {textos.titulo ?? t.kioskTapBody}
          </h1>
        </div>

        <span className="relative flex animate-pulse items-center gap-3 rounded-full bg-[#ff6a13] px-8 py-5 text-lg font-bold uppercase tracking-wider text-white shadow-[0_0_60px_rgba(255,106,19,0.55)] md:text-xl">
          <Icon name="touch_app" className="text-3xl" />
          {textos.botao ?? t.kioskTap}
        </span>
      </button>
    );
  }

  return (
    <div className="public-site public-lp min-h-svh bg-surface-container-lowest">
      <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-outline-variant/30 bg-white/95 px-5 py-3 backdrop-blur md:px-10">
        <button type="button" onClick={tocarNoLogotipo} aria-label="Ápice 360" className="cursor-default">
          <Logo className="h-9" />
        </button>
        <span className="hidden font-heading text-xs font-extrabold tracking-[0.32em] text-on-surface sm:block">
          LSF <span className="text-primary">CONNECT</span>
        </span>
        <div className="flex items-center gap-3">
          {mostrarIdiomas ? <LanguageSwitcher locale={locale} variant="compact" /> : null}
          <button
            type="button"
            onClick={recomecar}
            aria-label={t.restart}
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-outline-variant text-on-surface-variant transition-colors hover:border-primary hover:text-primary"
          >
            <Icon name="restart_alt" />
          </button>
        </div>
      </header>

      <main key={sessao}>{children}</main>

      {aviso !== null ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-6 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-2xl">
            <Icon name="timer" className="text-5xl text-primary" />
            <p className="mt-3 font-heading text-2xl font-bold">{t.kioskIdleTitle}</p>
            <p className="mt-2 text-on-surface-variant">{t.kioskIdleBody(aviso)}</p>
            <button
              type="button"
              onClick={() => {
                ultimaAtividade.current = Date.now();
                setAviso(null);
              }}
              className="mt-6 w-full rounded-lg bg-primary px-6 py-4 font-bold text-white"
            >
              {t.kioskIdleContinue}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
