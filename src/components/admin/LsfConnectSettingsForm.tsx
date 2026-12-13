"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import { CheckboxField, TextField } from "@/components/admin/form-fields";

type LsfConnectSettingsFormProps = {
  /** Já em hora de Lisboa, no formato do <input type="datetime-local">. */
  eventAt: string;
  announcedAt: string;
  showCountdown: boolean;
  rotationSeconds: number;
  kioskIdleSeconds: number;
  kioskWarningSeconds: number;
  kioskShowLanguages: boolean;
  action: (prevState: string | undefined, formData: FormData) => Promise<string | undefined>;
};

export function LsfConnectSettingsForm({ action, ...v }: LsfConnectSettingsFormProps) {
  const [error, formAction, isPending] = useActionState(action, undefined);

  return (
    <form action={formAction} className="space-y-8">
      <fieldset className="space-y-5">
        <legend className="mb-3 font-heading text-lg font-bold">Evento e contagem</legend>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <TextField
            id="eventAt"
            name="eventAt"
            type="datetime-local"
            label="Data e hora da abertura (Lisboa)"
            defaultValue={v.eventAt}
            required
            hint="Hora de Portugal continental, seja qual for o fuso de quem edita. Todos os ecrãs abrem neste segundo."
          />
          <TextField
            id="announcedAt"
            name="announcedAt"
            type="datetime-local"
            label="Início da barra de progresso (Lisboa)"
            defaultValue={v.announcedAt}
            hint="Normalmente o dia em que o evento foi anunciado. Vazio: 45 dias antes do evento."
          />
        </div>
        <CheckboxField
          id="showCountdown"
          name="showCountdown"
          label="Mostrar a contagem e a abertura antes do evento"
          defaultChecked={v.showCountdown}
        />
        <p className="-mt-2 text-xs text-on-surface-variant">
          Desligado, /lsfconnect abre direto no portal das obras, mesmo antes da data.
        </p>
        <div className="max-w-xs">
          <TextField
            id="rotationSeconds"
            name="rotationSeconds"
            type="number"
            min={5}
            max={300}
            label="Segundos por obra no modo evento"
            defaultValue={v.rotationSeconds}
            hint="No ecrã grande da sala, cada obra fica este tempo em destaque."
          />
        </div>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="mb-3 font-heading text-lg font-bold">Tablets (/lsfconnect/estimativa)</legend>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <TextField
            id="kioskIdleSeconds"
            name="kioskIdleSeconds"
            type="number"
            min={15}
            max={1800}
            label="Segundos sem toques até ao aviso"
            defaultValue={v.kioskIdleSeconds}
            hint='Depois disto aparece "Ainda está aí?".'
          />
          <TextField
            id="kioskWarningSeconds"
            name="kioskWarningSeconds"
            type="number"
            min={5}
            max={300}
            label="Segundos do aviso até recomeçar"
            defaultValue={v.kioskWarningSeconds}
            hint="No fim, o formulário apaga-se e volta ao ecrã inicial, para a pessoa seguinte."
          />
        </div>
        <CheckboxField
          id="kioskShowLanguages"
          name="kioskShowLanguages"
          label="Mostrar a escolha de idioma nos tablets"
          defaultChecked={v.kioskShowLanguages}
        />
      </fieldset>

      {error ? <p className="text-sm text-primary">{error}</p> : null}
      <Button type="submit" variant="cta" disabled={isPending}>
        {isPending ? "A guardar..." : "Guardar definições"}
      </Button>
    </form>
  );
}
