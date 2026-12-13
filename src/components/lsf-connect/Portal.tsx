"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Logo } from "@/components/ui/Logo";
import { Icon } from "@/components/ui/Icon";
import { FASES_DA_OBRA, rotuloDaFase, type Obra } from "@/lib/lsf-connect";
import { useKioskLockdown } from "@/components/kiosk/useKioskLockdown";
import { MediaDaObra, SeloDaObra } from "./ObraMedia";
import { ObraDetalhe, formatarMes } from "./ObraDetalhe";
import { LsfStructure } from "./LsfStructure";

/** Quanto tempo cada obra fica em destaque no modo evento. */
const ROTACAO_MS = 14_000;

const horaDeLisboa = new Intl.DateTimeFormat("pt-PT", {
  timeZone: "Europe/Lisbon",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

type PortalProps = {
  obras: Obra[];
  whatsappUrl: string | null;
  obraInicial?: string | null;
  modoEventoInicial?: boolean;
};

export function Portal({ obras, whatsappUrl, obraInicial = null, modoEventoInicial = false }: PortalProps) {
  // Em execução primeiro: é o que está a acontecer agora.
  const ordenadas = useMemo(
    () => [...obras].sort((a, b) => Number(a.estado === "CONCLUIDA") - Number(b.estado === "CONCLUIDA")),
    [obras],
  );
  const emExecucao = ordenadas.filter((o) => o.estado === "EM_EXECUCAO");
  const concluidas = ordenadas.filter((o) => o.estado === "CONCLUIDA");
  const camarasAoVivo = obras.filter((o) => o.camara.estado === "AO_VIVO").length;

  const [aberta, setAberta] = useState<string | null>(
    obraInicial && obras.some((o) => o.slug === obraInicial) ? obraInicial : null,
  );
  const [rotacao, setRotacao] = useState<number | null>(modoEventoInicial ? 0 : null);

  // Modo evento: as obras passam sozinhas em destaque, uma a uma.
  useEffect(() => {
    if (rotacao === null) return;
    const id = setTimeout(() => setRotacao((i) => (i === null ? null : (i + 1) % ordenadas.length)), ROTACAO_MS);
    return () => clearTimeout(id);
  }, [rotacao, ordenadas.length]);

  const iniciarModoEvento = useCallback(() => {
    setAberta(null);
    setRotacao(0);
    if (!document.fullscreenElement && document.fullscreenEnabled) {
      void document.documentElement.requestFullscreen().catch(() => {});
    }
  }, []);

  const fechar = useCallback(() => {
    setAberta(null);
    setRotacao(null);
  }, []);

  const obraEmDestaque = rotacao !== null ? ordenadas[rotacao] : ordenadas.find((o) => o.slug === aberta);

  return (
    <div className="lsfc relative min-h-svh">
      {rotacao !== null ? <BloqueioDoEcra /> : null}

      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#05070a]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-5 py-3 md:px-10">
          <div className="flex items-center gap-4">
            <Logo variant="light" className="h-8 md:h-9" />
            <span className="hidden h-7 w-px bg-white/15 sm:block" />
            <span className="hidden font-heading text-sm font-extrabold tracking-[0.32em] sm:block">
              LSF <span className="text-[#ff6a13]">CONNECT</span>
            </span>
          </div>
          <div className="flex items-center gap-2 md:gap-3">
            <Relogio />
            <button
              type="button"
              onClick={iniciarModoEvento}
              className="hidden items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-xs font-bold tracking-wider text-white/85 transition-colors hover:border-[#ff6a13] hover:text-white md:flex"
            >
              <Icon name="slideshow" className="text-base" />
              Modo evento
            </button>
            {whatsappUrl ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-full bg-[#ff6a13] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#ef5800]"
              >
                <Icon name="chat" className="text-base" />
                <span className="hidden sm:inline">Falar connosco</span>
              </a>
            ) : null}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] px-5 md:px-10">
        <section className="lsfc-fade-in relative pb-10 pt-14 md:pb-14 md:pt-20">
          <div className="pointer-events-none absolute -left-40 -top-20 h-96 w-96 rounded-full bg-[#ff6a13]/15 blur-[120px]" />
          <div className="pointer-events-none absolute right-0 top-16 hidden w-[42%] max-w-[620px] opacity-60 lg:block">
            <LsfStructure progresso={1} />
          </div>
          <p className="flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.28em] text-white/70">
            <span className="lsfc-live-dot" />
            Ao vivo agora
          </p>
          <h1 className="mt-5 max-w-4xl font-heading text-4xl font-extrabold leading-[1.05] tracking-tight md:text-6xl">
            As nossas obras em Light Steel Framing, <span className="text-[#ff6a13]">em tempo real.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/65 md:text-lg">
            Acompanhe as moradias que a Ápice360 está a construir: em direto quando a câmara da obra está ligada, e
            através das fotografias de cada fase quando não está.
          </p>

          <dl className="mt-10 grid max-w-3xl grid-cols-3 gap-3 md:gap-5">
            <Numero valor={emExecucao.length} rotulo="Obras em execução" />
            <Numero valor={camarasAoVivo} rotulo="Câmaras ao vivo" destaque />
            <Numero valor={concluidas.length} rotulo="Obras entregues" />
          </dl>
        </section>

        <Seccao titulo="Em execução" subtitulo="Fase atual e avanço de cada obra.">
          <div className="grid gap-6 lg:grid-cols-2">
            {emExecucao.map((obra, i) => (
              <CartaoDaObra key={obra.slug} obra={obra} atraso={i * 1400} onAbrir={() => setAberta(obra.slug)} grande />
            ))}
          </div>
        </Seccao>

        <Seccao titulo="Obras entregues" subtitulo="Casas em LSF onde já se vive.">
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {concluidas.map((obra, i) => (
              <CartaoDaObra key={obra.slug} obra={obra} atraso={i * 1100 + 600} onAbrir={() => setAberta(obra.slug)} />
            ))}
          </div>
        </Seccao>

        <section className="relative my-16 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#1a0f08] via-[#0c1015] to-[#0c1015] p-8 md:my-24 md:p-14">
          <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#ff6a13]/25 blur-[110px]" />
          <p className="text-xs font-bold uppercase tracking-[0.28em] text-[#ff6a13]">A próxima obra</p>
          <h2 className="mt-3 max-w-2xl font-heading text-3xl font-extrabold tracking-tight md:text-5xl">
            Pode ser a sua.
          </h2>
          <p className="mt-4 max-w-xl text-white/65">
            Faça já a sua estimativa num dos tablets do evento, ou fale connosco e marcamos uma visita a uma obra em
            curso.
          </p>
          {whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#ff6a13] px-6 py-3.5 text-sm font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#ef5800]"
            >
              Falar no WhatsApp
              <Icon name="arrow_forward" className="text-base" />
            </a>
          ) : null}
        </section>
      </main>

      <footer className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1600px] flex-col gap-2 px-5 py-8 text-xs text-white/40 md:flex-row md:items-center md:justify-between md:px-10">
          <p>© Ápice360 · Construção em LSF — LSF Connect</p>
          <p>
            Localizações aproximadas: nunca mostramos a morada de uma obra. Protótipo com obras, fotografias e sinal de
            câmara de demonstração.
          </p>
        </div>
      </footer>

      {obraEmDestaque ? (
        <ObraDetalhe
          obra={obraEmDestaque}
          onFechar={fechar}
          rotacao={
            rotacao !== null ? { duracaoMs: ROTACAO_MS, posicao: rotacao, total: ordenadas.length } : null
          }
        />
      ) : null}
    </div>
  );
}

