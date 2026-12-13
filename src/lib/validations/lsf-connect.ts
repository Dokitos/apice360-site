import { z } from "zod";
import { CAMERA_TYPES } from "@/lib/lsf-connect-camera";

const mes = z
  .string()
  .trim()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Usa o formato AAAA-MM (ex: 2027-04).")
  .optional()
  .or(z.literal(""));

const inteiro = (rotulo: string, min: number, max: number) =>
  z.coerce
    .number({ error: `Indica ${rotulo}.` })
    .int(`${rotulo[0]?.toUpperCase()}${rotulo.slice(1)} tem de ser um número inteiro.`)
    .min(min, `${rotulo[0]?.toUpperCase()}${rotulo.slice(1)}: mínimo ${min}.`)
    .max(max, `${rotulo[0]?.toUpperCase()}${rotulo.slice(1)}: máximo ${max}.`);

export const lsfConnectSettingsSchema = z.object({
  eventAt: z.string().trim().min(1, "Indica a data e hora do evento."),
  announcedAt: z.string().trim().optional().or(z.literal("")),
  showCountdown: z.boolean(),
  rotationSeconds: inteiro("o tempo de cada obra no modo evento", 5, 300),
  kioskIdleSeconds: inteiro("o tempo sem toques dos tablets", 15, 1800),
  kioskWarningSeconds: inteiro("o tempo do aviso dos tablets", 5, 300),
  kioskShowLanguages: z.boolean(),
});

export const lsfConnectCameraSchema = z.object({
  name: z.string().trim().max(60, "O nome de uma câmara tem no máximo 60 caracteres."),
  url: z.string().trim().min(1, "Indica o link de cada câmara (ou remove as que estão vazias)."),
  type: z.enum(CAMERA_TYPES),
  isOnline: z.boolean(),
});

export const lsfConnectObraSchema = z.object({
  isVisible: z.boolean(),
  order: z.coerce.number().int(),
  status: z.enum(["EM_EXECUCAO", "CONCLUIDA"]),
  currentPhase: z.coerce.number().int().min(0),
  progress: inteiro("o avanço da obra", 0, 100),
  startMonth: mes,
  deliveryMonth: mes,
  areaM2: z.coerce.number().int().min(1, "A área tem de ser maior que zero.").max(100000).optional(),
  cameras: z.array(lsfConnectCameraSchema).max(8, "No máximo 8 câmaras por obra."),
});

export type LsfConnectCameraInput = z.infer<typeof lsfConnectCameraSchema>;
