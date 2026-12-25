CREATE TABLE "outbox" (
	"effect_key" text PRIMARY KEY NOT NULL,
	"event_id" uuid NOT NULL,
	"effect_type" text NOT NULL,
	"state" text NOT NULL,
	"completed_at" timestamp(3) with time zone,
	CONSTRAINT "outbox_event_unique" UNIQUE("event_id"),
	CONSTRAINT "outbox_fixture_effect" CHECK ("outbox"."effect_type" = 'project.created.fixture'),
	CONSTRAINT "outbox_effect_key" CHECK ("outbox"."effect_key" = "outbox"."effect_type" || ':' || "outbox"."event_id"::text),
	CONSTRAINT "outbox_state" CHECK ("outbox"."state" IN ('pending', 'completed')),
	CONSTRAINT "outbox_completion_shape" CHECK (("outbox"."state" = 'completed') = ("outbox"."completed_at" IS NOT NULL))
);
--> statement-breakpoint
ALTER TABLE "outbox" ADD CONSTRAINT "outbox_event_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("event_id") ON DELETE restrict ON UPDATE no action;