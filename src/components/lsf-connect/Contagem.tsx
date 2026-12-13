"use client";

import { useMemo } from "react";
import { cn } from "@/lib/cn";
import { Logo } from "@/components/ui/Logo";
import { Icon } from "@/components/ui/Icon";
import { LsfStructure } from "./LsfStructure";
import { Particulas } from "./Particulas";
import { TextoRealcado } from "./TextoRealcado";
import { useLsfConnect } from "./contexto";

type ContagemProps = {
  eyebrow: string;
  /** "LSF *CONNECT*" — o que está entre asteriscos sai a laranja. */
  titulo: string;
  /** Momento da abertura, em ms. Na demo é daqui a 10 segundos. */
  alvo: number;
  /** A data do evento a sério — a que se escreve por extenso, mesmo na demo. */
  evento: number;
  anunciado: number;
  /** Hora do servidor, em ms; `null` antes de o browser a conhecer. */
  agora: number | null;
  somLigado: boolean;
  emEcraInteiro: boolean;
  demo: boolean;
  onSom: () => void;
  onEcraInteiro: () => void;
  onDemo: () => void;
};

export function Contagem({
  eyebrow,
  titulo,
  alvo,
  evento,
  anunciado,
  agora,
  somLigado,
  emEcraInteiro,
  demo,
  onSom,
  onEcraInteiro,
  onDemo,
}: ContagemProps) {
  const { t } = useLsfConnect();
  const [dataPorExtenso, horaCurta] = useMemo(
    () => [
      new Intl.DateTimeFormat(t.intlLocale, {
        timeZone: "Europe/Lisbon",
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
      new Intl.DateTimeFormat(t.intlLocale, { timeZone: "Europe/Lisbon", hour: "2-digit", minute: "2-digit" }),
    ],
    [t.intlLocale],
  );
  const restante = agora === null ? null : Math.max(0, alvo - agora);
  const segundosTotais = restante === null ? null : Math.ceil(restante / 1000);
  const final = segundosTotais !== null && segundosTotais <= 10 && segundosTotais > 0;

  const partes =
    segundosTotais === null
      ? null
      : {
          dias: Math.floor(segundosTotais / 86400),
          horas: Math.floor((segundosTotais % 86400) / 3600),
          minutos: Math.floor((segundosTotais % 3600) / 60),
          segundos: segundosTotais % 60,
        };

  // A barra vai do anúncio até à abertura. Na demo, enche nos 10 segundos.
  const inicio = demo ? alvo - 10_500 : anunciado;
  const progresso = agora === null ? 0 : Math.min(1, Math.max(0, (agora - inicio) / (alvo - inicio)));

  const dataDoEvento = new Date(evento);

  return (
    <div className="lsfc fixed inset-0 overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgba(255,106,19,0.14),transparent_60%)]" />
      <div className="lsfc-grid pointer-events-none" />
      <Particulas intensidade={final ? 3 : 1} />

      <div
        className={cn(
          "pointer-events-none absolute inset-x-0 top-[11%] mx-auto h-[38svh] w-[min(88vw,980px)] transition-opacity duration-700 md:top-[10%]",
          final ? "opacity-100" : "opacity-80",
        )}
      >
        <LsfStructure progresso={progresso} acesa={final} className="h-full w-full" />
      </div>

      {/* Tudo o que é interface escurece nos últimos 10 segundos. */}
      <div className={cn("relative flex h-full flex-col transition-opacity duration-700", final && "opacity-[0.12]")}>
        <header className="flex items-center justify-between gap-4 px-5 py-5 md:px-10 md:py-7">
          <div className="flex items-center gap-3">
            <Logo variant="light" className="h-8 md:h-10" />
            <span className="hidden text-[11px] font-semibold uppercase tracking-[0.3em] text-white/55 md:block">
              · Construção em LSF
            </span>
          </div>
          <div className="flex items-center gap-2">
            <BotaoRedondo
              onClick={onSom}
              icon={somLigado ? "volume_up" : "volume_off"}
              label={somLigado ? t.soundOn : t.soundOff}
              ativo={somLigado}
            />
            <BotaoRedondo
              onClick={onEcraInteiro}
              icon={emEcraInteiro ? "fullscreen_exit" : "fullscreen"}
              label={emEcraInteiro ? t.exitFullscreen : t.fullscreen}
            />
            <BotaoRedondo onClick={onDemo} icon="play_arrow" label={t.previewOpening} />
          </div>
        </header>

        <main className="mt-auto px-5 pb-10 text-center md:px-10 md:pb-14">
          {eyebrow ? (
            <p className="text-[11px] font-semibold uppercase tracking-[0.42em] text-[#ff6a13] md:text-xs">{eyebrow}</p>
          ) : null}
          <h1 className="mt-3 font-heading text-5xl font-extrabold tracking-[0.12em] md:text-8xl">
            <TextoRealcado texto={titulo} />
          </h1>

          <div className="mx-auto mt-8 grid max-w-3xl grid-cols-4 gap-2 md:mt-10 md:gap-4">
            <Bloco valor={partes?.dias} rotulo={t.days} />
            <Bloco valor={partes?.horas} rotulo={t.hours} />
            <Bloco valor={partes?.minutos} rotulo={t.minutes} />
            <Bloco valor={partes?.segundos} rotulo={t.seconds} />
          </div>

          <div className="mx-auto mt-8 max-w-3xl">
            <div className="h-1 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#ff6a13]/60 to-[#ff6a13] shadow-[0_0_16px_rgba(255,106,19,0.8)] transition-[width] duration-1000 ease-linear"
                style={{ width: `${progresso * 100}%` }}
              />
            </div>
            <p className="mt-4 text-sm text-white/60 md:text-base">
              {primeiraMaiuscula(dataPorExtenso.format(dataDoEvento))} · {horaCurta.format(dataDoEvento)} ({t.lisbon})
            </p>
          </div>
        </main>
      </div>

      {final && segundosTotais !== null ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span
            key={segundosTotais}
            className="lsfc-final-number font-heading text-[42vh] font-extrabold leading-none text-white tabular-nums"
          >
            {segundosTotais}
          </span>
        </div>
      ) : null}
    </div>
  );
}

function primeiraMaiuscula(texto: string) {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function Bloco({ valor, rotulo }: { valor: number | undefined; rotulo: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.04] px-1 py-4 backdrop-blur-sm md:py-6">
      <div className="lsfc-digit font-mono text-4xl font-medium text-white md:text-7xl">
        {valor === undefined ? "--" : String(valor).padStart(2, "0")}
      </div>
      <div className="mt-1 text-[10px] uppercase tracking-[0.26em] text-white/50 md:mt-2 md:text-xs">{rotulo}</div>
    </div>
  );
}

function BotaoRedondo({
  onClick,
  icon,
  label,
  ativo = false,
}: {
  onClick: () => void;
  icon: string;
  label: string;
  ativo?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      className={cn(
        "flex h-11 items-center gap-2 rounded-full border px-3.5 text-[11px] font-bold tracking-wider backdrop-blur transition-colors md:px-4",
        ativo
          ? "border-[#ff6a13] bg-[#ff6a13]/15 text-white"
          : "border-white/15 bg-black/30 text-white/80 hover:border-[#ff6a13] hover:text-white",
      )}
    >
      <Icon name={icon} className="text-lg" />
      <span className="hidden lg:inline">{label}</span>
    </button>
  );
}
