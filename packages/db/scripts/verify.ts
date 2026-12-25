import { createHash, randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { eq } from "drizzle-orm";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { getTableConfig } from "drizzle-orm/pg-core";
import type { Client } from "pg";
import { VerificationError, withLocalDatabase } from "../src/local-connection";
import {
  commandReceipts, eventClock, events, fakeEffectReceipts, fixtures, outbox, projectProjections, streamHeads,
} from "../src/schema";

const migrationsFolder = fileURLToPath(new URL("../migrations", import.meta.url));
const sample = "Forge database foundation fixture";
const journalTables = [commandReceipts, events, projectProjections, streamHeads];
const storeTables = [...journalTables, eventClock, outbox, fakeEffectReceipts];

async function inspectDatabase(client: Client) {
  const { rows: [relations] } = await client.query<{
    history: boolean;
    fixture: boolean;
    clock: boolean;
    outbox: boolean;
    fakeReceipts: boolean;
  }>(`
    SELECT to_regclass('drizzle.__drizzle_migrations') IS NOT NULL AS history,
      to_regclass('public.p0_db_fixture') IS NOT NULL AS fixture,
      to_regclass('public.event_clock') IS NOT NULL AS clock,
      to_regclass('public.outbox') IS NOT NULL AS outbox,
      to_regclass('public.p0_fake_effect_receipts') IS NOT NULL AS "fakeReceipts"
  `);
  const history = relations?.history
    ? (await client.query<{ id: number; hash: string; created_at: string }>(
      "SELECT id, hash, created_at::text FROM drizzle.__drizzle_migrations ORDER BY created_at, id",
    )).rows
    : [];
  const fixture = relations?.fixture
    ? (await client.query<{ id: string; sample: string }>(
      "SELECT id, sample FROM public.p0_db_fixture ORDER BY id",
    )).rows
    : null;
  const clock = relations?.clock
    ? (await client.query<{ singleton: boolean; cursor: string }>(
      "SELECT singleton, last_cursor::text AS cursor FROM public.event_clock ORDER BY singleton",
    )).rows
    : null;
  return {
    history, fixture, clock, hasOutbox: relations?.outbox === true, hasFakeReceipts: relations?.fakeReceipts === true,
  };
}

function printState(
  label: string,
  { history, fixture, clock, hasOutbox, hasFakeReceipts }: Awaited<ReturnType<typeof inspectDatabase>>,
) {
  const fixtureHash = fixture === null ? null
    : createHash("sha256").update(JSON.stringify(fixture)).digest("hex");
  console.log(`${label}: ${JSON.stringify({
    history, fixtureRows: fixture?.length ?? null, fixtureHash, clock, hasOutbox, hasFakeReceipts,
  })}`);
}

async function inspectStoreRows(client: Client, state: Awaited<ReturnType<typeof inspectDatabase>>) {
  const expectedEmpty = { count: "0", hash: createHash("sha256").update("").digest("hex") };
  const snapshots = [];
  const tables = [
    ...journalTables.map(table => ({ table, exists: state.clock !== null })),
    { table: outbox, exists: state.hasOutbox },
    { table: fakeEffectReceipts, exists: state.hasFakeReceipts },
  ];
  for (const { table, exists } of tables) {
    const name = getTableConfig(table).name;
    if (!exists) {
      snapshots.push({ name, ...expectedEmpty });
      continue;
    }
    const { rows: [snapshot] } = await client.query<{ count: string; contents: string }>(`
      SELECT count(*)::text AS count,
        coalesce(string_agg(body, E'\\n' ORDER BY body COLLATE "C"), '') AS contents
      FROM (SELECT to_jsonb(row)::text AS body FROM public.${name} AS row) AS serialized
    `);
    if (!snapshot) throw new VerificationError(`Could not compare rows in public.${name}.`);
    snapshots.push({ name, count: snapshot.count, hash: createHash("sha256").update(snapshot.contents).digest("hex") });
  }
  return snapshots;
}

async function inspectStoreSchema(client: Client) {
  for (const table of storeTables) {
    const config = getTableConfig(table);
    const relation = `public.${config.name}`;
    const { rows: columns } = await client.query<{ name: string; type: string; required: boolean }>(`
      SELECT attname AS name, format_type(atttypid, atttypmod) AS type, attnotnull AS required
      FROM pg_attribute
      WHERE attrelid = to_regclass($1) AND attnum > 0 AND NOT attisdropped
      ORDER BY attnum
    `, [relation]);
    const expectedColumns = config.columns.map(column => ({
      name: column.name,
      type: column.getSQLType().replace("timestamp (", "timestamp("),
      required: column.notNull,
    }));
    if (!isDeepStrictEqual(columns, expectedColumns)) {
      throw new VerificationError(`Unexpected columns in ${relation}.`);
    }

    // PostgreSQL 18 also lists NOT NULL constraints. Nullability is checked above.
    const { rows: constraints } = await client.query<{
      name: string; validated: boolean; definition: string;
    }>(`
      SELECT conname AS name, convalidated AS validated, pg_get_constraintdef(oid) AS definition
      FROM pg_constraint WHERE conrelid = to_regclass($1) AND contype <> 'n'
    `, [relation]);
    const primaryNames = config.columns.some(column => column.primary)
      ? [`${config.name}_pkey`] : config.primaryKeys.map(key => key.getName());
    const uniqueNames = config.uniqueConstraints.map(key => key.getName());
    const expectedConstraints = [
      ...primaryNames, ...uniqueNames, ...config.checks.map(check => check.name),
      ...config.foreignKeys.map(key => key.getName()),
    ];
    if (constraints.some(constraint => !constraint.validated) ||
      !isDeepStrictEqual(constraints.map(constraint => constraint.name).sort(), expectedConstraints.sort())) {
      throw new VerificationError(`Unexpected or unvalidated constraints in ${relation}.`);
    }

    const { rows: indexes } = await client.query<{ name: string; valid: boolean; definition: string }>(`
      SELECT pg_class.relname AS name, indisvalid AND indisready AS valid,
        pg_get_indexdef(indexrelid) AS definition
      FROM pg_index JOIN pg_class ON pg_class.oid = indexrelid WHERE indrelid = to_regclass($1)
    `, [relation]);
    const expectedIndexes = [...primaryNames, ...uniqueNames, ...config.indexes.map(index => index.config.name)];
    if (indexes.some(index => !index.valid) ||
      !isDeepStrictEqual(indexes.map(index => index.name).sort(), expectedIndexes.sort())) {
      throw new VerificationError(`Unexpected or invalid indexes in ${relation}.`);
    }
    console.log(`${relation}: ${JSON.stringify({ columns, constraints, indexes })}`);
  }
}

async function verifyMigrations(client: Client) {
  const options = { migrationsFolder };
  const expected = readMigrationFiles(options).map(({ hash, folderMillis }) => ({
    hash, created_at: String(folderMillis),
  }));
  const before = await inspectDatabase(client);
  printState("Before migration", before);
  const applied = ({ history }: typeof before) => history.map(({ hash, created_at }) => ({ hash, created_at }));
  if (expected.length !== 4 ||
    !isDeepStrictEqual(applied(before), expected.slice(0, before.history.length)) ||
    (before.fixture !== null) !== (before.history.length >= 1) ||
    (before.clock !== null) !== (before.history.length >= 2) ||
    before.hasOutbox !== (before.history.length >= 3) ||
    before.hasFakeReceipts !== (before.history.length >= 4)) {
    throw new VerificationError("Existing migration history or tables do not match the reviewed migrations.");
  }

  const previousRows = await inspectStoreRows(client, before);
  const db = drizzle(client);
  await migrate(db, options);
  const first = await inspectDatabase(client);
  printState("After migration run 1", first);
  if (!isDeepStrictEqual(applied(first), expected) ||
    !isDeepStrictEqual(first.history.slice(0, before.history.length), before.history) ||
    !isDeepStrictEqual(first.fixture, before.fixture ?? []) ||
    !isDeepStrictEqual(first.clock, before.clock ?? [{ singleton: true, cursor: "0" }]) ||
    first.clock?.length !== 1 || !first.clock[0]?.singleton || !first.hasOutbox || !first.hasFakeReceipts ||
    !isDeepStrictEqual(await inspectStoreRows(client, first), previousRows)) {
    throw new VerificationError("First run did not preserve existing history, fixture or store rows.");
  }

  await migrate(db, options);
  const second = await inspectDatabase(client);
  printState("After migration run 2", second);
  if (!isDeepStrictEqual(second, first) || !isDeepStrictEqual(await inspectStoreRows(client, second), previousRows)) {
    throw new VerificationError("Migration history, fixture or store rows changed on the second run.");
  }
  await inspectStoreSchema(client);
  console.log(`${expected.length} reviewed migrations and ${storeTables.length} verified store tables.`);
  console.log(`Unchanged store row counts and fingerprints: ${JSON.stringify(previousRows)}`);
}

async function verify() {
  const [action, fixtureId, ...extra] = process.argv.slice(2);
  if (action === "read") {
    if (!fixtureId || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(fixtureId) || extra.length) {
      throw new VerificationError("Usage: bun run db:verify read <fixture UUID>");
    }
  } else if (
    fixtureId !== undefined ||
    (action !== "connection" && action !== "inspect" && action !== "migrate" && action !== "insert")
  ) {
    throw new VerificationError("Usage: bun run db:verify connection|inspect|migrate|insert|read <fixture UUID>");
  }

  await withLocalDatabase(async (client, version) => {
    if (action === "connection") {
      console.log(`pg connected to PostgreSQL ${version} at 127.0.0.1:55432.`);
      return;
    }

    if (action === "inspect") {
      printState("Current database", await inspectDatabase(client));
      return;
    }

    if (action === "migrate") {
      await verifyMigrations(client);
      return;
    }

    const db = drizzle(client);
    const id = fixtureId ?? randomUUID();
    if (action === "insert") {
      await db.insert(fixtures).values({ id, sample });
    }
    const [fixture] = await db.select().from(fixtures).where(eq(fixtures.id, id));
    if (fixture?.sample !== sample) {
      throw new VerificationError("Fixture was missing or its sample did not match.");
    }
    console.log(`Verified fixture ${fixture.id}: ${fixture.sample}`);
  });
}

try {
  await verify();
} catch (error) {
  console.error(error instanceof VerificationError
    ? error.message
    : "Database verification failed. Check Compose health, the local password and migration order.");
  process.exitCode = 1;
}
