"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

type QrCodeProps = {
  /** O texto a codificar — normalmente um URL. */
  value: string;
  className?: string;
  /** Cor dos módulos, em hex. */
  dark?: string;
  /** Cor do fundo, em hex. "#0000" deixa-o transparente. */
  light?: string;
  /** Rótulo para leitores de ecrã. */
  label?: string;
};

/**
 * Código QR desenhado em SVG no browser.
 *
 * A biblioteca só é descarregada quando há um código para mostrar: nenhuma
 * página paga por ela à partida. O SVG sai da própria biblioteca a partir do
 * texto que lhe damos, por isso é seguro injetá-lo tal como vem.
 */
export function QrCode({ value, className, dark = "#0f0f0f", light = "#ffffff", label }: QrCodeProps) {
  const [svg, setSvg] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;
    import("qrcode")
      .then(({ toString }) =>
        toString(value, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark, light } }),
      )
      .then((markup) => {
        if (!cancelado) setSvg(markup);
      })
      .catch(() => {
        if (!cancelado) setSvg(null);
      });
    return () => {
      cancelado = true;
    };
  }, [value, dark, light]);

  return (
    <div
      role="img"
      aria-label={label}
      className={cn("aspect-square [&>svg]:block [&>svg]:h-full [&>svg]:w-full", className)}
      dangerouslySetInnerHTML={svg ? { __html: svg } : undefined}
    />
  );
}
