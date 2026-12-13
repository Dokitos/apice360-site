"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/Button";
import { AdminIcon as Icon } from "@/components/admin/AdminIcon";
import { CheckboxField, SelectField, TextField } from "@/components/admin/form-fields";
import {
  CAMERA_TYPES,
  CAMERA_TYPE_HINTS,
  CAMERA_TYPE_LABELS,
  cameraUrlProblem,
  detectCameraType,
  type CameraType,
} from "@/lib/lsf-connect-camera";
import { CamaraEmbutida } from "@/components/lsf-connect/CamaraEmbutida";

type Camara = { chave: string; name: string; url: string; type: CameraType; isOnline: boolean };

type LsfConnectObraFormProps = {
  fases: string[];
  obra: {
    isVisible: boolean;
    order: number;
    status: "EM_EXECUCAO" | "CONCLUIDA";
    currentPhase: number;
    progress: number;
    startMonth: string | null;
    deliveryMonth: string | null;
    areaM2: number | null;
    cameras: { id: string; name: string; url: string; type: string; isOnline: boolean }[];
  };
  action: (prevState: string | undefined, formData: FormData) => Promise<string | undefined>;
};

const inputClasses =
  "w-full rounded-lg border border-outline-variant/40 bg-surface-container-low px-4 py-2.5 text-on-surface outline-none transition-colors focus:border-primary";

