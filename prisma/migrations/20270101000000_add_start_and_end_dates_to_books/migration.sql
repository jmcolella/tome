-- AlterTable
ALTER TABLE "public"."books" ADD COLUMN "start_date" DATE,
ADD COLUMN "end_date" DATE;

-- Backfill from each book's latest event history. The start date is the first
-- time the book was started. The end date is the last completion, unless the
-- book was resumed afterwards.
WITH "latest_events" AS (
  SELECT
    e."book_sid",
    e."event_type",
    e."date_effective",
    ROW_NUMBER() OVER (
      PARTITION BY e."book_sid"
      ORDER BY e."date_effective" DESC, e."creation_order_id" DESC
    ) AS "recency"
  FROM "public"."book_events" e
  WHERE e."event_type" IN ('STARTED', 'COMPLETED')
    AND e."version" = (
      SELECT MAX(v."version")
      FROM "public"."book_event_versions" v
      WHERE v."book_sid" = e."book_sid"
    )
),
"dates" AS (
  SELECT
    "book_sid",
    MIN("date_effective") FILTER (WHERE "event_type" = 'STARTED') AS "start_date",
    MAX("date_effective") FILTER (
      WHERE "event_type" = 'COMPLETED' AND "recency" = 1
    ) AS "end_date"
  FROM "latest_events"
  GROUP BY "book_sid"
)
UPDATE "public"."books" b
SET "start_date" = d."start_date",
    "end_date" = d."end_date"
FROM "dates" d
WHERE d."book_sid" = b."sid";
