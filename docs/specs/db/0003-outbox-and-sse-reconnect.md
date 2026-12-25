# 0003. Outbox recovery and SSE reconnect

**Date:** 2026-12-25

**Status:** In Progress

## Summary

Save a fake action as part of creating a synthetic project. Use a separate commit to record that the fake action happened so a fresh worker can tell whether to run it or finish recording it. Serve committed project changes over local HTTP and show that a disconnected reader can catch up from its last cursor.

## Context

`FOR-18` (`F0-006`) builds on [atomic project event persistence](0002-atomic-event-store.md). The owner has reviewed `FOR-17`. PostgreSQL already gives each event a cursor in commit order. This experiment tests how a worker and a reader can each recover from an interruption using that durable state.

This is local prototype evidence for `AT-FG-PLT-10` and `AT-FG-JOB-06` through `AT-FG-JOB-09`. Use the existing guarded PostgreSQL 18 cluster, Drizzle migrations, `pg` transactions and the Bun verification harness. No app route, real provider, new dependency, or deployment is needed.

## Requirements

1. **AC-1:** A newly accepted synthetic create records exactly one outbox intent in the same transaction as the event, cursor, head, projection and receipt. An identical retry returns the original result without adding an intent. A forced SQL failure after the intent insert leaves none of the writes visible and does not advance the cursor. Renames and preexisting facts have no new intent. Running migrations twice preserves existing data.
2. **AC-2:** A fresh worker process can recover after an exit before the fake effect and after an exit following the effect commit but preceding outbox completion. In both cases exactly one logical effect survives and the outbox completes. If receipt lookup fails, the worker reports `OUTCOME_UNKNOWN`, leaves the intent pending and does not invoke the effect.
3. **AC-3:** A real HTTP client can open an SSE stream with a consistent snapshot and cursor, disconnect after receiving an event, and reconnect with `Last-Event-ID`. It receives every subsequent committed event for that project in order, with no duplicates within that resumed stream. Replay also works without wake notifications, and a rolled back fact never appears.

## Options considered

1. **Separate PostgreSQL receipt and loopback HTTP server.** Uses two real commits and real streaming HTTP on the existing stack. It does not model an independent provider outage or the production web runtime.
2. **Separate fake service and an app route.** Exercises more service and framework behavior, but adds a process boundary to the provider and brings app routing ahead of owner authentication.
3. **One transaction for intent and fake completion.** Has the least setup, but cannot represent a successful effect that Forge has yet to observe. A memory based event stream would likewise hide reconnect and restart failures.

## Decision

Use option 1. Enqueue only for newly accepted project creates. If a receipt cannot be read, pause and allow a later manual reconciliation. An observed absence is enough to invoke this particular fake because it supports the same stable key on every call. A lookup error is never treated as absence.

## Rationale

The important distinction is who recorded what, and when. The journal shows what Forge committed. The outbox shows what Forge intended to do. The fake provider receipt shows what happened in a different transaction. A notification only says it may be time to look; the journal supplies the replay data.

## Feature design

### Data and transactions

| Record | Identity and relationship | Stored values |
|---|---|---|
| `public.outbox` | `effect_key text` primary key. `event_id uuid` required, unique and references `events.event_id` with restricted deletion. The event already owns the cursor. | `effect_type text` fixed to `project.created.fixture`; `state text` limited to `pending` and `completed`; nullable `completed_at timestamptz(3)` present exactly when completed. Check that the key is `project.created.fixture:` followed by `event_id` in canonical UUID text. |
| `public.p0_fake_effect_receipts` | `effect_key text` primary key. No foreign key to Forge tables, so the fake provider does not depend on Forge state. | `receipt_id uuid` required and unique, `applied_at timestamptz(3)` required. The insert is the entire synthetic action. |

Add the outbox in the first forward migration and the fake receipt in the second. Do not edit applied migrations or backfill. Insert the intent after the event, before final commit, with the current synthetic command path. Append continues to hold the existing clock lock. The intent does not take another cursor. A command receipt replay never enters the append path.

Use one manually invoked worker at a time. It takes the accepted create `eventId`, derives the stable effect key and reads exactly that intent. Report `NOT_FOUND` for an absent intent and return the recorded completion for an already completed intent. For a pending intent, first read the fake receipt on a separate guarded connection. If it exists, use it without invoking the effect. If absent, insert it on the fake provider connection, using a new UUID and the database clock. On a key conflict, read the original receipt in a new statement. If the result cannot be confirmed, report `OUTCOME_UNKNOWN` and leave the intent pending. After a confirmed receipt, update the outbox where the key matches and state is still `pending`, and set `completed_at` with the database clock. If completion is uncertain, a new worker reads it again. No automatic retry, scanner, lease or provider integration is required for this single worker experiment.

### Local event stream

