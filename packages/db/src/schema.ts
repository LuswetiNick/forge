import { sql } from "drizzle-orm";
import {
  bigint, boolean, check, foreignKey, index, integer, jsonb,
  pgTable, primaryKey, text, timestamp, unique, uuid,
} from "drizzle-orm/pg-core";

export const fixtures = pgTable("p0_db_fixture", {
  id: uuid("id").primaryKey(),
  sample: text("sample").notNull(),
});

export const eventClock = pgTable("event_clock", {
  singleton: boolean("singleton").primaryKey().default(true),
  lastCursor: bigint("last_cursor", { mode: "bigint" }).notNull().default(sql`0`),
}, table => [
  check("event_clock_singleton_true", sql`${table.singleton}`),
  check("event_clock_cursor_nonnegative", sql`${table.lastCursor} >= 0`),
]);

export const streamHeads = pgTable("stream_heads", {
  streamId: uuid("stream_id").primaryKey(),
  streamKind: text("stream_kind").notNull(),
  version: bigint("version", { mode: "bigint" }).notNull().default(sql`0`),
  lastCursor: bigint("last_cursor", { mode: "bigint" }).notNull().default(sql`0`),
}, table => [
  check("stream_heads_project_kind", sql`${table.streamKind} = 'project'`),
  check("stream_heads_safe_version", sql`${table.version} BETWEEN 0 AND 9007199254740991`),
  check("stream_heads_cursor_nonnegative", sql`${table.lastCursor} >= 0`),
  check("stream_heads_empty_or_advanced", sql`(${table.version} = 0) = (${table.lastCursor} = 0)`),
]);

export const events = pgTable("events", {
  eventId: uuid("event_id").primaryKey(),
  streamId: uuid("stream_id").notNull(),
  streamVersion: bigint("stream_version", { mode: "bigint" }).notNull(),
  cursor: bigint("cursor", { mode: "bigint" }).notNull(),
  type: text("type").notNull(),
  schemaVersion: integer("schema_version").notNull(),
  at: timestamp("at", { withTimezone: true, precision: 3, mode: "string" }).notNull(),
  actorKind: text("actor_kind").notNull(),
  actorId: text("actor_id").notNull(),
  requestId: uuid("request_id").notNull(),
  causationId: uuid("causation_id"),
  correlationId: uuid("correlation_id"),
  payload: jsonb("payload").notNull(),
}, table => [
  foreignKey({
    name: "events_stream_fk",
    columns: [table.streamId],
    foreignColumns: [streamHeads.streamId],
  }).onDelete("restrict"),
  foreignKey({
    name: "events_causation_fk",
    columns: [table.causationId],
    foreignColumns: [table.eventId],
  }).onDelete("restrict"),
  unique("events_cursor_unique").on(table.cursor),
  unique("events_stream_version_unique").on(table.streamId, table.streamVersion),
  check("events_safe_stream_version", sql`${table.streamVersion} BETWEEN 1 AND 9007199254740991`),
  check("events_cursor_positive", sql`${table.cursor} > 0`),
  check("events_project_type", sql`${table.type} IN ('project.created', 'project.renamed')`),
  check("events_schema_version_positive", sql`${table.schemaVersion} > 0`),
  check("events_at_utc_range", sql`${table.at} >= TIMESTAMPTZ '0001-01-01 00:00:00+00'
    AND ${table.at} < TIMESTAMPTZ '10000-01-01 00:00:00+00'`),
  check("events_synthetic_actor", sql`${table.actorKind} = 'system' AND ${table.actorId} = 'phase-0-fixture'`),
  check("events_payload_object", sql`jsonb_typeof(${table.payload}) = 'object'`),
  check("events_payload_size", sql`octet_length(${table.payload}::text) <= 1024`),
  index("events_type_idx").on(table.type),
  index("events_request_idx").on(table.requestId),
  index("events_correlation_idx").on(table.correlationId).where(sql`${table.correlationId} IS NOT NULL`),
]);

export const commandReceipts = pgTable("command_receipts", {
  actorKey: text("actor_key").notNull(),
  scopeKey: text("scope_key").notNull(),
  idempotencyKey: text("idempotency_key").notNull(),
  fingerprint: text("fingerprint").notNull(),
  requestId: uuid("request_id"),
  outcome: jsonb("outcome"),
  committedAt: timestamp("committed_at", { withTimezone: true, precision: 3, mode: "string" }),
}, table => [
  primaryKey({
    name: "command_receipts_identity_pk",
    columns: [table.actorKey, table.scopeKey, table.idempotencyKey],
  }),
  unique("command_receipts_request_unique").on(table.requestId),
  check("command_receipts_synthetic_actor", sql`${table.actorKey} = 'system:phase-0-fixture'`),
  check("command_receipts_project_scope", sql`${table.scopeKey} ~
    '^project:[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'`),
  check("command_receipts_key_uuidv4", sql`${table.idempotencyKey} ~
    '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'`),
  check("command_receipts_fingerprint_hex", sql`${table.fingerprint} ~ '^[0-9a-f]{64}$'`),
  check("command_receipts_outcome_object", sql`${table.outcome} IS NULL OR jsonb_typeof(${table.outcome}) = 'object'`),
  check("command_receipts_finalized_shape", sql`(${table.requestId} IS NULL) = (${table.outcome} IS NULL)
    AND (${table.requestId} IS NULL) = (${table.committedAt} IS NULL)`),
]);

export const projectProjections = pgTable("project_projections", {
  projectId: uuid("project_id").primaryKey(),
  name: text("name").notNull(),
  version: bigint("version", { mode: "bigint" }).notNull(),
}, table => [
  foreignKey({
    name: "project_projections_stream_fk",
    columns: [table.projectId],
    foreignColumns: [streamHeads.streamId],
  }).onDelete("restrict"),
  check("project_projections_name_length", sql`char_length(${table.name}) BETWEEN 1 AND 120`),
  check("project_projections_safe_version", sql`${table.version} BETWEEN 1 AND 9007199254740991`),
]);

export const outbox = pgTable("outbox", {
  effectKey: text("effect_key").primaryKey(),
  eventId: uuid("event_id").notNull(),
  effectType: text("effect_type").notNull(),
  state: text("state").notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true, precision: 3, mode: "string" }),
}, table => [
  foreignKey({
    name: "outbox_event_fk",
    columns: [table.eventId],
    foreignColumns: [events.eventId],
  }).onDelete("restrict"),
  unique("outbox_event_unique").on(table.eventId),
  check("outbox_fixture_effect", sql`${table.effectType} = 'project.created.fixture'`),
  check("outbox_effect_key", sql`${table.effectKey} = ${table.effectType} || ':' || ${table.eventId}::text`),
  check("outbox_state", sql`${table.state} IN ('pending', 'completed')`),
  check("outbox_completion_shape", sql`(${table.state} = 'completed') = (${table.completedAt} IS NOT NULL)`),
]);

export const fakeEffectReceipts = pgTable("p0_fake_effect_receipts", {
  effectKey: text("effect_key").primaryKey(),
  receiptId: uuid("receipt_id").notNull(),
  appliedAt: timestamp("applied_at", { withTimezone: true, precision: 3, mode: "string" }).notNull(),
}, table => [
  unique("p0_fake_effect_receipts_receipt_unique").on(table.receiptId),
]);
