import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/permissions";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminIcon as Icon } from "@/components/admin/AdminIcon";
import { LsfConnectObraForm } from "@/components/admin/LsfConnectObraForm";
import { getLsfConnectTextos, visivelPorOmissao } from "@/lib/lsf-connect.server";
import { updateLsfConnectObra } from "../../actions";

export default async function EditLsfConnectObraPage({ params }: { params: Promise<{ projectId: string }> }) {
  await requirePermission("lsf_connect", "edit");
  const { projectId } = await params;
  const [projeto, textos] = await Promise.all([
    prisma.portfolioProject.findUnique({
      where: { id: projectId },
      include: {
        translations: { where: { locale: "PT" } },
        lsfConnect: { include: { cameras: { orderBy: { order: "asc" } } } },
      },
    }),
    getLsfConnectTextos("PT"),
  ]);
  if (!projeto) notFound();

  const titulo = projeto.translations[0]?.title ?? projeto.slug;
  const lsf = projeto.lsfConnect;

  return (
    <div>
      <AdminPageHeader
        title={`LSF Connect · ${titulo}`}
        description={[projeto.locationLabel, projeto.isPublished ? null : "despublicado no portefólio — não aparece no portal"]
          .filter(Boolean)
          .join(" · ")}
      />
      <p className="mb-8 -mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <Link href={`/admin/portfolio/${projeto.id}/edit`} className="inline-flex items-center gap-1.5 font-bold text-primary hover:underline">
          <Icon name="edit" className="text-base" />
          Nome, descrição e fotografias (Portefólio)
        </Link>
        <a
          href={`/lsfconnect?obra=${encodeURIComponent(projeto.slug)}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 font-bold text-primary hover:underline"
        >
          <Icon name="open_in_new" className="text-base" />
          Ver no portal
        </a>
      </p>
      <LsfConnectObraForm
        fases={textos.fases}
        action={updateLsfConnectObra.bind(null, projeto.id)}
        obra={{
          isVisible: lsf ? lsf.isVisible : visivelPorOmissao(projeto.category),
          order: lsf?.order ?? 0,
          status: lsf?.status ?? "CONCLUIDA",
          currentPhase: lsf?.currentPhase ?? 0,
          progress: lsf?.progress ?? 100,
          startMonth: lsf?.startMonth ?? null,
          deliveryMonth: lsf?.deliveryMonth ?? null,
          areaM2: lsf?.areaM2 ?? null,
          cameras: lsf?.cameras ?? [],
        }}
      />
    </div>
  );
}