| Surface | Input | Output and errors |
|---|---|---|
| Harness `GET /events/:projectId` | Canonical UUID for the one project bound to the server. Optional `Last-Event-ID` as canonical positive PostgreSQL bigint decimal text. | `text/event-stream` with no caching. Return `404` outside the fixture scope or for an absent project; `400` for malformed cursors or a cursor that does not identify a committed fact for the scoped project. If initial database reads fail, return `503` before streaming. After streaming starts, close on read failure so the client can resume. |

Bind only to `127.0.0.1` on an ephemeral port in the verification process, for the one synthetic fixture. Do not mount the route in Next.js. This is a harness boundary; product SSE still requires owner authorization.

Without `Last-Event-ID`, read the validated project projection and its head cursor in one statement, then send a `snapshot` frame with that cursor as its `id` and `{ id, name, version }` from the projection. With `Last-Event-ID`, verify that it names a committed event of the fixture and start after it without sending a new snapshot. Use the existing safe decimal conversion for all cursor reads and comparisons. Query events for the fixture with `cursor > lastSent` ordered by `cursor`, at most 32 rows per batch. For each valid decoded fact, send its `project.created` or `project.renamed` type and cursor as SSE fields and only `{ projectId, name, version }` as JSON data. Use the committed row and its decoded fact for every field. Global cursor gaps from other projects are normal. A reconnect starts at the last frame the client actually processed, which can be earlier than the last frame the server wrote.

Send a fixed, empty PostgreSQL notification on `forge_p0_project_events` inside the append transaction. A dedicated guarded `LISTEN` connection may wake reads after commit. Read immediately after sending the snapshot or validating the resume cursor, then poll every 250 ms when caught up, whether the listener is healthy or not. Keep one drain active per stream and bound buffered work to a page. While idle, send an SSE comment heartbeat every 5 seconds without an `id`. On disconnect or harness shutdown, cancel timers and release connections. Polling without a listener is an explicit verification mode.

### Value sources and verification

| Value | Source |
|---|---|
| Intent and logical action identity | The newly accepted create event ID and fixed fixture effect type. |
| Fake result and completion | The committed fake receipt row proves the action. PostgreSQL supplies both the receipt time and the later outbox completion time. |
| Snapshot and replay position | The head cursor in the snapshot query, or the validated `Last-Event-ID` on resume. Each later frame advances to the cursor of its own committed event. |

The build plan below ties each verification run to its acceptance criterion. For the polling probe, commit another event after the resumed stream has drained its initial backlog with notifications disabled. This proves that the periodic read works as well as initial replay.

## Build plan

1. **Increment A, atomic intent (`AC-1`).** Add the outbox schema and first migration for this slice in `packages/db/migrations/`. Wire the insert into `packages/db/src/project-store.ts`. Extend the guarded migration and append verification to inspect the new table, compare existing rows, and observe a failed transaction after all writes. Run workspace typecheck and tests plus the real PostgreSQL checks. Stop for owner review.
2. **Increment B, recovery (`AC-2`).** Add the synthetic provider receipt table in its own forward migration so each increment is independently testable. Add a manual worker and a guarded verifier that starts child workers one at a time. Exit a child before the effect call and, in a separate fixture, after the confirmed fake provider commit but before the outbox update. Before restarting, observe the intent and receipt from a separate connection. Assert that the second case reconciles without invoking the effect again. Force a receipt lookup error, verify no invocation or completion, then restore access and recover. Record observed results and stop for owner review.
3. **Increment C, reconnect (`AC-3`).** Add the scoped read and notification to `packages/db` and serve it from the loopback harness under `packages/db/scripts/`. Read an initial snapshot and one new event, close the HTTP connection, then commit multiple scoped events and one unrelated event while disconnected. Also force a rollback and verify the failed fact does not appear, even if its cursor is later reused. Resume using the acknowledged cursor, including with the listener disabled. Exercise a boundary commit, a replay larger than one page, malformed cursors and a different project. Run the earlier PostgreSQL scenarios again and record actual evidence, cleanup and lessons.

## Consequences

Existing synthetic data and the original volume stay in place. Each run uses fresh fixture IDs. Stop the local listener and worker processes and remove only the harness scratch files after recording the results. Keep the new synthetic database rows with the prior journal evidence; do not truncate or reset cursors.

The fake receipt proves recovery at two commit boundaries on one cluster. It cannot qualify a live provider, independent outages, or production worker concurrency. The loopback stream proves the HTTP resume contract and polling fallback. Product authorization, retention, worker leases and fencing belong to later slices.

## Follow-up

Record accepted decisions in the ADR and observed results in `docs/verification/phase-0.md` as each increment passes. Take the evidence and learning notes into `FOR-19`. Keep Phase 0 Gate A and canonical acceptance statuses tied to their own sign off.
