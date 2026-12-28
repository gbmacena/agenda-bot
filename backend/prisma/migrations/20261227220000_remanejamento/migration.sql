-- CreateEnum
CREATE TYPE "StatusProposta" AS ENUM ('AGUARDANDO', 'ACEITA', 'RECUSADA', 'VENCIDA', 'SEM_VAGA', 'RESOLVIDA');

-- CreateTable
CREATE TABLE "Plano" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "bloqueioId" TEXT,
    "inicio" TIMESTAMPTZ(3) NOT NULL,
    "fim" TIMESTAMPTZ(3) NOT NULL,
    "criadoEm" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Plano_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Proposta" (
    "id" TEXT NOT NULL,
    "planoId" TEXT NOT NULL,
    "horarioId" TEXT NOT NULL,
    "reservaId" TEXT,
    "status" "StatusProposta" NOT NULL,
    "originalInicio" TIMESTAMPTZ(3) NOT NULL,
    "sugeridoInicio" TIMESTAMPTZ(3),
    "escolhidoInicio" TIMESTAMPTZ(3),
    "motivos" JSONB NOT NULL,
    "venceEm" TIMESTAMPTZ(3),
    "versaoLink" INTEGER NOT NULL DEFAULT 0,
    "tokenHash" TEXT,
    "abertaEm" TIMESTAMPTZ(3),
    "respondidaEm" TIMESTAMPTZ(3),

    CONSTRAINT "Proposta_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Plano_bloqueioId_key" ON "Plano"("bloqueioId");

-- CreateIndex
CREATE INDEX "Plano_userId_criadoEm_idx" ON "Plano"("userId", "criadoEm");

-- CreateIndex
CREATE UNIQUE INDEX "Proposta_reservaId_key" ON "Proposta"("reservaId");

-- CreateIndex
CREATE UNIQUE INDEX "Proposta_tokenHash_key" ON "Proposta"("tokenHash");

-- CreateIndex
CREATE INDEX "Proposta_horarioId_idx" ON "Proposta"("horarioId");

-- CreateIndex
CREATE UNIQUE INDEX "Proposta_planoId_horarioId_key" ON "Proposta"("planoId", "horarioId");

-- AddForeignKey
ALTER TABLE "Plano" ADD CONSTRAINT "Plano_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Plano" ADD CONSTRAINT "Plano_bloqueioId_fkey" FOREIGN KEY ("bloqueioId") REFERENCES "Bloqueio"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Proposta" ADD CONSTRAINT "Proposta_planoId_fkey" FOREIGN KEY ("planoId") REFERENCES "Plano"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Proposta" ADD CONSTRAINT "Proposta_horarioId_fkey" FOREIGN KEY ("horarioId") REFERENCES "Schedule"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Proposta" ADD CONSTRAINT "Proposta_reservaId_fkey" FOREIGN KEY ("reservaId") REFERENCES "Schedule"("id") ON DELETE SET NULL ON UPDATE CASCADE;

