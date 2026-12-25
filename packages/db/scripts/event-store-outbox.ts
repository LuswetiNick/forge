import { deepStrictEqual, equal, ok } from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import type { Client } from "pg";
import { withLocalDatabase } from "../src/local-connection";
import { projectCreatedEffectKey, runProjectOutboxForVerification } from "../src/project-outbox";
import { persistProjectCommand } from "../src/project-store";
import { accepted, caller, request } from "./event-store-concurrency";

const childPath = fileURLToPath(import.meta.url);
const beforeEffectExit = 61;
const afterEffectExit = 62;
type Mode = "before-effect" | "after-effect" | "lookup-error" | "resume";

async function runChild(eventId: string, mode: Mode) {
  const child = Bun.spawn([process.execPath, childPath, eventId, mode], {
    stdout: "pipe",
    stderr: "inherit",
    signal: AbortSignal.timeout(15_000),
  });
  const [status, output] = await Promise.all([child.exited, new Response(child.stdout).text()]);
  return { status, lines: output.trim().split("\n") };
}

async function snapshot(client: Client, eventId: string) {
  const { rows: [state] } = await client.query<{
    cursor: string; state: string; completed_at: string | null; receipt_id: string | null; applied_at: string | null;
  }>(`
    SELECT c.last_cursor::text AS cursor, o.state, o.completed_at::text,
      r.receipt_id, r.applied_at::text
    FROM public.outbox o
    CROSS JOIN public.event_clock c
    LEFT JOIN public.p0_fake_effect_receipts r ON r.effect_key = o.effect_key
    WHERE o.effect_key = $1
  `, [projectCreatedEffectKey(eventId)]);
  ok(state);
  return state;
}

async function verifyCompletion(observer: Client, eventId: string, invokesEffect: boolean) {
  const before = await snapshot(observer, eventId);
  const recovered = await runChild(eventId, "resume");
  equal(recovered.status, 0);
  const after = await snapshot(observer, eventId);
  const lines = invokesEffect ? ["invoke effect", "effect committed"] : [];
  equal(after.cursor, before.cursor);
  equal(after.state, "completed");
  ok(after.completed_at && after.receipt_id && after.applied_at);
  if (!invokesEffect) {
    equal(after.receipt_id, before.receipt_id);
    equal(after.applied_at, before.applied_at);
  }
  const result = { ok: true, value: { effectKey: projectCreatedEffectKey(eventId), completedAt: after.completed_at } };
  deepStrictEqual(recovered.lines, [...lines, JSON.stringify(result)]);
  deepStrictEqual(await runChild(eventId, "resume"), { status: 0, lines: [JSON.stringify(result)] });
  deepStrictEqual(await snapshot(observer, eventId), after);
  console.log(`Confirmed one receipt ${after.receipt_id} for event ${eventId}; cursor stayed at ${after.cursor}.`);
}

export async function verifyOutboxRecovery() {
  await withLocalDatabase(async (observer, version) => {
    console.log(`Outbox recovery on guarded PostgreSQL ${version}.`);
    const absent = await runChild(randomUUID(), "resume");
    deepStrictEqual(absent, { status: 1, lines: [JSON.stringify({ ok: false, code: "NOT_FOUND" })] });

    const first = accepted(await persistProjectCommand(request(), caller()));
    const pending = await snapshot(observer, first.eventId);
    deepStrictEqual(pending, {
      cursor: first.cursor, state: "pending", completed_at: null, receipt_id: null, applied_at: null,
    });
    deepStrictEqual(await runChild(first.eventId, "before-effect"), { status: beforeEffectExit, lines: ["invoke effect"] });
    deepStrictEqual(await snapshot(observer, first.eventId), pending);
    console.log("Child exited before calling the effect. The intent was still pending with no receipt.");
    await verifyCompletion(observer, first.eventId, true);

    const second = accepted(await persistProjectCommand(request(), caller()));
    deepStrictEqual(await runChild(second.eventId, "after-effect"), {
      status: afterEffectExit, lines: ["invoke effect", "effect committed"],
    });
    const interrupted = await snapshot(observer, second.eventId);
    ok(interrupted.receipt_id && interrupted.applied_at);
    equal(interrupted.cursor, second.cursor);
    equal(interrupted.state, "pending");
    equal(interrupted.completed_at, null);
    console.log("Child exited after the fake commit. An independent connection saw its receipt and a pending intent.");
    await verifyCompletion(observer, second.eventId, false);

    const third = accepted(await persistProjectCommand(request(), caller()));
    const beforeFailure = await snapshot(observer, third.eventId);
    await observer.query("BEGIN");
    try {
      await observer.query("LOCK TABLE public.p0_fake_effect_receipts IN ACCESS EXCLUSIVE MODE");
      deepStrictEqual(await runChild(third.eventId, "lookup-error"), {
        status: 1,
        lines: ["receipt lookup failed: 55P03", JSON.stringify({ ok: false, code: "OUTCOME_UNKNOWN" })],
      });
    } finally {
      await observer.query("ROLLBACK");
    }
    deepStrictEqual(await snapshot(observer, third.eventId), beforeFailure);
    console.log("Receipt lookup timed out on the PostgreSQL table lock. The worker did not invoke the effect.");
    await verifyCompletion(observer, third.eventId, true);
  });
}

if (import.meta.main) {
  const [eventId, mode, ...extra] = process.argv.slice(2);
  if (!eventId || extra.length || (
    mode !== "before-effect" && mode !== "after-effect" && mode !== "lookup-error" && mode !== "resume"
  )) {
    console.error("Invalid outbox verification worker arguments.");
    process.exit(1);
  }
  const result = await runProjectOutboxForVerification(eventId, {
    async beforeReceiptLookup(client) {
      if (mode === "lookup-error") await client.query("SET lock_timeout = '250ms'");
    },
    receiptLookupFailed(sqlState) {
      console.log(`receipt lookup failed: ${sqlState ?? "unknown"}`);
    },
    beforeEffect() {
      console.log("invoke effect");
      if (mode === "before-effect") process.exit(beforeEffectExit);
    },
    afterEffectCommit() {
      console.log("effect committed");
      if (mode === "after-effect") process.exit(afterEffectExit);
    },
  });
  console.log(JSON.stringify(result));
  if (!result.ok) process.exitCode = 1;
}
