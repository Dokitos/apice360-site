import Link from "next/link";
import type { ReactNode } from "react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/permissions";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { DataTable } from "@/components/admin/DataTable";
import { Card } from "@/components/ui/Card";
import { AdminIcon as Icon } from "@/components/admin/AdminIcon";
import { LsfConnectSettingsForm } from "@/components/admin/LsfConnectSettingsForm";
import { paraCampoDeLisboa } from "@/lib/lsf-connect";
import { getLsfConnectConfig, getLsfConnectTextos, visivelPorOmissao } from "@/lib/lsf-connect.server";
import { updateLsfConnectSettings } from "./actions";

export default async function LsfConnectAdminPage() {
  await requirePermission("lsf_connect", "view");
  const [config, linha, textos, projetos] = await Promise.all([
    getLsfConnectConfig(),
    prisma.lsfConnectSettings.findUnique({ where: { id: "default" }, select: { announcedAt: true } }),
    getLsfConnectTextos("PT"),
    prisma.portfolioProject.findMany({
      orderBy: { order: "asc" },
      include: {
        translations: { where: { locale: "PT" } },
        lsfConnect: { include: { cameras: { select: { isOnline: true } } } },
      },
    }),
  ]);

  const linhas = projetos
    .map((p, indice) => ({ p, indice }))
    .sort((a, b) => (a.p.lsfConnect?.order ?? 0) - (b.p.lsfConnect?.order ?? 0) || a.indice - b.indice)
    .map(({ p }) => {
      const lsf = p.lsfConnect;
      return {
        id: p.id,
        slug: p.slug,
        titulo: p.translations[0]?.title ?? p.slug,
        categoria: p.category,
        localidade: p.locationLabel,
        publicado: p.isPublished,
        visivel: lsf ? lsf.isVisible : visivelPorOmissao(p.category),
        configurada: Boolean(lsf),
        emExecucao: lsf?.status === "EM_EXECUCAO",
        fase: lsf?.currentPhase ?? 0,
        progresso: lsf?.progress ?? 100,
        camarasLigadas: lsf?.cameras.filter((c) => c.isOnline).length ?? 0,
        camaras: lsf?.cameras.length ?? 0,
      };
    });
  const noPortal = linhas.filter((l) => l.visivel && l.publicado).length;

  return (
    <div className="space-y-10">
      <AdminPageHeader
        title="LSF Connect (/lsfconnect)"
        description="O portal das obras do evento, com contagem e abertura, e os tablets de estimativa. As obras são as do portefólio: aqui define-se o estado, a fase e as câmaras de cada uma."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Atalho
          icon="dashboard_customize"
          titulo="Textos e imagens"
          texto="Contagem, abertura, hero (com a imagem da casa), secções, fases da obra e ecrã dos tablets."
          href="/admin/page-sections/LSF_CONNECT"
          acao="Editar secções"
        />
        <Atalho
          icon="search"
          titulo="SEO"
          texto="Título e descrição da página (fica fora do Google até haver domínio)."
          href="/admin/seo/LSF_CONNECT"
          acao="Editar SEO"
        />
        <Atalho
          icon="tablet"
          titulo="Simulador dos tablets"
          texto="Os preços por m² e as perguntas são os mesmos da landing page."
          href="/admin/landing-page"
          acao="Editar simulador"
        />
        <Card className="flex flex-col gap-3 p-6">
          <Icon name="open_in_new" className="text-2xl text-primary" />
          <div>
            <h3 className="font-heading text-base font-bold">Ver as páginas</h3>
            <p className="mt-1 text-sm text-on-surface-variant">Abrem num separador novo.</p>
          </div>
          <div className="mt-auto flex flex-col gap-1.5">
            <LinkExterno href="/lsfconnect">Contagem / portal</LinkExterno>
            <LinkExterno href="/lsfconnect?portal=1">Portal das obras</LinkExterno>
            <LinkExterno href="/lsfconnect?demo=1">Demo da abertura</LinkExterno>
            <LinkExterno href="/lsfconnect/estimativa">Tablet de estimativa</LinkExterno>
          </div>
        </Card>
      </div>

      <Card variant="plain" className="rounded-xl p-6 md:p-8">
        <h2 className="mb-6 font-heading text-headline-md">Definições</h2>
        <LsfConnectSettingsForm
          action={updateLsfConnectSettings}
          eventAt={paraCampoDeLisboa(new Date(config.eventoEm))}
          announcedAt={linha?.announcedAt ? paraCampoDeLisboa(linha.announcedAt) : ""}
          showCountdown={config.mostrarContagem}
          rotationSeconds={config.rotacaoSegundos}
          kioskIdleSeconds={config.quiosqueInatividadeSegundos}
          kioskWarningSeconds={config.quiosqueAvisoSegundos}
          kioskShowLanguages={config.quiosqueMostrarIdiomas}
        />
      </Card>

      <div>
        <div className="mb-4">
          <h2 className="font-heading text-headline-md">Obras</h2>
          <p className="mt-1 text-sm text-on-surface-variant">
            {noPortal} {noPortal === 1 ? "obra aparece" : "obras aparecem"} no portal. Os projetos de LSF entram
            sozinhos como concluídos; as remodelações só se forem ligadas aqui. Para acrescentar uma obra nova,
            cria-a primeiro no{" "}
            <Link href="/admin/portfolio" className="font-bold text-primary hover:underline">
              Portefólio
            </Link>
            .
          </p>
        </div>
        <DataTable
          rows={linhas}
          getRowId={(l) => l.id}
          emptyMessage="Ainda não há projetos no portefólio."
          columns={[
            {
              header: "Obra",
              render: (l) => (
                <div>
                  <span className="font-bold">{l.titulo}</span>
                  <span className="block text-xs text-on-surface-variant">
                    {[l.localidade, l.categoria === "LSF" ? "LSF" : "Remodelação"].filter(Boolean).join(" · ")}
                  </span>
                </div>
              ),
            },
            {
              header: "No portal",
              render: (l) =>
                !l.publicado ? (
                  <span className="text-on-surface-variant" title="Despublicado no portefólio">
                    Não (despublicado)
                  </span>
                ) : l.visivel ? (
                  <span className="font-bold text-primary">Sim</span>
                ) : (
                  <span className="text-on-surface-variant">Não</span>
                ),
            },
            {
              header: "Estado",
              render: (l) =>
                l.emExecucao ? (
                  <span>
                    Em execução · {l.progresso}%
                    <span className="block text-xs text-on-surface-variant">
                      {textos.fases[l.fase] ?? `Fase ${l.fase + 1}`}
                    </span>
                  </span>
                ) : (
                  <span className="text-on-surface-variant">Concluída{l.configurada ? "" : " (por omissão)"}</span>
                ),
            },
            {
              header: "Câmaras",
              render: (l) =>
                l.camaras === 0 ? (
                  <span className="text-on-surface-variant">—</span>
                ) : (
                  <span className="flex items-center gap-1.5">
                    <Icon name="videocam" className="text-base text-primary" />
                    {l.camarasLigadas}/{l.camaras} ligadas
                  </span>
                ),
            },
          ]}
          renderActions={(l) => (
            <div className="flex items-center justify-end gap-2">
              <Link
                href={`/admin/lsf-connect/obras/${l.id}`}
                aria-label={`Editar ${l.titulo} no LSF Connect`}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-primary/10 hover:text-primary"
              >
                <Icon name="edit" className="text-lg" />
              </Link>
            </div>
          )}
        />
      </div>
    </div>
  );
}

function Atalho({ icon, titulo, texto, href, acao }: { icon: string; titulo: string; texto: string; href: string; acao: string }) {
  return (
    <Card className="flex flex-col gap-3 p-6">
      <Icon name={icon} className="text-2xl text-primary" />
      <div>
        <h3 className="font-heading text-base font-bold">{titulo}</h3>
        <p className="mt-1 text-sm text-on-surface-variant">{texto}</p>
      </div>
      <Link
        href={href}
        className="mt-auto inline-flex w-fit items-center gap-2 text-sm font-bold uppercase text-primary hover:underline"
      >
        {acao}
        <Icon name="arrow_forward" className="text-base" />
      </Link>
    </Card>
  );
}

function LinkExterno({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex w-fit items-center gap-1.5 text-sm font-bold text-primary hover:underline"
    >
      {children}
      <Icon name="open_in_new" className="text-sm" />
    </a>
  );
}
