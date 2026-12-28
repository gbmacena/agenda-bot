-- Horários antigos viram clientes, serviços e início e fim com fuso.
-- Nenhum horário é apagado ou movido, e o original fica guardado no histórico.
-- As colunas antigas ficam até o bot sair.

CREATE EXTENSION IF NOT EXISTS btree_gist;

-- CreateEnum
CREATE TYPE "StatusHorario" AS ENUM ('AGENDADO', 'SUSPENSO', 'RESERVADO', 'CANCELADO', 'FALTOU');

-- CreateEnum
CREATE TYPE "Origem" AS ENUM ('CLIENTE', 'PROFISSIONAL');

-- CreateEnum
CREATE TYPE "Autor" AS ENUM ('PROFISSIONAL', 'CLIENTE', 'SISTEMA');

-- CreateTable
CREATE TABLE "Cliente" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "telefone" TEXT,
    "arquivadoEm" TIMESTAMPTZ(3),
    "criadoEm" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Cliente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Servico" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "duracaoMin" INTEGER NOT NULL,
    "precoCentavos" INTEGER,
    "arquivadoEm" TIMESTAMPTZ(3),

    CONSTRAINT "Servico_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Expediente" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "valeDesde" DATE NOT NULL,
    "diaSemana" INTEGER,
    "deMin" INTEGER,
    "ateMin" INTEGER,

    CONSTRAINT "Expediente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Bloqueio" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "inicio" TIMESTAMPTZ(3) NOT NULL,
    "fim" TIMESTAMPTZ(3) NOT NULL,
    "motivo" TEXT,
    "criadoEm" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Bloqueio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Historico" (
    "id" TEXT NOT NULL,
    "horarioId" TEXT NOT NULL,
    "em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "autor" "Autor" NOT NULL,
    "acao" TEXT NOT NULL,
    "de" JSONB,
    "para" JSONB,

    CONSTRAINT "Historico_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "User" ADD COLUMN "atendeFeriado" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "Schedule"
  ADD COLUMN "clienteId" TEXT,
  ADD COLUMN "servicoId" TEXT,
  ADD COLUMN "inicio" TIMESTAMPTZ(3),
  ADD COLUMN "fim" TIMESTAMPTZ(3),
  ADD COLUMN "precoCentavos" INTEGER,
  ADD COLUMN "canceladoEm" TIMESTAMPTZ(3),
  ADD COLUMN "canceladoPor" "Origem",
  ADD COLUMN "conflitoAntigo" BOOLEAN NOT NULL DEFAULT false,
  ALTER COLUMN "date" DROP NOT NULL,
  ALTER COLUMN "startTime" DROP NOT NULL,
  ALTER COLUMN "endTime" DROP NOT NULL,
  ALTER COLUMN "clientName" DROP NOT NULL;

-- O que cada horário antigo diz, já limpo. Nomes e serviços são comparados sem
-- diferença de maiúscula nem de espaço repetido: "Ana" e "ana " são a mesma pessoa,
-- "Ana" e "Ana Souza" não.
CREATE TEMPORARY TABLE "antigo" AS
SELECT
  s."id",
  s."userId",
  n."cliente",
  lower(n."cliente") AS "chaveCliente",
  n."servico",
  lower(n."servico") AS "chaveServico",
  h."comeco",
  CASE
    WHEN s."duration" > 0 THEN s."duration"
    WHEN h."termino" > h."comeco" THEN (extract(epoch FROM h."termino" - h."comeco") / 60)::int
    ELSE 30
  END AS "duracao"
FROM "Schedule" s
CROSS JOIN LATERAL (
  SELECT
    coalesce(nullif(btrim(regexp_replace(s."clientName", '\s+', ' ', 'g')), ''), 'Cliente sem nome') AS "cliente",
    coalesce(nullif(btrim(regexp_replace(s."service", '\s+', ' ', 'g')), ''), 'Serviço não informado') AS "servico"
) n
CROSS JOIN LATERAL (
  SELECT
    CASE WHEN btrim(s."startTime") ~ '^([01]?[0-9]|2[0-3]):[0-5][0-9]$' THEN btrim(s."startTime")::time ELSE time '00:00' END AS "comeco",
    CASE WHEN btrim(s."endTime") ~ '^([01]?[0-9]|2[0-3]):[0-5][0-9]$' THEN btrim(s."endTime")::time END AS "termino"
) h;

-- A duração do serviço é a mais comum entre os horários dele, em múltiplos de 5
INSERT INTO "Servico" ("id", "userId", "nome", "duracaoMin")
SELECT
  gen_random_uuid()::text,
  "userId",
  mode() WITHIN GROUP (ORDER BY "servico"),
  least(600, greatest(5, ceil(mode() WITHIN GROUP (ORDER BY "duracao") / 5.0) * 5))::int
FROM "antigo"
GROUP BY "userId", "chaveServico";

INSERT INTO "Cliente" ("id", "userId", "nome")
SELECT gen_random_uuid()::text, "userId", mode() WITHIN GROUP (ORDER BY "cliente")
FROM "antigo"
GROUP BY "userId", "chaveCliente";

