import { NextResponse } from "next/server";
import { lsfConnectEventAt } from "@/lib/lsf-connect";

/**
 * A hora oficial do LSF Connect. Os ecrãs e tablets do evento perguntam aqui
 * que horas são, em vez de confiarem no próprio relógio — é assim que todos
 * abrem no mesmo segundo.
 */
export function GET() {
  return NextResponse.json(
    { agora: Date.now(), abertura: lsfConnectEventAt() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
