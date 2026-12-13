"use client";

import { useEffect, useRef, useState, useTransition, type RefObject } from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { toast } from "sonner";
import { AdminIcon as Icon } from "@/components/admin/AdminIcon";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { PageSectionForm } from "@/components/admin/PageSectionForm";
import { PageSectionItemForm } from "@/components/admin/PageSectionItemForm";
import { cn } from "@/lib/cn";
import type { SiteLocale } from "@/lib/locale";

type FormAction = (prevState: string | undefined, formData: FormData) => Promise<string | undefined>;

type ItemData = {
  id: string;
  iconName: string | null;
  imageUrl: string | null;
  numberLabel: string | null;
  ctaKey: string | null;
  order: number;
  translations: { locale: SiteLocale; isAutoTranslated: boolean; title: string; body: string | null }[];
  updateAction: FormAction;
  deleteAction: () => Promise<void>;
};

type SectionData = {
  id: string;
  key: string;
  layout: string;
  imageUrl: string | null;
  iconName: string | null;
  ctaKey: string | null;
  order: number;
  isActive: boolean;
  translations: {
    locale: SiteLocale;
    isAutoTranslated: boolean;
    eyebrow: string | null;
    heading: string | null;
    subheading: string | null;
    body: string | null;
    ctaLabel: string | null;
  }[];
  items: ItemData[];
  updateAction: FormAction;
  deleteAction: () => Promise<void>;
  createItemAction: FormAction;
  reorderItemsAction: (orderedIds: string[]) => Promise<void>;
  /** Que campos esta secção usa no site, quando a página tem desenho próprio. */
  help?: string | null;
};

type CtaOption = { key: string; label: string };

type SectionsEditorProps = {
  sections: SectionData[];
  ctas: CtaOption[];
  createSectionAction: FormAction;
  reorderSectionsAction: (orderedIds: string[]) => Promise<void>;
  initialOpenId?: string | null;
};