-- O dia é o que está escrito em "date", seja 00:00 ou 03:00 em UTC
UPDATE "Schedule" s SET
  "clienteId" = c."id",
  "servicoId" = v."id",
  "inicio" = (s."date"::date + a."comeco") AT TIME ZONE 'America/Sao_Paulo',
  "fim" = (s."date"::date + a."comeco") AT TIME ZONE 'America/Sao_Paulo' + make_interval(mins => a."duracao")
FROM "antigo" a
JOIN "Cliente" c ON c."userId" = a."userId" AND lower(c."nome") = a."chaveCliente"
JOIN "Servico" v ON v."userId" = a."userId" AND lower(v."nome") = a."chaveServico"
WHERE a."id" = s."id";

ALTER TABLE "Schedule" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Schedule" ALTER COLUMN "status" TYPE "StatusHorario"
  USING (CASE WHEN upper(btrim("status")) = 'CANCELADO' THEN 'CANCELADO' ELSE 'AGENDADO' END)::"StatusHorario";
ALTER TABLE "Schedule" ALTER COLUMN "status" SET DEFAULT 'AGENDADO';

-- Quem já cruzava com um anterior fica marcado, para a restrição poder entrar.
-- Os não marcados não se cruzam entre si.
UPDATE "Schedule" s SET "conflitoAntigo" = true
WHERE s."status" = 'AGENDADO' AND EXISTS (
  SELECT 1 FROM "Schedule" o
  WHERE o."userId" = s."userId" AND o."status" = 'AGENDADO'
    AND (o."inicio", o."id") < (s."inicio", s."id")
    AND o."inicio" < s."fim" AND o."fim" > s."inicio"
);

-- A regra que valia até aqui: todos os dias, das 8h às 18h
INSERT INTO "Expediente" ("id", "userId", "valeDesde", "diaSemana", "deMin", "ateMin")
SELECT gen_random_uuid()::text, u."id", DATE '2000-01-01', d, 480, 1080
FROM "User" u CROSS JOIN generate_series(0, 6) d;

INSERT INTO "Historico" ("id", "horarioId", "autor", "acao", "de")
SELECT gen_random_uuid()::text, "id", 'SISTEMA', 'IMPORTADO', jsonb_build_object(
  'clientName', "clientName", 'service', "service", 'date', "date",
  'startTime', "startTime", 'endTime', "endTime", 'duration', "duration"
)
FROM "Schedule";

DROP TABLE "antigo";

ALTER TABLE "Schedule"
  ALTER COLUMN "clienteId" SET NOT NULL,
  ALTER COLUMN "servicoId" SET NOT NULL,
  ALTER COLUMN "inicio" SET NOT NULL,
  ALTER COLUMN "fim" SET NOT NULL;

-- CreateIndex
CREATE INDEX "Cliente_userId_nome_idx" ON "Cliente"("userId", "nome");

-- CreateIndex
CREATE INDEX "Servico_userId_idx" ON "Servico"("userId");

-- CreateIndex
CREATE INDEX "Expediente_userId_valeDesde_idx" ON "Expediente"("userId", "valeDesde");

-- CreateIndex
CREATE INDEX "Bloqueio_userId_inicio_idx" ON "Bloqueio"("userId", "inicio");

-- CreateIndex
CREATE INDEX "Historico_horarioId_em_idx" ON "Historico"("horarioId", "em");

-- CreateIndex
CREATE INDEX "Schedule_userId_inicio_idx" ON "Schedule"("userId", "inicio");

-- CreateIndex
CREATE INDEX "Schedule_clienteId_inicio_idx" ON "Schedule"("clienteId", "inicio");

-- AddForeignKey
ALTER TABLE "Cliente" ADD CONSTRAINT "Cliente_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Servico" ADD CONSTRAINT "Servico_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Expediente" ADD CONSTRAINT "Expediente_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bloqueio" ADD CONSTRAINT "Bloqueio_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Schedule" ADD CONSTRAINT "Schedule_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Schedule" ADD CONSTRAINT "Schedule_servicoId_fkey" FOREIGN KEY ("servicoId") REFERENCES "Servico"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Historico" ADD CONSTRAINT "Historico_horarioId_fkey" FOREIGN KEY ("horarioId") REFERENCES "Schedule"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- O Prisma não descreve as restrições abaixo
ALTER TABLE "Bloqueio" ADD CONSTRAINT "Bloqueio_fim_depois" CHECK ("fim" > "inicio");
ALTER TABLE "Schedule" ADD CONSTRAINT "Schedule_fim_depois" CHECK ("fim" > "inicio");

-- Dois horários da mesma conta nunca se cruzam. Encostar pode: o fim fica de fora.
-- Falta não ocupa, porque dá para atender outra pessoa no lugar.
ALTER TABLE "Schedule" ADD CONSTRAINT "Schedule_sem_cruzar"
  EXCLUDE USING gist ("userId" WITH =, tstzrange("inicio", "fim") WITH &&)
  WHERE ("status" IN ('AGENDADO', 'SUSPENSO', 'RESERVADO') AND NOT "conflitoAntigo");
