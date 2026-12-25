import { randomUUID } from "node:crypto";
import { parseProjectId } from "@forge/events/project";
import { DatabaseError, type Client } from "pg";
import { LocalTargetRefused, withLocalDatabase } from "./local-connection";

export const projectCreatedEffect = "project.created.fixture";

export function projectCreatedEffectKey(eventId: string): string {
  return `${projectCreatedEffect}:${eventId}`;
}

type FailureCode = "INVALID_EVENT_ID" | "NOT_FOUND" | "LOCAL_TARGET_REFUSED" | "STORE_UNAVAILABLE" | "OUTCOME_UNKNOWN";
type Result =
  | { ok: true; value: { effectKey: string; completedAt: string } }
  | { ok: false; code: FailureCode };

type VerificationHooks = {
  beforeReceiptLookup?: (client: Client) => Promise<void>;
  receiptLookupFailed?: (sqlState: string | undefined) => void;
  beforeEffect?: () => void;
  afterEffectCommit?: () => void;
};

type Completion = { completed_at: string | null };

async function readIntent(client: Client, effectKey: string): Promise<Completion | undefined> {
  const { rows: [intent] } = await client.query<Completion>(`
    SELECT completed_at::text FROM public.outbox WHERE effect_key = $1
  `, [effectKey]);
  return intent;
}

async function readFakeReceipt(client: Client, effectKey: string) {
  const { rows: [receipt] } = await client.query<{ receipt_id: string }>(`
    SELECT receipt_id FROM public.p0_fake_effect_receipts WHERE effect_key = $1
  `, [effectKey]);
  return receipt;
}

async function confirmEffect(client: Client, effectKey: string, hooks?: VerificationHooks): Promise<boolean> {
  await hooks?.beforeReceiptLookup?.(client);
  try {
    if (await readFakeReceipt(client, effectKey)) return true;
  } catch (error) {
    hooks?.receiptLookupFailed?.(error instanceof DatabaseError ? error.code : undefined);
    throw error;
  }

  hooks?.beforeEffect?.();
  // This standalone insert commits on the fake provider connection before Forge records completion.
  const inserted = await client.query(`
    INSERT INTO public.p0_fake_effect_receipts (effect_key, receipt_id, applied_at)
    VALUES ($1, $2, clock_timestamp())
    ON CONFLICT (effect_key) DO NOTHING
  `, [effectKey, randomUUID()]);
  if (inserted.rowCount === 1) {
    hooks?.afterEffectCommit?.();
    return true;
  }

  // A new statement can see the original receipt even if the conflicting insert had to wait.
  return (await readFakeReceipt(client, effectKey)) !== undefined;
}

async function runOutbox(eventId: unknown, hooks?: VerificationHooks): Promise<Result> {
  const parsed = parseProjectId(eventId);
  if (!parsed.ok) return { ok: false, code: "INVALID_EVENT_ID" };
  const effectKey = projectCreatedEffectKey(parsed.value);

  let intent;
  try {
    intent = await withLocalDatabase(client => readIntent(client, effectKey));
  } catch (error) {
    return { ok: false, code: error instanceof LocalTargetRefused ? "LOCAL_TARGET_REFUSED" : "STORE_UNAVAILABLE" };
  }
  if (!intent) return { ok: false, code: "NOT_FOUND" };
  if (intent.completed_at !== null) return { ok: true, value: { effectKey, completedAt: intent.completed_at } };

  try {
    if (await withLocalDatabase(client => confirmEffect(client, effectKey, hooks))) {
      const completedAt = await withLocalDatabase(async client => {
        const { rows: [updated] } = await client.query<Completion>(`
          UPDATE public.outbox SET state = 'completed', completed_at = clock_timestamp()
          WHERE effect_key = $1 AND state = 'pending'
          RETURNING completed_at::text
        `, [effectKey]);
        return (updated ?? await readIntent(client, effectKey))?.completed_at;
      });
      if (completedAt) return { ok: true, value: { effectKey, completedAt } };
    }
  } catch (error) {
    if (error instanceof LocalTargetRefused) return { ok: false, code: "LOCAL_TARGET_REFUSED" };
    // An unavailable receipt or an unconfirmed write cannot authorize another action.
  }
  return { ok: false, code: "OUTCOME_UNKNOWN" };
}

export function runProjectOutbox(eventId: unknown): Promise<Result> {
  return runOutbox(eventId);
}

export function runProjectOutboxForVerification(eventId: unknown, hooks: VerificationHooks): Promise<Result> {
  return runOutbox(eventId, hooks);
}
