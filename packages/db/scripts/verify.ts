import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { VerificationError, withLocalDatabase } from "../src/local-connection";
import { fixtures } from "../src/schema";

const migrationsFolder = fileURLToPath(new URL("../migrations", import.meta.url));
const sample = "Forge database foundation fixture";

async function verify() {
  const [action, fixtureId, ...extra] = process.argv.slice(2);
  if (action === "read") {
    if (!fixtureId || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(fixtureId) || extra.length) {
      throw new VerificationError("Usage: bun run db:verify read <fixture UUID>");
    }
  } else if (
    fixtureId !== undefined ||
    (action !== "connection" && action !== "migrate" && action !== "insert")
  ) {
    throw new VerificationError("Usage: bun run db:verify connection|migrate|insert|read <fixture UUID>");
  }

  await withLocalDatabase(async (client, version) => {
    if (action === "connection") {
      console.log(`pg connected to PostgreSQL ${version} at 127.0.0.1:55432.`);
      return;
    }

    const db = drizzle(client);
    if (action === "migrate") {
      const history = () => client.query<{ id: number; hash: string; created_at: string }>(
        "SELECT id, hash, created_at FROM drizzle.__drizzle_migrations ORDER BY id",
      );

      await migrate(db, { migrationsFolder });
      const first = (await history()).rows;
      if (first.length !== 1) {
        throw new VerificationError("Expected exactly one migration history row after the first run.");
      }
      await migrate(db, { migrationsFolder });
      const second = (await history()).rows;
      if (JSON.stringify(first) !== JSON.stringify(second)) {
        throw new VerificationError("Migration history changed on the second run.");
      }
      console.log("Migration history after run 1: 1 row. After run 2: the same row.");
      return;
    }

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
