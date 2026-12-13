import { NextResponse } from "next/server";
import { getLsfConnectConfig } from "@/lib/lsf-connect.server";

/**
 * A hora oficial do LSF Connect. Os ecrãs e tablets do evento perguntam aqui
 * que horas são, em vez de confiarem no próprio relógio — é assim que todos
 * abrem no mesmo segundo.
 */
export async function GET() {
  const config = await getLsfConnectConfig();
  return NextResponse.json(
    { agora: Date.now(), abertura: config.eventoEm },
    { headers: { "Cache-Control": "no-store" } },
  );
}