/** O modo evento corre num ecrã sem ninguém ao lado: fica bloqueado e acordado. */
function BloqueioDoEcra() {
  useKioskLockdown({ keepFullscreen: false });
  return null;
}

function Relogio() {
  const [agora, setAgora] = useState<Date | null>(null);
  useEffect(() => {
    const id = setInterval(() => setAgora(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="hidden items-center gap-2 font-mono text-xs tabular-nums text-white/60 lg:flex">
      <Icon name="schedule" className="text-base" />
      {agora ? horaDeLisboa.format(agora) : "--:--:--"} · Lisboa
    </span>
  );
}

function Numero({ valor, rotulo, destaque = false }: { valor: number; rotulo: string; destaque?: boolean }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 md:p-5">
      <dd className="flex items-center gap-2 font-heading text-4xl font-extrabold tabular-nums md:text-5xl">
        {destaque ? <span className="lsfc-live-dot" /> : null}
        {valor}
      </dd>
      <dt className="mt-1 text-[11px] uppercase tracking-[0.16em] text-white/55 md:text-xs">{rotulo}</dt>
    </div>
  );
}

function Seccao({ titulo, subtitulo, children }: { titulo: string; subtitulo: string; children: React.ReactNode }) {
  return (
    <section className="py-8 md:py-10">
      <div className="mb-6 flex items-end justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h2 className="font-heading text-2xl font-extrabold tracking-tight md:text-3xl">{titulo}</h2>
          <p className="mt-1 text-sm text-white/55">{subtitulo}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function CartaoDaObra({
  obra,
  atraso,
  onAbrir,
  grande = false,
}: {
  obra: Obra;
  atraso: number;
  onAbrir: () => void;
  grande?: boolean;
}) {
  const concluida = obra.estado === "CONCLUIDA";
  return (
    <article className="lsfc-card group relative overflow-hidden rounded-2xl border border-white/10 bg-[#0c1015]">
      <div className={grande ? "relative aspect-video" : "relative aspect-[4/3]"}>
        <MediaDaObra obra={obra} atraso={atraso} />
        <SeloDaObra obra={obra} />
      </div>

      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className={grande ? "font-heading text-xl font-bold" : "font-heading text-lg font-bold"}>{obra.nome}</h3>
            <p className="mt-0.5 flex items-center gap-1 text-sm text-white/55">
              <Icon name="location_on" className="text-[15px] text-[#ff6a13]" />
              {obra.localidade} · {obra.tipologia} · {obra.areaM2} m²
            </p>
          </div>
          <Icon
            name="open_in_full"
            className="text-lg text-white/30 transition-colors group-hover:text-[#ff6a13]"
          />
        </div>

        {concluida ? (
          <p className="mt-4 text-sm text-white/60">
            Entregue em {formatarMes(obra.entrega)}
          </p>
        ) : (
          <div className="mt-4">
            <div className="mb-1.5 flex items-baseline justify-between text-sm">
              <span className="text-white/70">
                Fase {obra.faseAtual + 1}/{FASES_DA_OBRA.length} · {rotuloDaFase(obra.faseAtual)}
              </span>
              <span className="font-heading font-bold text-[#ff6a13]">{obra.progresso}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-[#ff6a13]" style={{ width: `${obra.progresso}%` }} />
            </div>
          </div>
        )}
      </div>

      {/* O cartão inteiro abre a ficha, sem pôr o texto dentro de um <button>. */}
      <button
        type="button"
        onClick={onAbrir}
        aria-label={`Ver a obra ${obra.nome} em ${obra.localidade}`}
        className="absolute inset-0 z-[2] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#ff6a13]"
      />
    </article>
  );
}