export function SectionsEditor({
  sections,
  ctas,
  createSectionAction,
  reorderSectionsAction,
  initialOpenId,
}: SectionsEditorProps) {
  const [order, setOrder] = useState(sections.map((s) => s.id));
  const [openId, setOpenId] = useState<string | null>(initialOpenId ?? null);
  const [isCreating, setIsCreating] = useState(false);
  const [, startReorder] = useTransition();
  const router = useRouter();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const byId = new Map(sections.map((s) => [s.id, s]));
  const orderedSections = order.map((id) => byId.get(id)).filter((s): s is SectionData => Boolean(s));

  // Desativar todas as secções deixa a página em branco no site. O site não
  // tem como avisar, e a lista só mostrava "Inativo" ao lado de cada linha —
  // ninguém liga as duas coisas a olhar para uma página vazia.
  const todasInativas = sections.length > 0 && sections.every((s) => !s.isActive);

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setOrder((current) => {
      const oldIndex = current.indexOf(String(active.id));
      const newIndex = current.indexOf(String(over.id));
      const next = arrayMove(current, oldIndex, newIndex);
      startReorder(async () => {
        try {
          await reorderSectionsAction(next);
          router.refresh();
        } catch {
          toast.error("Não foi possível reordenar. Tenta novamente.");
        }
      });
      return next;
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-on-surface-variant">Arrasta pelo ícone para reordenar. Clica numa secção para editar.</p>
        <button
          type="button"
          onClick={() => {
            setIsCreating((v) => !v);
            setOpenId(null);
          }}
          className="flex shrink-0 items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-bold uppercase text-on-primary transition-transform hover:scale-105"
        >
          <Icon name={isCreating ? "close" : "add"} />
          {isCreating ? "Cancelar" : "Nova Secção"}
        </button>
      </div>

      {todasInativas ? (
        <div className="flex items-start gap-3 rounded-lg border border-primary/40 bg-primary/5 p-4">
          <Icon name="warning" className="shrink-0 text-primary" />
          <p className="text-sm text-on-surface">
            Todas as secções desta página estão inativas, por isso a página aparece vazia no site. Abre uma
            secção e liga <strong>Ativo (visível no site)</strong> para a mostrar de novo.
          </p>
        </div>
      ) : null}

      {isCreating ? (
        <div className="rounded-lg border border-outline-variant/20 bg-surface-container-low p-6">
          <h3 className="mb-4 font-heading text-headline-sm">Nova Secção</h3>
          <PageSectionForm ctas={ctas} action={createSectionAction} />
        </div>
      ) : null}

      {orderedSections.length === 0 && !isCreating ? (
        <div className="rounded-lg border border-outline-variant/20 bg-surface-container-low p-10 text-center text-on-surface-variant">
          Ainda não há secções configuradas para esta página.
        </div>
      ) : null}

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={order} strategy={verticalListSortingStrategy}>
          <div className="space-y-3">
            {orderedSections.map((section) => (
              <SectionRow
                key={section.id}
                section={section}
                ctas={ctas}
                isOpen={openId === section.id}
                onToggle={() =>
                  setOpenId((current) => {
                    setIsCreating(false);
                    return current === section.id ? null : section.id;
                  })
                }
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}

function SectionRow({
  section,
  ctas,
  isOpen,
  onToggle,
}: {
  section: SectionData;
  ctas: CtaOption[];
  isOpen: boolean;
  onToggle: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: section.id });
  const style = { transform: CSS.Transform.toString(transform), transition };
  const pt = section.translations.find((t) => t.locale === "PT");
  const formContainerRef = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "rounded-lg border border-outline-variant/20 bg-surface-container-lowest",
        isDragging && "opacity-60 shadow-lg",
      )}
    >
      <div className="flex items-center gap-2 p-3">
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label="Arrastar para reordenar"
          className="flex h-8 w-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container-low active:cursor-grabbing"
        >
          <Icon name="drag_indicator" />
        </button>
        <button type="button" onClick={onToggle} className="flex flex-1 items-center gap-3 overflow-hidden py-1 text-left">
          <code className="shrink-0 rounded bg-surface-container px-2 py-1 text-xs text-on-surface-variant">{section.key}</code>
          <span className="truncate font-medium">{pt?.heading || pt?.eyebrow || "(sem título)"}</span>
          <span className="hidden shrink-0 rounded bg-surface-container px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-on-surface-variant sm:inline-block">
            {section.layout}
          </span>
          <span className={cn("ml-auto shrink-0 text-xs", section.isActive ? "text-primary" : "text-on-surface-variant")}>
            {section.isActive ? "Ativo" : "Inativo"}
          </span>
          <Icon name={isOpen ? "expand_less" : "expand_more"} className="shrink-0" />
        </button>
        <DeleteButton action={section.deleteAction} />
      </div>
      {isOpen ? (
        <div className="border-t border-outline-variant/20 p-6">
          {section.help ? (
            <p className="mb-6 flex items-start gap-2 rounded-lg bg-primary/5 p-4 text-sm text-on-surface">
              <Icon name="help" className="mt-0.5 shrink-0 text-base text-primary" />
              {section.help}
            </p>
          ) : null}
          <div className="grid grid-cols-1 gap-8 xl:grid-cols-2">
            <div ref={formContainerRef}>
              <PageSectionForm section={section} ctas={ctas} action={section.updateAction} />
            </div>
            <SectionPreview sectionId={section.id} containerRef={formContainerRef} />
          </div>
          <div className="mt-10 border-t border-outline-variant/20 pt-8">
            <ItemsEditor section={section} ctas={ctas} />
          </div>
        </div>
      ) : null}
    </div>
  );
}

// Maps the section form's field names to the query params the preview route
// reads. Only plain, uncontrolled inputs are tracked here — icon (a
// click-to-pick component) and body (the TipTap rich text editor) keep their
// value in a React-controlled hidden input that never fires a native
// input/change event, so they can't be picked up by this delegated listener.
// Those two fall back to the section's last-saved content in the preview.
const PREVIEW_FIELD_MAP: Record<string, string> = {
  layout: "layout",
  imageUrl: "imageUrl",
  ctaKey: "ctaKey",
  eyebrowPt: "eyebrow",
  headingPt: "heading",
  subheadingPt: "subheading",
};

// A pré-visualização ocupa meia coluna do painel, uns 400px — largura a que
// qualquer montagem de duas colunas colapsa para uma. Quem escolhesse "imagem
// à esquerda" via a imagem por cima do texto e não tinha como saber que no
// site ia ficar ao lado. A página é desenhada à largura de um ecrã e depois
// reduzida à escala, como uma miniatura.
const LARGURA_ECRA = 1280;
const ALTURA_CAIXA = 520;

function SectionPreview({
  sectionId,
  containerRef,
}: {
  sectionId: string;
  containerRef: RefObject<HTMLDivElement | null>;
}) {
  const [src, setSrc] = useState(`/admin/preview/section/${sectionId}`);
  const [escala, setEscala] = useState(1);
  const caixaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const caixa = caixaRef.current;
    if (!caixa) return;
    const observer = new ResizeObserver(([entrada]) => {
      setEscala(Math.min(1, entrada.contentRect.width / LARGURA_ECRA));
    });
    observer.observe(caixa);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let timeout: ReturnType<typeof setTimeout> | undefined;

    function update() {
      const form = container?.querySelector("form");
      if (!(form instanceof HTMLFormElement)) return;
      const data = new FormData(form);
      const params = new URLSearchParams();
      for (const [field, param] of Object.entries(PREVIEW_FIELD_MAP)) {
        const value = data.get(field);
        if (typeof value === "string") params.set(param, value);
      }
      setSrc(`/admin/preview/section/${sectionId}?${params.toString()}`);
    }

    function scheduleUpdate() {
      if (timeout) clearTimeout(timeout);
      timeout = setTimeout(update, 500);
    }

    container.addEventListener("input", scheduleUpdate);
    container.addEventListener("change", scheduleUpdate);
    update();

    return () => {
      container.removeEventListener("input", scheduleUpdate);
      container.removeEventListener("change", scheduleUpdate);
      if (timeout) clearTimeout(timeout);
    };
  }, [sectionId, containerRef]);

  return (
    <div className="flex flex-col gap-2">
      <span className="font-mono text-label-mono uppercase tracking-widest text-on-surface-variant">
        Pré-visualização
      </span>
      <div
        ref={caixaRef}
        className="overflow-hidden rounded-lg border border-outline-variant/20 bg-surface"
        style={{ height: ALTURA_CAIXA }}
      >
        <iframe
          src={src}
          title="Pré-visualização da secção"
          style={{
            width: LARGURA_ECRA,
            height: ALTURA_CAIXA / escala,
            transform: `scale(${escala})`,
            transformOrigin: "top left",
          }}
        />
      </div>
    </div>
  );
}

