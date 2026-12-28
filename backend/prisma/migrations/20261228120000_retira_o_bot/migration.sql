-- As colunas antigas só saem se o que elas dizem já está no histórico.
DO $$
DECLARE "faltam" INTEGER;
BEGIN
  SELECT count(*) INTO "faltam"
  FROM "Schedule" s
  WHERE num_nonnulls(s."date", s."startTime", s."endTime", s."clientName", s."service", s."duration") > 0
    AND NOT EXISTS (
      SELECT 1 FROM "Historico" h
      WHERE h."horarioId" = s."id" AND h."acao" IN ('IMPORTADO', 'CRIADO')
    );
  IF "faltam" > 0 THEN
    RAISE EXCEPTION '% horários antigos sem o original no histórico: nada foi apagado', "faltam";
  END IF;
END $$;

ALTER TABLE "Schedule"
  DROP COLUMN "date",
  DROP COLUMN "startTime",
  DROP COLUMN "endTime",
  DROP COLUMN "clientName",
  DROP COLUMN "service",
  DROP COLUMN "duration";

-- Só guardava em que etapa cada conversa estava
DROP TABLE "BotSession";
