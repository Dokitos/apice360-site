"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "@/components/ui/Icon";
import { QrCode } from "@/components/ui/QrCode";
import type { Obra } from "@/lib/lsf-connect";
import { MediaDaObra, SeloDaObra } from "./ObraMedia";
import { useLsfConnect } from "./contexto";

type ObraDetalheProps = {
  obra: Obra;
  onFechar: () => void;
  /** Modo evento: sem botão de fechar, com a barra do tempo até à obra seguinte. */
  rotacao?: { duracaoMs: number; posicao: number; total: number } | null;
};

/**
 * A ficha de uma obra: câmara (com separadores, se houver mais do que uma) ou
 * fotografias em grande, dados, fases, galeria e um QR para continuar a
 * acompanhar no telemóvel.
 */
export function ObraDetalhe({ obra, onFechar, rotacao = null }: ObraDetalheProps) {
  const { t, fases, formatarMes } = useLsfConnect();
  // O QR aponta para o domínio onde a página está aberta.
  const origem = useSyncExternalStore(
    semSubscricao,
    () => window.location.origin,
    () => "",
  );
  const [camaraEscolhida, setCamaraEscolhida] = useState(0);
  const camara = obra.camaras[camaraEscolhida] ?? obra.camaras[0] ?? null;

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onFechar();
    }
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onFechar]);

  const concluida = obra.estado === "CONCLUIDA";
  const linkDaObra = origem ? `${origem}/lsfconnect?obra=${encodeURIComponent(obra.slug)}` : "";
  const candidatos: ({ rotulo: string; valor: string } | null)[] = [
    obra.areaM2 ? { rotulo: t.area, valor: `${obra.areaM2} m²` } : null,
    obra.inicio ? { rotulo: t.start, valor: formatarMes(obra.inicio) } : null,
    obra.entrega ? { rotulo: concluida ? t.delivered : t.expectedDelivery, valor: formatarMes(obra.entrega) } : null,
  ];
  const dados = candidatos.filter((d): d is { rotulo: string; valor: string } => d !== null);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={obra.localidade ? `${obra.nome} — ${obra.localidade}` : obra.nome}
      className="fixed inset-0 z-50 flex items-stretch justify-center bg-black/85 backdrop-blur-md md:items-center md:p-6"
      onClick={onFechar}
    >
      <div
        key={obra.id}
        className="lsfc-fade-in relative flex max-h-full w-full max-w-7xl flex-col overflow-y-auto border border-white/10 bg-[#0a0d11] md:rounded-2xl"
        onClick={(e) => {
          if (!rotacao) e.stopPropagation();
        }}
      >
        {rotacao ? (
          <div className="absolute inset-x-0 top-0 z-10 h-1 bg-white/10">
            <div
              key={`${obra.id}-${rotacao.posicao}`}
              className="lsfc-rotation-bar h-full bg-[#ff6a13]"
              style={{ ["--lsfc-rotation-ms" as string]: `${rotacao.duracaoMs}ms` }}
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={onFechar}
            aria-label={t.close}
            className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur transition-colors hover:bg-[#ff6a13]"
          >
            <Icon name="close" />
          </button>
        )}

        <div className="grid gap-0 lg:grid-cols-[1.65fr_1fr]">
          <div className="flex flex-col">
            <div className="relative aspect-video w-full lg:aspect-auto lg:min-h-[560px] lg:flex-1">
              <MediaDaObra obra={obra} camara={camara} grande />
              <SeloDaObra obra={obra} aMostrarCamara={Boolean(camara)} />
            </div>
            {obra.camaras.length > 1 ? (
              <div className="flex flex-wrap gap-2 border-t border-white/10 bg-black/40 p-3" role="tablist" aria-label={t.cameras}>
                {obra.camaras.map((c, i) => (
                  <button
                    key={c.id}
                    type="button"
                    role="tab"
                    aria-selected={c.id === camara?.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setCamaraEscolhida(i);
                    }}
                    className={cn(
                      "flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold tracking-wider !normal-case transition-colors",
                      c.id === camara?.id
                        ? "border-[#ff6a13] bg-[#ff6a13]/15 text-white"
                        : "border-white/15 text-white/70 hover:border-white/40",
                    )}
                  >
                    <Icon name="videocam" className="text-sm" />
                    {c.nome || `${t.cameras} ${i + 1}`}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="flex flex-col gap-6 p-6 md:p-8">
            <div>
              {obra.localidade ? (
                <p className="flex items-center gap-1.5 text-sm text-white/60">
                  <Icon name="location_on" className="text-base text-[#ff6a13]" />
                  {obra.localidade} · {t.approxLocation}
                </p>
              ) : null}
              <h2 className="mt-2 font-heading text-3xl font-extrabold tracking-tight md:text-4xl">{obra.nome}</h2>
              {obra.resumo ? <p className="mt-3 line-clamp-4 text-sm leading-relaxed text-white/65">{obra.resumo}</p> : null}
              {dados.length > 0 ? (
                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  {dados.map((d) => (
                    <Dado key={d.rotulo} rotulo={d.rotulo} valor={d.valor} />
                  ))}
                </dl>
              ) : null}
            </div>

            <div>
              <div className="mb-2 flex items-baseline justify-between">
                <span className="text-sm text-white/60">{concluida ? t.workCompleted : fases[obra.faseAtual]}</span>
                <span className="font-heading text-2xl font-bold text-[#ff6a13]">{obra.progresso}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-[#ff6a13]" style={{ width: `${obra.progresso}%` }} />
              </div>
            </div>

            <ol className="space-y-0">
              {fases.map((fase, i) => {
                const feita = concluida || i < obra.faseAtual;
                const atual = !concluida && i === obra.faseAtual;
                return (
                  <li key={`${fase}-${i}`} className="relative flex items-center gap-3 py-1.5">
                    {i < fases.length - 1 ? (
                      <span
                        className={cn(
                          "absolute left-[11px] top-[26px] h-[calc(100%-14px)] w-px",
                          feita ? "bg-[#ff6a13]/70" : "bg-white/15",
                        )}
                      />
                    ) : null}
                    <span
                      className={cn(
                        "relative z-[1] flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[13px]",
                        feita && "border-[#ff6a13] bg-[#ff6a13] text-white",
                        atual && "border-[#ff6a13] bg-[#ff6a13]/15 text-[#ff6a13]",
                        !feita && !atual && "border-white/20 text-white/30",
                      )}
                    >
                      {feita ? <Icon name="check" className="text-[15px]" /> : atual ? <span className="lsfc-live-dot !bg-[#ff6a13]" /> : null}
                    </span>
                    <span className={cn("text-sm", atual ? "font-bold text-white" : feita ? "text-white/80" : "text-white/35")}>
                      {fase}
                      {atual ? <span className="ml-2 text-xs font-normal text-[#ff6a13]">{t.inProgress}</span> : null}
                    </span>
                  </li>
                );
              })}
            </ol>

            {linkDaObra ? (
              <div className="mt-auto flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <QrCode value={linkDaObra} label={t.qrLabel} className="w-24 shrink-0 rounded-md bg-white p-1.5" />
                <p className="text-sm leading-relaxed text-white/70">
                  <span className="block font-semibold text-white">{t.qrTitle}</span>
                  {t.qrBody}
                </p>
              </div>
            ) : null}
          </div>
        </div>

        {/* No modo evento, a ficha tem de caber num ecrã sem ninguém a fazer scroll. */}
        {obra.fotos.length > 1 && !rotacao ? (
          <div className="border-t border-white/10 p-6 md:p-8">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-white/50">{t.gallery}</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {obra.fotos.slice(0, 15).map((f, i) => (
                <figure key={f.src + i} className="overflow-hidden rounded-lg border border-white/10">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={f.src} alt={f.alt} className="aspect-[4/3] w-full object-cover" loading="lazy" />
                </figure>
              ))}
            </div>
          </div>
        ) : null}

        {rotacao ? (
          <p className="pb-5 text-center font-mono text-[10px] uppercase tracking-[0.25em] text-white/35">
            {t.eventFooter(rotacao.posicao + 1, rotacao.total)}
          </p>
        ) : null}
      </div>
    </div>
  );
}

function semSubscricao() {
  return () => {};
}

function Dado({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2">
      <dt className="text-[11px] uppercase tracking-[0.14em] text-white/45">{rotulo}</dt>
      <dd className="mt-0.5 font-semibold text-white">{valor}</dd>
    </div>
  );
}