function ItemsEditor({ section, ctas }: { section: SectionData; ctas: CtaOption[] }) {
  const [order, setOrder] = useState(section.items.map((i) => i.id));
  const [openItemId, setOpenItemId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [, startReorder] = useTransition();
  const router = useRouter();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const byId = new Map(section.items.map((i) => [i.id, i]));
  const orderedItems = order.map((id) => byId.get(id)).filter((i): i is ItemData => Boolean(i));

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setOrder((current) => {
      const oldIndex = current.indexOf(String(active.id));
      const newIndex = current.indexOf(String(over.id));
      const next = arrayMove(current, oldIndex, newIndex);
      startReorder(async () => {
        try {
          await section.reorderItemsAction(next);
          router.refresh();
        } catch {
          toast.error("Não foi possível reordenar. Tenta novamente.");
        }
      });
      return next;
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h4 className="font-heading text-headline-sm">Itens</h4>
        <button
          type="button"
          onClick={() => {
            setIsCreating((v) => !v);
            setOpenItemId(null);
          }}
          className="flex shrink-0 items-center gap-2 rounded-lg border border-outline-variant px-4 py-2 text-xs font-bold uppercase text-on-surface transition-colors hover:border-primary hover:text-primary"
        >
          <Icon name={isCreating ? "close" : "add"} />
          {isCreating ? "Cancelar" : "Novo Item"}
        </button>
      </div>

      {isCreating ? (
        <div className="rounded-lg border border-outline-variant/20 bg-surface-container-low p-6">
          <PageSectionItemForm ctas={ctas} action={section.createItemAction} />
        </div>
      ) : null}

      {orderedItems.length === 0 && !isCreating ? <p className="text-sm text-on-surface-variant">Ainda não há itens.</p> : null}

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={order} strategy={verticalListSortingStrategy}>
          <div className="space-y-2">
            {orderedItems.map((item) => (
              <ItemRow
                key={item.id}
                item={item}
                ctas={ctas}
                isOpen={openItemId === item.id}
                onToggle={() =>
                  setOpenItemId((current) => {
                    setIsCreating(false);
                    return current === item.id ? null : item.id;
                  })
                }
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}

function ItemRow({
  item,
  ctas,
  isOpen,
  onToggle,
}: {
  item: ItemData;
  ctas: CtaOption[];
  isOpen: boolean;
  onToggle: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const style = { transform: CSS.Transform.toString(transform), transition };
  const pt = item.translations.find((t) => t.locale === "PT");

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "rounded-lg border border-outline-variant/20 bg-surface-container-lowest",
        isDragging && "opacity-60 shadow-lg",
      )}
    >
      <div className="flex items-center gap-2 p-2.5">
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label="Arrastar para reordenar"
          className="flex h-7 w-7 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container-low active:cursor-grabbing"
        >
          <Icon name="drag_indicator" className="text-base" />
        </button>
        <button type="button" onClick={onToggle} className="flex flex-1 items-center gap-3 py-0.5 text-left text-sm">
          <span className="truncate">{pt?.title || "(sem título)"}</span>
          <Icon name={isOpen ? "expand_less" : "expand_more"} className="ml-auto shrink-0 text-lg" />
        </button>
        <DeleteButton action={item.deleteAction} />
      </div>
      {isOpen ? (
        <div className="border-t border-outline-variant/20 p-6">
          <PageSectionItemForm item={item} ctas={ctas} action={item.updateAction} />
        </div>
      ) : null}
    </div>
  );
}