export function LsfConnectObraForm({ fases, obra, action }: LsfConnectObraFormProps) {
  const [error, formAction, isPending] = useActionState(action, undefined);
  const [estado, setEstado] = useState(obra.status);
  const [camaras, setCamaras] = useState<Camara[]>(() =>
    obra.cameras.map((c) => ({
      chave: c.id,
      name: c.name,
      url: c.url,
      type: (CAMERA_TYPES as readonly string[]).includes(c.type) ? (c.type as CameraType) : "AUTO",
      isOnline: c.isOnline,
    })),
  );
  const [aPreVisualizar, setAPreVisualizar] = useState<string | null>(null);

  function mudar(chave: string, alteracao: Partial<Camara>) {
    setCamaras((lista) => lista.map((c) => (c.chave === chave ? { ...c, ...alteracao } : c)));
  }
  function mover(indice: number, direcao: -1 | 1) {
    setCamaras((lista) => {
      const destino = indice + direcao;
      if (destino < 0 || destino >= lista.length) return lista;
      const nova = [...lista];
      [nova[indice], nova[destino]] = [nova[destino], nova[indice]];
      return nova;
    });
  }

  const emExecucao = estado === "EM_EXECUCAO";
  const serializadas = JSON.stringify(
    camaras.map(({ name, url, type, isOnline }) => ({ name, url: url.trim(), type, isOnline })),
  );

  return (
    <form action={formAction} className="max-w-3xl space-y-8">
      <input type="hidden" name="cameras" value={serializadas} />

      <fieldset className="space-y-5">
        <legend className="mb-3 font-heading text-lg font-bold">No portal</legend>
        <CheckboxField id="isVisible" name="isVisible" label="Mostrar esta obra no LSF Connect" defaultChecked={obra.isVisible} />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <SelectField
            id="status"
            name="status"
            label="Estado"
            value={estado}
            onChange={(e) => setEstado(e.target.value as typeof estado)}
          >
            <option value="EM_EXECUCAO">Em execução</option>
            <option value="CONCLUIDA">Concluída (entregue)</option>
          </SelectField>
          <TextField
            id="order"
            name="order"
            type="number"
            label="Ordem"
            defaultValue={obra.order}
            hint="Menor aparece primeiro. Em empate, vale a ordem do portefólio."
          />
        </div>
      </fieldset>

      {emExecucao ? (
        <fieldset className="space-y-5">
          <legend className="mb-3 font-heading text-lg font-bold">Avanço da obra</legend>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <SelectField
              id="currentPhase"
              name="currentPhase"
              label="Fase atual"
              defaultValue={Math.min(obra.currentPhase, Math.max(0, fases.length - 1))}
              hint="As fases editam-se em Secções de Página → LSF Connect → Fases da obra."
            >
              {fases.map((fase, i) => (
                <option key={`${fase}-${i}`} value={i}>
                  {i + 1}. {fase}
                </option>
              ))}
            </SelectField>
            <TextField
              id="progress"
              name="progress"
              type="number"
              min={0}
              max={100}
              label="Avanço (%)"
              defaultValue={obra.status === "CONCLUIDA" ? 50 : obra.progress}
            />
          </div>
        </fieldset>
      ) : (
        <>
          <input type="hidden" name="currentPhase" value={obra.currentPhase} />
          <input type="hidden" name="progress" value={100} />
        </>
      )}

      <fieldset className="space-y-5">
        <legend className="mb-3 font-heading text-lg font-bold">Dados da obra</legend>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          <TextField
            id="startMonth"
            name="startMonth"
            type="month"
            label="Início"
            defaultValue={obra.startMonth ?? ""}
          />
          <TextField
            id="deliveryMonth"
            name="deliveryMonth"
            type="month"
            label={emExecucao ? "Previsão de entrega" : "Entregue em"}
            defaultValue={obra.deliveryMonth ?? ""}
          />
          <TextField
            id="areaM2"
            name="areaM2"
            type="number"
            min={1}
            label="Área (m²)"
            defaultValue={obra.areaM2 ?? ""}
          />
        </div>
        <p className="text-xs text-on-surface-variant">
          Opcionais: o que ficar vazio não aparece. O nome, a localidade, o resumo e as fotografias vêm do
          portefólio.
        </p>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-1 font-heading text-lg font-bold">Câmaras</legend>
        <p className="text-sm text-on-surface-variant">
          A câmara aparece dentro do cartão e da ficha da obra — o visitante nunca é levado para outro site. Com
          uma câmara ligada, o cartão mostra a imagem ao vivo; sem nenhuma, mostra as fotografias do portefólio.
        </p>

        {camaras.map((c, i) => {
          const problema = c.url.trim() ? cameraUrlProblem(c.url) : null;
          const efetivo = c.type === "AUTO" && c.url.trim() ? detectCameraType(c.url.trim()) : null;
          const podePreVisualizar = Boolean(c.url.trim()) && !problema;
          return (
            <div key={c.chave} className="space-y-4 rounded-xl border border-outline-variant/40 p-5">
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-label-mono uppercase tracking-widest text-on-surface-variant">
                  Câmara {i + 1}
                </span>
                <div className="flex items-center gap-1">
                  <BotaoIcone icon="arrow_upward" label="Subir" onClick={() => mover(i, -1)} disabled={i === 0} />
                  <BotaoIcone
                    icon="arrow_downward"
                    label="Descer"
                    onClick={() => mover(i, 1)}
                    disabled={i === camaras.length - 1}
                  />
                  <BotaoIcone
                    icon="delete"
                    label="Remover câmara"
                    onClick={() => setCamaras((lista) => lista.filter((x) => x.chave !== c.chave))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_2fr]">
                <label className="flex flex-col gap-2">
                  <span className="font-mono text-label-mono uppercase tracking-widest text-on-surface-variant">Nome</span>
                  <input
                    className={inputClasses}
                    value={c.name}
                    maxLength={60}
                    placeholder="CAM 01 · Fachada"
                    onChange={(e) => mudar(c.chave, { name: e.target.value })}
                  />
                </label>
                <label className="flex flex-col gap-2">
                  <span className="font-mono text-label-mono uppercase tracking-widest text-on-surface-variant">Link</span>
                  <input
                    className={inputClasses}
                    value={c.url}
                    type="text"
                    inputMode="url"
                    spellCheck={false}
                    placeholder="https://…"
                    onChange={(e) => mudar(c.chave, { url: e.target.value })}
                  />
                </label>
              </div>
              {problema ? <p className="text-sm text-primary">{problema}</p> : null}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-[2fr_1fr] sm:items-end">
                <label className="flex flex-col gap-2">
                  <span className="font-mono text-label-mono uppercase tracking-widest text-on-surface-variant">Tipo</span>
                  <select
                    className={inputClasses}
                    value={c.type}
                    onChange={(e) => mudar(c.chave, { type: e.target.value as CameraType })}
                  >
                    {CAMERA_TYPES.map((tipo) => (
                      <option key={tipo} value={tipo}>
                        {CAMERA_TYPE_LABELS[tipo]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex items-center gap-3 pb-3 text-sm text-on-surface">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-primary"
                    checked={c.isOnline}
                    onChange={(e) => mudar(c.chave, { isOnline: e.target.checked })}
                  />
                  Ligada (aparece no portal)
                </label>
              </div>
              <p className="text-xs text-on-surface-variant/80">
                {CAMERA_TYPE_HINTS[c.type]}
                {efetivo ? ` Detetado: ${CAMERA_TYPE_LABELS[efetivo]}.` : ""}
              </p>

              {podePreVisualizar ? (
                aPreVisualizar === c.chave ? (
                  <div className="space-y-2">
                    <div className="relative aspect-video overflow-hidden rounded-lg bg-black">
                      <CamaraEmbutida
                        url={c.url.trim()}
                        tipo={c.type}
                        titulo={c.name || `Câmara ${i + 1}`}
                        semSinal="Sem sinal — confirma o link e o tipo"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setAPreVisualizar(null)}
                      className="text-sm font-bold text-primary hover:underline"
                    >
                      Fechar pré-visualização
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setAPreVisualizar(c.chave)}
                    className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline"
                  >
                    <Icon name="visibility" className="text-base" />
                    Pré-visualizar como no portal
                  </button>
                )
              ) : null}
            </div>
          );
        })}

        {camaras.length < 8 ? (
          <button
            type="button"
            onClick={() =>
              setCamaras((lista) => [
                ...lista,
                { chave: crypto.randomUUID(), name: `CAM ${String(lista.length + 1).padStart(2, "0")}`, url: "", type: "AUTO", isOnline: true },
              ])
            }
            className="inline-flex items-center gap-2 rounded-lg border border-dashed border-outline-variant px-4 py-2.5 text-sm font-bold text-on-surface transition-colors hover:border-primary hover:text-primary"
          >
            <Icon name="add" className="text-base" />
            Adicionar câmara
          </button>
        ) : null}
      </fieldset>

      {error ? <p className="text-sm text-primary">{error}</p> : null}
      <Button type="submit" variant="cta" disabled={isPending}>
        {isPending ? "A guardar..." : "Guardar obra"}
      </Button>
    </form>
  );
}

function BotaoIcone({
  icon,
  label,
  onClick,
  disabled = false,
}: {
  icon: string;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-primary/10 hover:text-primary disabled:opacity-30 disabled:hover:bg-transparent"
    >
      <Icon name={icon} className="text-lg" />
    </button>
  );
}
