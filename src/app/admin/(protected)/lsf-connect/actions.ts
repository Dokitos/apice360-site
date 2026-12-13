"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/permissions";
import { deCampoDeLisboa } from "@/lib/lsf-connect";
import { cameraUrlProblem } from "@/lib/lsf-connect-camera";
import { lsfConnectObraSchema, lsfConnectSettingsSchema } from "@/lib/validations/lsf-connect";

function revalidateLsfConnect() {
  revalidatePath("/admin/lsf-connect");
  revalidatePath("/lsfconnect");
  revalidatePath("/lsfconnect/estimativa");
}

export async function updateLsfConnectSettings(_prevState: string | undefined, formData: FormData) {
  await requirePermission("lsf_connect", "edit");
  const parsed = lsfConnectSettingsSchema.safeParse({
    eventAt: formData.get("eventAt"),
    announcedAt: formData.get("announcedAt") || undefined,
    showCountdown: formData.get("showCountdown") === "on",
    rotationSeconds: formData.get("rotationSeconds"),
    kioskIdleSeconds: formData.get("kioskIdleSeconds"),
    kioskWarningSeconds: formData.get("kioskWarningSeconds"),
    kioskShowLanguages: formData.get("kioskShowLanguages") === "on",
  });
  if (!parsed.success) return parsed.error.issues[0]?.message ?? "Dados inválidos.";

  const { eventAt: eventoTexto, announcedAt: anuncioTexto, ...resto } = parsed.data;
  const eventAt = deCampoDeLisboa(eventoTexto);
  if (!eventAt) return "A data e hora do evento não são válidas.";
  const announcedAt = anuncioTexto ? deCampoDeLisboa(anuncioTexto) : null;
  if (anuncioTexto && !announcedAt) return "A data do anúncio não é válida.";
  if (announcedAt && announcedAt >= eventAt) return "A data do anúncio tem de ser anterior à do evento.";

  const dados = { eventAt, announcedAt, ...resto };
  await prisma.lsfConnectSettings.upsert({
    where: { id: "default" },
    update: dados,
    create: { id: "default", ...dados },
  });

  revalidateLsfConnect();
  redirect("/admin/lsf-connect?saved=1");
}

function lerCamaras(formData: FormData): unknown {
  const bruto = formData.get("cameras");
  if (typeof bruto !== "string" || !bruto.trim()) return [];
  try {
    return JSON.parse(bruto);
  } catch {
    return null;
  }
}

export async function updateLsfConnectObra(projectId: string, _prevState: string | undefined, formData: FormData) {
  await requirePermission("lsf_connect", "edit");

  const projeto = await prisma.portfolioProject.findUnique({ where: { id: projectId }, select: { id: true } });
  if (!projeto) return "Este projeto já não existe no portefólio.";

  const camarasBrutas = lerCamaras(formData);
  if (camarasBrutas === null) return "Não foi possível ler a lista de câmaras. Recarrega a página e tenta de novo.";

  const area = formData.get("areaM2");
  const parsed = lsfConnectObraSchema.safeParse({
    isVisible: formData.get("isVisible") === "on",
    order: formData.get("order") || 0,
    status: formData.get("status"),
    currentPhase: formData.get("currentPhase") || 0,
    progress: formData.get("progress") || 0,
    startMonth: formData.get("startMonth") || undefined,
    deliveryMonth: formData.get("deliveryMonth") || undefined,
    areaM2: typeof area === "string" && area.trim() ? area : undefined,
    cameras: camarasBrutas,
  });
  if (!parsed.success) return parsed.error.issues[0]?.message ?? "Dados inválidos.";

  const { cameras, startMonth, deliveryMonth, areaM2, ...dados } = parsed.data;
  for (const [i, camara] of cameras.entries()) {
    const problema = cameraUrlProblem(camara.url);
    if (problema) return `Câmara ${i + 1}${camara.name ? ` (${camara.name})` : ""}: ${problema}`;
  }

  const campos = {
    ...dados,
    // Concluída é sempre 100%.
    progress: dados.status === "CONCLUIDA" ? 100 : dados.progress,
    startMonth: startMonth || null,
    deliveryMonth: deliveryMonth || null,
    areaM2: areaM2 ?? null,
  };

  const obra = await prisma.lsfConnectObra.upsert({
    where: { projectId },
    update: campos,
    create: { projectId, ...campos },
    select: { id: true },
  });
  // As câmaras são substituídas de uma vez: a lista do formulário é a verdade.
  await prisma.$transaction([
    prisma.lsfConnectCamera.deleteMany({ where: { obraId: obra.id } }),
    prisma.lsfConnectCamera.createMany({
      data: cameras.map((c, order) => ({
        obraId: obra.id,
        name: c.name,
        url: c.url.trim(),
        type: c.type,
        isOnline: c.isOnline,
        order,
      })),
    }),
  ]);

  revalidateLsfConnect();
  redirect("/admin/lsf-connect?saved=1");
}
