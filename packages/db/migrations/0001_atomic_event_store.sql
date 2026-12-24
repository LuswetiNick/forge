CREATE TABLE "event_clock" (
	"singleton" boolean PRIMARY KEY DEFAULT true NOT NULL,
	"last_cursor" bigint DEFAULT 0 NOT NULL,
	CONSTRAINT "event_clock_singleton_true" CHECK ("event_clock"."singleton"),
	CONSTRAINT "event_clock_cursor_nonnegative" CHECK ("event_clock"."last_cursor" >= 0)
);
--> statement-breakpoint
INSERT INTO "public"."event_clock" ("singleton", "last_cursor") VALUES (true, 0);
--> statement-breakpoint
CREATE TABLE "stream_heads" (
	"stream_id" uuid PRIMARY KEY NOT NULL,
	"stream_kind" text NOT NULL,
	"version" bigint DEFAULT 0 NOT NULL,
	"last_cursor" bigint DEFAULT 0 NOT NULL,
	CONSTRAINT "stream_heads_project_kind" CHECK ("stream_heads"."stream_kind" = 'project'),
	CONSTRAINT "stream_heads_safe_version" CHECK ("stream_heads"."version" BETWEEN 0 AND 9007199254740991),
	CONSTRAINT "stream_heads_cursor_nonnegative" CHECK ("stream_heads"."last_cursor" >= 0),
	CONSTRAINT "stream_heads_empty_or_advanced" CHECK (("stream_heads"."version" = 0) = ("stream_heads"."last_cursor" = 0))
);
--> statement-breakpoint
CREATE TABLE "events" (
	"event_id" uuid PRIMARY KEY NOT NULL,
	"stream_id" uuid NOT NULL,
	"stream_version" bigint NOT NULL,
	"cursor" bigint NOT NULL,
	"type" text NOT NULL,
	"schema_version" integer NOT NULL,
	"at" timestamp(3) with time zone NOT NULL,
	"actor_kind" text NOT NULL,
	"actor_id" text NOT NULL,
	"request_id" uuid NOT NULL,
	"causation_id" uuid,
	"correlation_id" uuid,
	"payload" jsonb NOT NULL,
	CONSTRAINT "events_cursor_unique" UNIQUE("cursor"),
	CONSTRAINT "events_stream_version_unique" UNIQUE("stream_id","stream_version"),
	CONSTRAINT "events_safe_stream_version" CHECK ("events"."stream_version" BETWEEN 1 AND 9007199254740991),
	CONSTRAINT "events_cursor_positive" CHECK ("events"."cursor" > 0),
	CONSTRAINT "events_project_type" CHECK ("events"."type" IN ('project.created', 'project.renamed')),
	CONSTRAINT "events_schema_version_positive" CHECK ("events"."schema_version" > 0),
	CONSTRAINT "events_at_utc_range" CHECK ("events"."at" >= TIMESTAMPTZ '0001-01-01 00:00:00+00'
    AND "events"."at" < TIMESTAMPTZ '10000-01-01 00:00:00+00'),
	CONSTRAINT "events_synthetic_actor" CHECK ("events"."actor_kind" = 'system' AND "events"."actor_id" = 'phase-0-fixture'),
	CONSTRAINT "events_payload_object" CHECK (jsonb_typeof("events"."payload") = 'object'),
	CONSTRAINT "events_payload_size" CHECK (octet_length("events"."payload"::text) <= 1024)
);
--> statement-breakpoint
CREATE TABLE "command_receipts" (
	"actor_key" text NOT NULL,
	"scope_key" text NOT NULL,
	"idempotency_key" text NOT NULL,
	"fingerprint" text NOT NULL,
	"request_id" uuid,
	"outcome" jsonb,
	"committed_at" timestamp(3) with time zone,
	CONSTRAINT "command_receipts_identity_pk" PRIMARY KEY("actor_key","scope_key","idempotency_key"),
	CONSTRAINT "command_receipts_request_unique" UNIQUE("request_id"),
	CONSTRAINT "command_receipts_synthetic_actor" CHECK ("command_receipts"."actor_key" = 'system:phase-0-fixture'),
	CONSTRAINT "command_receipts_project_scope" CHECK ("command_receipts"."scope_key" ~
    '^project:[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'),
	CONSTRAINT "command_receipts_key_uuidv4" CHECK ("command_receipts"."idempotency_key" ~
    '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'),
	CONSTRAINT "command_receipts_fingerprint_hex" CHECK ("command_receipts"."fingerprint" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "command_receipts_outcome_object" CHECK ("command_receipts"."outcome" IS NULL OR jsonb_typeof("command_receipts"."outcome") = 'object'),
	CONSTRAINT "command_receipts_finalized_shape" CHECK (("command_receipts"."request_id" IS NULL) = ("command_receipts"."outcome" IS NULL)
    AND ("command_receipts"."request_id" IS NULL) = ("command_receipts"."committed_at" IS NULL))
);
--> statement-breakpoint
CREATE TABLE "project_projections" (
	"project_id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"version" bigint NOT NULL,
	CONSTRAINT "project_projections_name_length" CHECK (char_length("project_projections"."name") BETWEEN 1 AND 120),
	CONSTRAINT "project_projections_safe_version" CHECK ("project_projections"."version" BETWEEN 1 AND 9007199254740991)
);
--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_stream_fk" FOREIGN KEY ("stream_id") REFERENCES "public"."stream_heads"("stream_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_causation_fk" FOREIGN KEY ("causation_id") REFERENCES "public"."events"("event_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_projections" ADD CONSTRAINT "project_projections_stream_fk" FOREIGN KEY ("project_id") REFERENCES "public"."stream_heads"("stream_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "events_type_idx" ON "events" USING btree ("type");--> statement-breakpoint
CREATE INDEX "events_request_idx" ON "events" USING btree ("request_id");--> statement-breakpoint
CREATE INDEX "events_correlation_idx" ON "events" USING btree ("correlation_id") WHERE "events"."correlation_id" IS NOT NULL;
