-- LSF Connect: portal do evento e tablets, editáveis no painel.
-- Os textos e imagens são secções de página (nova página LSF_CONNECT); estas
-- tabelas guardam a data do evento, o comportamento dos tablets e o estado
-- de cada obra do portefólio no portal, com as suas câmaras.

-- CreateEnum
CREATE TYPE "LsfObraStatus" AS ENUM ('EM_EXECUCAO', 'CONCLUIDA');

-- AlterEnum
ALTER TYPE "PageKey" ADD VALUE 'LSF_CONNECT';

-- CreateTable
CREATE TABLE "LsfConnectSettings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "eventAt" TIMESTAMP(3) NOT NULL,
    "announcedAt" TIMESTAMP(3),
    "showCountdown" BOOLEAN NOT NULL DEFAULT true,
    "rotationSeconds" INTEGER NOT NULL DEFAULT 14,
    "kioskIdleSeconds" INTEGER NOT NULL DEFAULT 60,
    "kioskWarningSeconds" INTEGER NOT NULL DEFAULT 15,
    "kioskShowLanguages" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LsfConnectSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LsfConnectObra" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "isVisible" BOOLEAN NOT NULL DEFAULT true,
    "order" INTEGER NOT NULL DEFAULT 0,
    "status" "LsfObraStatus" NOT NULL DEFAULT 'CONCLUIDA',
    "currentPhase" INTEGER NOT NULL DEFAULT 0,
    "progress" INTEGER NOT NULL DEFAULT 100,
    "startMonth" TEXT,
    "deliveryMonth" TEXT,
    "areaM2" INTEGER,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LsfConnectObra_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LsfConnectCamera" (
    "id" TEXT NOT NULL,
    "obraId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'AUTO',
    "isOnline" BOOLEAN NOT NULL DEFAULT true,
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "LsfConnectCamera_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "LsfConnectObra_projectId_key" ON "LsfConnectObra"("projectId");

-- CreateIndex
CREATE INDEX "LsfConnectCamera_obraId_idx" ON "LsfConnectCamera"("obraId");

-- AddForeignKey
ALTER TABLE "LsfConnectObra" ADD CONSTRAINT "LsfConnectObra_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "PortfolioProject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LsfConnectCamera" ADD CONSTRAINT "LsfConnectCamera_obraId_fkey" FOREIGN KEY ("obraId") REFERENCES "LsfConnectObra"("id") ON DELETE CASCADE ON UPDATE CASCADE;
