-- CreateEnum
CREATE TYPE "MotivoPulo" AS ENUM ('FERIADO', 'BLOQUEIO', 'CONFLITO');

-- AlterTable
ALTER TABLE "Schedule" ADD COLUMN     "mexido" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "serieDia" DATE,
ADD COLUMN     "serieId" TEXT;

-- CreateTable
CREATE TABLE "Serie" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "clienteId" TEXT NOT NULL,
    "servicoId" TEXT NOT NULL,
    "primeiroDia" DATE NOT NULL,
    "inicioMin" INTEGER NOT NULL,
    "duracaoMin" INTEGER NOT NULL,
    "precoCentavos" INTEGER,
    "intervaloSemanas" INTEGER NOT NULL,
    "ate" DATE,
    "geradaAte" DATE NOT NULL,
    "origemId" TEXT,
    "criadaEm" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Serie_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SeriePulo" (
    "id" TEXT NOT NULL,
    "serieId" TEXT NOT NULL,
    "dia" DATE NOT NULL,
    "motivo" "MotivoPulo" NOT NULL,
    "resolvidoEm" TIMESTAMPTZ(3),

    CONSTRAINT "SeriePulo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Serie_userId_geradaAte_idx" ON "Serie"("userId", "geradaAte");

-- CreateIndex
CREATE INDEX "Serie_clienteId_idx" ON "Serie"("clienteId");

-- CreateIndex
CREATE UNIQUE INDEX "SeriePulo_serieId_dia_key" ON "SeriePulo"("serieId", "dia");

-- CreateIndex
CREATE UNIQUE INDEX "Schedule_serieId_serieDia_key" ON "Schedule"("serieId", "serieDia");

-- AddForeignKey
ALTER TABLE "Schedule" ADD CONSTRAINT "Schedule_serieId_fkey" FOREIGN KEY ("serieId") REFERENCES "Serie"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Serie" ADD CONSTRAINT "Serie_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Serie" ADD CONSTRAINT "Serie_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Serie" ADD CONSTRAINT "Serie_servicoId_fkey" FOREIGN KEY ("servicoId") REFERENCES "Servico"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Serie" ADD CONSTRAINT "Serie_origemId_fkey" FOREIGN KEY ("origemId") REFERENCES "Serie"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SeriePulo" ADD CONSTRAINT "SeriePulo_serieId_fkey" FOREIGN KEY ("serieId") REFERENCES "Serie"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- O Prisma não descreve CHECK
ALTER TABLE "Serie" ADD CONSTRAINT "Serie_intervalo" CHECK ("intervaloSemanas" BETWEEN 1 AND 4);
