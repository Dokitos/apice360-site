"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "@/components/ui/Icon";
import { rotuloDaFase, type Obra } from "@/lib/lsf-connect";

const horaDeLisboa = new Intl.DateTimeFormat("pt-PT", {
  timeZone: "Europe/Lisbon",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});
const dataDeLisboa = new Intl.DateTimeFormat("pt-PT", {
  timeZone: "Europe/Lisbon",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

function useRelogio(): Date | null {
  const [agora, setAgora] = useState<Date | null>(null);
  useEffect(() => {
    // O primeiro valor também entra pelo intervalo, para o servidor e o
    // browser desenharem o mesmo HTML.
    const id = setInterval(() => setAgora(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return agora;
}

/**
 * A câmara de uma obra. No protótipo o "sinal" é um timelapse; em produção
 * será o stream da câmara (HLS/WebRTC via MediaMTX ou go2rtc, ou o embed da
 * plataforma cloud). O selo "Sinal de demonstração" deixa isso claro a quem
 * estiver a ver.
 */
export function CamaraAoVivo({ obra, grande = false }: { obra: Obra; grande?: boolean }) {
  const agora = useRelogio();

  return (
    <div className="absolute inset-0 overflow-hidden bg-black">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={obra.camara.stream}
        alt={`Câmara da obra ${obra.nome} — ${obra.localidade}`}
        className={cn("h-full w-full object-cover", obra.camara.espelhar && "-scale-x-100")}
      />
      <div className="lsfc-scanlines pointer-events-none absolute inset-0" />

      <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3 md:p-4">
        <span className="flex items-center gap-2 rounded-full bg-black/65 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-white backdrop-blur">
          <span className="lsfc-live-dot" />
          Ao vivo
        </span>
        <span className="rounded bg-black/55 px-2 py-1 font-mono text-[10px] uppercase tracking-widest text-white/85 backdrop-blur">
          {obra.camara.nome}
        </span>
      </div>

      <div
        className={cn(
          "absolute bottom-0 left-0 flex items-center gap-2 p-3 font-mono uppercase tracking-widest text-white/85 md:p-4",
          grande ? "text-xs" : "text-[10px]",
        )}
      >
        <span className="h-2 w-2 rounded-full bg-[#ff3b3b]" />
        REC {agora ? `${dataDeLisboa.format(agora)} ${horaDeLisboa.format(agora)}` : "--/--/---- --:--:--"}
      </div>
      <span className="absolute bottom-3 right-3 rounded bg-white/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest text-white/60 backdrop-blur md:bottom-4 md:right-4">
        Sinal de demonstração
      </span>
    </div>
  );
}

type SlideshowProps = {
  obra: Obra;
  /** Atraso do arranque, para os cartões não mudarem de foto todos ao mesmo tempo. */
  atraso?: number;
  intervalo?: number;
  legendas?: boolean;
};

/**
 * Fotos da obra por fase, com zoom lento, legenda da fase e pontos. É o que
 * um cartão mostra quando a câmara está offline — e sempre, numa obra
 * concluída.
 */
export function SlideshowDaObra({ obra, atraso = 0, intervalo = 5500, legendas = true }: SlideshowProps) {
  const [ativa, setAtiva] = useState(0);
  const total = obra.fotos.length;

  useEffect(() => {
    if (total < 2) return;
    let intervaloId: ReturnType<typeof setInterval> | undefined;
    const arranque = setTimeout(() => {
      setAtiva((i) => (i + 1) % total);
      intervaloId = setInterval(() => setAtiva((i) => (i + 1) % total), intervalo);
    }, intervalo + atraso);
    return () => {
      clearTimeout(arranque);
      if (intervaloId) clearInterval(intervaloId);
    };
  }, [total, intervalo, atraso]);

  const foto = obra.fotos[ativa];
  const legenda = obra.estado === "CONCLUIDA" ? "Obra concluída" : foto ? rotuloDaFase(foto.fase) : "";

  return (
    <div
      className="absolute inset-0 overflow-hidden bg-[#0c1015]"
      style={{ ["--lsfc-slide-ms" as string]: `${intervalo + 1200}ms` }}
    >
      {obra.fotos.map((f, i) => (
        <div key={f.src + i} className="lsfc-slide" data-active={i === ativa}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={f.src} alt={`${obra.nome} — ${rotuloDaFase(f.fase)}`} loading={i === 0 ? "eager" : "lazy"} />
        </div>
      ))}

      {legendas && legenda ? (
        <span
          key={ativa}
          className="lsfc-fade-in absolute bottom-3 left-3 flex items-center gap-1.5 rounded bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur md:bottom-4 md:left-4"
        >
          <Icon name={obra.estado === "CONCLUIDA" ? "home" : "construction"} className="text-sm text-[#ff6a13]" />
          {legenda}
        </span>
      ) : null}

      {total > 1 ? (
        <div className="absolute bottom-4 right-3 flex gap-1.5 md:right-4">
          {obra.fotos.map((f, i) => (
            <span
              key={f.src + i}
              className={cn(
                "h-1.5 rounded-full transition-all duration-500",
                i === ativa ? "w-5 bg-[#ff6a13]" : "w-1.5 bg-white/45",
              )}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** O que o cartão de uma obra mostra: a câmara se estiver ligada, senão as fotos. */
export function MediaDaObra({ obra, atraso, grande }: { obra: Obra; atraso?: number; grande?: boolean }) {
  if (obra.camara.estado === "AO_VIVO" && obra.camara.stream) return <CamaraAoVivo obra={obra} grande={grande} />;
  return <SlideshowDaObra obra={obra} atraso={atraso} />;
}

/** Selo do estado da obra, no canto do cartão. */
export function SeloDaObra({ obra }: { obra: Obra }) {
  if (obra.camara.estado === "AO_VIVO") return null; // a câmara já traz o seu
  if (obra.estado === "CONCLUIDA") {
    return (
      <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-emerald-500/90 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-white md:left-4 md:top-4">
        <Icon name="check_circle" className="text-sm" />
        Concluída
      </span>
    );
  }
  return (
    <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-black/65 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-white/90 backdrop-blur md:left-4 md:top-4">
      <Icon name="videocam_off" className="text-sm text-white/60" />
      Câmara offline · fotos da obra
    </span>
  );
}
