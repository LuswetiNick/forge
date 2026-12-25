# 0002. Atomic project event store

**Status:** In Progress

**Date:** 2026-12-24

## Summary

Store one project change and its retry result together in PostgreSQL. A retry gets the original answer even if the project has changed since. You can rebuild the project view from the journal, and the global cursor tells you the order in which changes became visible.

## Context

`F0-005` extends the project contract merged in PR #3 at `8c65e89`. The pure functions can decide and replay facts, but two callers can still read the same version, and a lost connection can hide a successful commit. This slice proves what happens in those cases on the existing local PostgreSQL 18 cluster.

Database Schema Design v1.1 sections 4.3 and 5 govern the journal and transaction. Implementation Plan section 15.1 places outbox and SSE in `F0-006`. This design covers local evidence for `TR-EVT-01` through `TR-EVT-03`, `DB-01` through `DB-03`, and the project prototype behind `AT-FG-JOB-04` and `AT-FG-JOB-05`. It does not advance those canonical acceptance statuses or close Phase 0 Gate A.

## Requirements

You can demonstrate that exactly one accepted change survives contention, that a retry identifies that change, and that the current view can be recovered from committed facts.

1. **AC-1:** One additive migration creates the five tables and seeds one clock row. Applying it twice through the guarded runner preserves the original migration record, fixture and any existing clock value.
2. **AC-2:** Valid create and rename requests atomically write one event, head, projection and accepted receipt. The stored fact round trips through the existing codec. Invalid or rejected requests leave no new durable state.
3. **AC-3:** Real concurrent writers to the same version or the same missing stream yield one accepted write and one stale result when their keys differ. Identical concurrent requests return the same accepted outcome. A conflicting fingerprint rejects before version evaluation, and an identical retry still succeeds after the stream advances.
4. **AC-4:** A database error after partial writes rolls back every change, including the cursor increment. The same key can be reused after rollback. An unknown commit result can be resolved with the original key without creating a second event.
5. **AC-5:** Writers to different streams cannot expose a later cursor before an earlier transaction commits or rolls back. Cursors round trip as decimal text above the JavaScript safe integer limit, and stream versions cannot silently round.
6. **AC-6:** An isolated projection rebuilt from ordered journal facts equals the current view. A failed rebuild publishes nothing. After a database restart on the existing volume, a new guarded connection reads the same state and returns the original receipt.

## Options considered

1. **Receipt, stream row and singleton clock in one transaction.** This provides explicit wait points, durable retries and commit ordered visibility. All writers do share one clock row.
2. **Optimistic insert on the event version alone.** This removes explicit per stream locking for the common case. A unique conflict can reject a loser, but first stream creation and durable retry handling still need a transaction protocol. It does not establish cross stream commit order.
3. **One table lock for all appends.** This is easy to explain and could serialize commits, but a slow replay on one project would block every other write from the beginning. A bare sequence is also simpler to allocate, but a later allocated number could commit before an earlier one.

## Decision

Recommend option 1. Use the existing `pg` client for parameterized transaction statements so you can see exactly where locks are acquired. Use Drizzle schema definitions, generation and the existing migration runner. Keep this in `@forge/db`. Reuse `parseProjectCommand`, `parseProjectEventContext`, `parseProjectEvent`, `decideProject`, `applyProjectEvent` and `replayRawProject`. Core and the existing version 1 fact schemas stay unchanged.

## Rationale

The receipt must win before version checking to make a retry safe after a lost response. The stream row lets you hold a consistent per project view while allowing different streams to do their validation in parallel. Taking the global clock lock last limits the time every other successful append must wait.

## Feature design

### Tables and migration

All names below are in `public` unless noted. Columns are `NOT NULL` unless marked nullable. Keep descriptive constraint names so errors can be classified by name. Foreign keys restrict deletion and use no cascade.

| Table | Columns, constraints and indexes | Authority |
|---|---|---|
| `stream_heads` | `stream_id uuid` primary key, `stream_kind text` checked equal to `project`, `version bigint DEFAULT 0` in `0..9007199254740991`, `last_cursor bigint DEFAULT 0` nonnegative. Check that version and cursor are zero together or both positive. The cursor has no foreign key because `0` is the transient empty stream sentinel. | The writer locks this row before replay. A head can be verified from the journal. No version `0` head may survive commit. |
| `events` | `event_id uuid` primary key, `stream_id uuid` foreign key to heads, `stream_version bigint` in `1..9007199254740991`, `cursor bigint` unique and positive, `type text` checked to `project.created` or `project.renamed`, `schema_version integer` positive, `at timestamptz(3)` finite and within UTC years `0001..9999`, `actor_kind text` checked to `system`, `actor_id text` checked to `phase-0-fixture`, `request_id uuid`, nullable `causation_id uuid` referencing `events.event_id`, nullable `correlation_id uuid`, `payload jsonb` checked to be an object with `octet_length(payload::text) <= 1024`. Unique `(stream_id, stream_version)` serves ordered stream reads. Index `type` and `request_id`; add a partial index on nonnull `correlation_id`. No unique constraint on event `request_id`. | The journal is authoritative for the project name and version. The application only inserts. This slice always writes null causation and correlation. |
| `event_clock` | `singleton boolean DEFAULT true` primary key, checked true. `last_cursor bigint DEFAULT 0` nonnegative. Seed exactly `(true, 0)` in the migration. | The writer updates this row in its append transaction. Never recover it by advancing from a bare sequence or resetting it from a projection. |
| `command_receipts` | `actor_key text` checked to `system:phase-0-fixture`, `scope_key text` checked to the `project:` prefix followed by a canonical lowercase UUIDv4, `idempotency_key text` checked to canonical lowercase UUIDv4, `fingerprint text` checked to 64 lowercase hex digits. Composite primary key `(actor_key, scope_key, idempotency_key)`. `request_id uuid` nullable and unique, `outcome jsonb` nullable and an object when present, `committed_at timestamptz(3)` nullable. Check that all three are null for a claim, or all three are present for an accepted receipt. No foreign key to an event or a head. The scope is claimed before any head exists. | The receipt is authoritative for retry results. A null claim is private to the creating transaction. Finalize once by updating the claimed row; accepted receipts are never updated by the application. No expiry or eviction in this slice. |
| `project_projections` | `project_id uuid` primary key and foreign key to heads, `name text` with `char_length` in `1..120`, `version bigint` in `1..9007199254740991`. | One current row per committed project. The reducer supplies the name and version. The database checks basic shape; the codec enforces the precise UTF16 name rule. |

The future migration is `packages/db/migrations/0001_atomic_event_store.sql`, with `0001_snapshot.json` and one appended entry in `meta/_journal.json`. Create clock and seed it, then heads, events, receipts and projections in dependency order. Let Drizzle Kit generate the tables and indexes. Review the SQL and add the clock seed to the new migration before its first application. Preserve the existing fixture definition, SQL, snapshot and migration history. Do not backfill, truncate, drop or reset anything. A second run must skip the migration rather than rerun the seed.

The existing local bootstrap role owns the prototype tables, as it does the fixture. Run migration, append, reads, rebuild and test observer sessions through `withLocalDatabase`. Keep the fixed loopback target and the database, role, cluster name and PostgreSQL major checks on every connection. Pass no alternative database URL and add no credential input. Set no production grants here. A future deployment needs a separate migration owner, a writer with journal insert and select only, a restricted projection reader, and a separately authorized recovery role. The single local role can edit history through direct SQL; this slice proves application behavior, not privilege isolation.

### Data contracts and value sources

| Operation or value | Contract and source |
|---|---|
| `persistProjectCommand` | Internal `@forge/db` function. Takes `{ idempotencyKey, command }` plus the trusted caller context separately. Reject extra request envelope fields. Parse the command with `parseProjectCommand` and the key as canonical lowercase UUIDv4 using `parseProjectId`. Require the exact synthetic actor `{ kind: "system", id: "phase-0-fixture" }` from the local harness. No caller provided actor inside the command. |
| Receipt identity | `actor_key = "system:phase-0-fixture"` from validated context. `scope_key = "project:" + command.projectId`. The caller creates and keeps a key for one intent in that scope, including the original project ID for creation. A different project is a different scope. A rollback releases a claim. |
| Fingerprint | Encode `JSON.stringify(["forge.project.command.v1", command.type, command.projectId, command.expectedVersion, command.name])` as UTF8 and digest with the standard SHA-256 library function. Store lowercase hex without a prefix. Zod supplies the trimmed name, and exact field order and types come from the array. Whitespace trimmed by the codec does not change identity. Different normalized names, types or expected versions do. Exclude the key, actor fields already in the receipt scope, all generated IDs, timestamps and cursor. Retain this encoder while version 1 receipts exist. |
| Proposed fact | Command type and normalized name come from the decoded command; stream ID and next version come from the locked journal state. The local harness supplies a synchronous metadata function returning a fresh event UUID, a fresh request UUID and canonical UTC time for new work. Combine these with the already validated actor and validate with `parseProjectEventContext` before deciding. Retries with an accepted receipt never call the function. |
| Accepted outcome | `{ projectId, eventId, requestId, streamVersion, cursor }`. `projectId`, `eventId`, `requestId` and `streamVersion` come from the accepted fact; `cursor` is a positive decimal string returned by the clock update. Store this exact object in `outcome`; `request_id` matches its `requestId`. An identical retry returns the saved object verbatim by value, with no refreshed cursor, generated IDs or retry flag. Validate exact shape, canonical UUIDs, safe positive stream version, valid cursor and scope and request ID agreement when reading it. |
| Stored event mapping | Store the envelope fields in their named columns. On read, map actor columns into `actor`, return `at` in canonical UTC millisecond format, convert `stream_version` safely and keep `payload` as unknown until decoded. Pass only the version 1 domain fact fields to `parseProjectEvent`. Keep `cursor`, `causation_id` and `correlation_id` at the storage boundary. Use the raw replay callback to map and decode each row in order; do not predecode the whole result. |
| `readProjectProjection(projectId)` | Guarded point read. Validate the ID using `parseProjectId`. Return `{ id, name, version }` from the projection or `null` when no head exists. Use one SQL statement joining the requested head to its projection; a committed head without a row, a zero head or a version mismatch is `PROJECTION_MISMATCH`. There is no cursor feed or HTTP surface. |
| `rebuildProjectProjections()` | Guarded local maintenance function. Returns `{ projectCount }` from the number of staged project rows published on commit. It does not decide commands or write events, receipts, heads or clock values. |

Use `pg` values cast to text at query boundaries for `bigint`, or the native bigint mode in Drizzle schema definitions. Parse canonical nonnegative decimal text to `bigint` and range check against PostgreSQL's signed maximum `9223372036854775807`. For domain versions check `0..9007199254740991`, and require positive values for events and projections before `Number()` conversion. Keep cursors as `bigint` for comparisons or as canonical decimal text at output boundaries. Never parse a cursor as `number`, put a JavaScript `bigint` in JSON, or override the driver parser globally. For the UTC field, format the database timestamp at UTC with explicit millisecond precision before validation. `committed_at` is the database wall time when the receipt is finalized, not a cursor or a proof of exact commit time.

### Transaction and lock order

Use `READ COMMITTED` on one checked `pg` connection for each command. Each new SQL statement sees changes already committed when it starts. Use explicit `BEGIN`, `COMMIT` and `ROLLBACK`. A rejected result exits through rollback even if it comes from a pure function. A new write returns accepted only after a `COMMIT` command tag. No separate invariant locks are needed for name changes on one project.

1. Validate the request and trusted actor, normalize the command and compute the fingerprint before opening the transaction.
2. Claim the receipt with `INSERT ... ON CONFLICT (actor_key, scope_key, idempotency_key) DO NOTHING RETURNING ...`. The unique key makes a contender wait for an uncommitted claim. When the insert returns nothing, use a **new statement** to read the committed receipt by that key. A single statement with a fallback select could still use a snapshot taken before the competing commit. An identical fingerprint and valid finalized outcome returns the stored result without touching the stream. A different fingerprint returns `IDEMPOTENCY_CONFLICT`. A missing or incomplete committed receipt is an integrity failure. If the prior transaction rolled back, the contender can acquire the claim and proceed.
3. For a new claim, issue `INSERT ... ON CONFLICT (stream_id) DO NOTHING` for the head with version and cursor `0`, even for an existing stream. Then in a new statement `SELECT ... FOR UPDATE` by ID. The primary key serializes simultaneous creation, and the row lock protects the next version. Use the current head version for `STALE_VERSION`. A missing project with a rename at version `0` reaches the core and rejects as `PROJECT_NOT_FOUND`; no empty head remains.
4. Read this stream by `ORDER BY stream_version` under the head lock. Use sequential raw replay to rebuild state from absence. Check that version `0` means empty history, otherwise the replayed version and final event cursor match the head and cursors increase within the stream. Surface invalid data without using the projection as command input.
5. Obtain and validate the new event context; call `decideProject`. Validate the proposed fact with `parseProjectEvent`, then run `applyProjectEvent`. Any rejection or malformed internal fact rolls back before cursor allocation.
6. Allocate the cursor with `UPDATE public.event_clock SET last_cursor = last_cursor + 1 WHERE singleton = true AND last_cursor < 9223372036854775807 RETURNING last_cursor::text`. The update takes the singleton row lock and holds it until commit or rollback. A fresh locked read after a zero row update distinguishes a missing row from exhaustion. After this point do only the local statements needed to finish the write.
7. Insert the event. Update the locked head to the fact's version and cursor, requiring exactly one row at the old version. Insert or update the projection from the reducer result. Finalize exactly one claimed receipt with the request ID, stored outcome and `clock_timestamp()`, requiring its outcome still be null. Commit. A later allocator cannot obtain its cursor until this transaction ends. On rollback neither the increment nor any of the four writes survives.

Lock order is **receipt key, stream head table through insert, stream head row, event clock row, then final writes**. One command takes one receipt and one stream head. A recovery that needs the head table lock acquires it first and never locks receipts or the clock. Do not add provider calls or remote effects inside these transactions.

```mermaid
sequenceDiagram
    participant L as Local caller
    participant D as Guarded database adapter
    participant P as PostgreSQL
    participant C as Pure project core
    L->>D: Command and stable key
    D->>D: Validate actor and command, fingerprint
    D->>P: BEGIN READ COMMITTED and claim receipt
    alt Finalized receipt exists
        D->>P: Read receipt in a new statement
        D->>P: End transaction
        D-->>L: Saved outcome or key conflict
    else New claim
        D->>P: Insert head if absent, then lock head
        D->>P: Check version and read ordered journal
        D->>C: Replay, decide and apply
        alt Rejected or invalid history
            D->>P: ROLLBACK
            D-->>L: Typed failure
        else Valid proposed event
            D->>P: Update singleton clock and hold its lock
            D->>P: Write event, head, view and receipt
            D->>P: COMMIT
            D-->>L: Accepted outcome after confirmation
        end
    end
```

### Errors and recovery

Return `{ ok: true, value }` or `{ ok: false, code, ...safeDetails }`. Never return raw SQL, payloads, fingerprints, credentials or driver errors.

| Codes | Meaning and response |
|---|---|
| `INVALID_REQUEST`, `INVALID_COMMAND`, `INVALID_IDEMPOTENCY_KEY`, `INVALID_ACTOR`, `INVALID_PROJECT_ID` | Shape, key, actor or read ID failed validation. Correct the input before retry. No database writes. |
| `STALE_VERSION`, `PROJECT_NOT_FOUND`, `PROJECT_ALREADY_EXISTS`, `NAME_UNCHANGED`, `VERSION_LIMIT` | Preserve the core rejection codes. The adapter may reject stale before replay and report exact safe `expectedVersion` and `actualVersion`. Reload and decide whether to submit a new intent with a new key. |
| `IDEMPOTENCY_CONFLICT` | The key was already accepted for a different fingerprint in this actor and project scope. Keep the original key for the original intent. |
| `HISTORY_INVALID`, `STORE_INTEGRITY`, `PROJECTION_MISMATCH` | Bad stored fact or transition, inconsistent head or receipt, or missing or mismatched view. `HISTORY_INVALID` includes stream ID, failing zero based event index, and safe codec or reducer code when available. `STORE_INTEGRITY` also covers malformed generated context or fact, impossible `WRONG_STREAM` from decision, missing clock, unexpected constraint failures and inconsistent row counts. Stop blind retry; inspect, and rebuild only from valid history. |
| `CURSOR_LIMIT` | Singleton exists but its counter reached PostgreSQL's signed limit. Stop writes and review the store. Never reset the counter. |
| `LOCAL_TARGET_REFUSED`, `STORE_UNAVAILABLE`, `TRANSACTION_RETRYABLE` | Identity check failed, database could not be reached, or PostgreSQL reports a known aborted deadlock, serialization failure or lock or statement timeout before commit. Roll back when possible and close the client. No automatic retry in this slice. A caller may retry the unchanged request with its original key after the known transient condition clears. |
| `COMMIT_UNKNOWN` | A connection failure occurred once `COMMIT` was attempted and no definitive server response was received. Discard the client; do not report rollback or regenerate the intent. |

For an unknown commit, retry the exact original normalized command and key on a new guarded connection. Use the same claim protocol, which waits for an in flight original transaction to resolve. A durable receipt returns the original result. If the original rolled back, the retry can claim the key and run the normal checks; it may now be stale because of a different command. An unlocked receipt lookup that finds nothing cannot distinguish rollback from a transaction still in flight. If the database remains unreachable, keep the outcome unknown. Once a valid accepted receipt has been read, its result is already known even if ending that read transaction loses the connection.

Connection cleanup is separate from transaction outcome. Record a confirmed `COMMIT` or a validated existing receipt before closing the client. If `client.end()` fails, report a sanitized cleanup warning separately and preserve that confirmed result. A cleanup error must also preserve any earlier rollback, rejection or unknown commit result. It must never turn a confirmed commit into `COMMIT_UNKNOWN`, trigger a retry or cause the client to be reused.

### Projection rebuild

Open a separate guarded transaction with `BEGIN ISOLATION LEVEL READ COMMITTED`. Take `LOCK TABLE public.stream_heads IN SHARE ROW EXCLUSIVE MODE` before reading any head or journal rows. The writer's unconditional head insert takes a conflicting table lock before its row lock, so a running append finishes first or waits for the rebuild. The rebuild reads in new statements after acquiring the lock, so it sees any writer that committed while it was waiting. Rebuilds also exclude each other. Plain readers keep seeing the prior committed view.

Create an empty temporary staging table with the projection columns and primary key, `ON COMMIT DROP`. Replay project streams in ascending `stream_id` order using the same stored fact mapper and head checks. A committed head at `0` is an integrity failure even if its journal is empty. Stage each reducer result. If any stream fails, roll back. After verifying every stream, upsert all staged rows into the projection in one statement, check the affected row count and commit. Do not delete projection rows. A projection with no valid head is an integrity failure, not a row to discard. Staging produces a fresh isolated view even if the live view already contains rows. Preserve journal, receipt, head and clock contents during recovery. If the rebuild commit response is lost, report `COMMIT_UNKNOWN` and let the owner rerun the rebuild from the journal on a fresh guarded connection. Rebuilding twice does not append a fact.

## Acceptance test matrix

Run these scenarios on real PostgreSQL 18 using the guarded connection helper for each writer and observer. Use fresh synthetic project and request identifiers per run and a fixed clock fixture. Run the scenarios serially except where a race is the subject of the test. Keep fixture rows and compare per scope plus clock deltas. Run only while no other person or process is writing to this disposable event store.

For contention tests, use promises as explicit gates at named transaction stages. Capture each connection's backend PID. Before releasing the first writer, the observer must see it in the second writer's `pg_blocking_pids` result for the intended statement. Bound gate and observer waits below the configured statement timeout and release gates in `finally`. A timeout fails with the stage and safe SQLSTATE. Sleeps and elapsed time are not evidence that a lock was held.

| Case | Setup and expected evidence | Criteria |
|---|---|---|
| Migration and guard | Verify the cluster identity, record existing fixture rows and history, apply the new migration twice, compare history and fixtures, inspect constraints and exact singleton seed on the first application. Reruns preserve a clock that has already advanced. | `AC-1` |
| Create and rename | Check both outcome objects, journal facts and the view at each version. Use decreasing event times. Compare the codec output with the proposed facts. Invalid actor, malformed command and rename of an absent project leave no receipt, head, projection or cursor change. | `AC-2` |
| Conflicting versions | Hold writer A after locking a created stream. Start B with the same expected version and a different key. Observe blocking, release A, assert one append and a `STALE_VERSION` at B. B has no accepted receipt. | `AC-3` |
| Concurrent first create | Hold A after inserting the new head; B creates the same project with a different key. Observe the conflict, commit A, and check one head at `1`, one event, one projection and one accepted receipt. B is stale. | `AC-3` |
| Concurrent identical keys | Hold A after claiming the receipt and start B on the same key and normalized command. Observe the receipt claim wait. Both results match and only one event is stored. B never requests new metadata. | `AC-3` |
| Conflict and advanced retry | Create, rename and advance the stream. Retry creation with equivalent trimmed input and get its original outcome. Retry the same creation key with a changed name or expected version and get `IDEMPOTENCY_CONFLICT`, even with a stale version. | `AC-3` |
| Rollback and reuse | Force a real SQL error after clock, event, head, projection and receipt writes but before commit. Once the failed transaction ends, an observer finds no new rows or clock advance. Repeat the identical request using the same key; one commit now survives. Also exercise a losing concurrent claim whose predecessor rolls back. | `AC-4` |
| Lost response recovery | In a harness test, commit using the real database then deliberately withhold the acknowledgement from the caller. On a fresh guarded connection the identical request returns the persisted outcome. Also cover a rolled back first attempt and assert the same key executes once. This tests reconciliation; it does not claim to reproduce every wire failure. | `AC-4` |
| Cleanup after a known outcome | Inject a close failure at the harness boundary after a real confirmed commit and after a valid receipt lookup. Each call preserves the same accepted result and reports cleanup separately. Also inject a close failure after a known rejection and confirm it preserves the rejection code. | `AC-4` |
| Commit cursor order | Hold A after clock allocation on stream A. Observe B blocked on clock allocation for stream B and an observer seeing neither fact. Commit A, pause B after allocation, and observe A but not B. Release B and verify the adjacent cursors. In a separate run roll back A and verify B takes the next committed cursor. | `AC-5` |
| Exact integers | In a guarded read only SQL probe, round trip bigint values `9007199254740991`, `9007199254740992` and `9223372036854775807` without moving the clock. Accept only the first as a stream version and preserve all three as cursor text. Verify the schema rejects a version above the safe bound using an attempted insert into a fresh synthetic stream in a transaction that rolls back. | `AC-5` |
| Rebuild equality | Capture prebuild projection rows, rebuild from empty temporary staging, compare every project ID, name and version, and compare journal, head, clock and receipt observations before and after. Deliberately drift one newly created synthetic projection in a dedicated test and verify repair. | `AC-6` |
| Writer blocks rebuild | Hold a writer after its final writes and before commit. Start the rebuild and use a third guarded connection to prove the rebuild is blocked on the head table lock. The ordinary reader completes and sees the old projection. Commit the writer. Verify the rebuild includes the newly committed fact and that the visible projection does not revert. | `AC-6` |
| Rebuild blocks writer | Drift one new synthetic projection so old and rebuilt values differ. Hold the rebuild after the publish upsert and before commit. Prove a second connection's writer is blocked at head insert. An ordinary reader on a third connection completes and sees the old value while the rebuild is held. Commit the rebuild, then hold the writer after it acquires its head lock and before its projection write. Verify the reader now sees the rebuilt value. Release the writer and verify its append advances the version and view once. | `AC-6` |
| Rebuild failure | Fail after staging the first of two streams with an injected invalid row passed to the normal decoder, and in a separate run execute a failing SQL statement after the publish upsert and before commit. In both runs an observer sees the original live projection, including after rollback. Never edit existing journal rows for fault injection. | `AC-6` |
| Restart | Commit a synthetic create and rename, save their outcomes and server start time, close all test sessions and restart only the existing PostgreSQL service. Reconnect with the same guard, prove the server start time changed, and verify the journal, head, view and original receipt. Retry the create despite the later rename and confirm no new event. | `AC-6` |

## Build plan

These commands are for implementation after approval. They were not run while drafting. The approach starts with the existing fixture and expands through one genuine append before adding the failure cases.

| Increment | Exact files and work | Verification and stopping point |
|---|---|---|
| **A. Journal schema and migration** | Extend `packages/db/src/schema.ts`. Add `packages/db/migrations/0001_atomic_event_store.sql` and `packages/db/migrations/meta/0001_snapshot.json`; append to `packages/db/migrations/meta/_journal.json`. Extend `packages/db/scripts/verify.ts` to expect the reviewed migration history, preserve its existing prefix, inspect five tables and compare first and second runs. Keep its connection and fixture actions. | `bun run db:generate --name=atomic_event_store`; review generated SQL and the added seed before `bun run db:verify connection` and `bun run db:verify migrate`. Verify `AC-1`, run `bun run typecheck`, then stop with migration history and fixture evidence. Risk: older verification assumes exactly one history row. |
| **B. Atomic command persistence** | In `packages/db/package.json` add the existing core and events workspaces as local dependencies; refresh `bun.lock`. In `packages/db/src/local-connection.ts` allow a typed return from the existing guarded callback without weakening checks. Add `packages/db/src/project-journal.ts` for row conversion and replay, and `packages/db/src/project-store.ts` for command validation, receipt, clock and transaction statements. Add `packages/db/scripts/verify-event-store.ts` with a `basic` scenario. Add `db:verify-event-store` in root `package.json` pointing to that script. | `bun install --frozen-lockfile --ignore-scripts` after refreshing the lock; `bun run typecheck`; `bun run test`; `bun run db:verify-event-store basic`. Stop when `AC-2` is demonstrated. Risk: returning a typed failure without rollback could leak a claim. |
| **C. Concurrency, idempotency and rollback** | Add `packages/db/scripts/event-store-concurrency.ts` for barriers, the observer and concurrency fixtures; expose `concurrency` through `packages/db/scripts/verify-event-store.ts`. In `packages/db/src/project-store.ts`, keep test stage hooks private to the verification harness entry path. Hook after receipt claim, head acquisition, clock allocation and final writes. Use the already guarded transaction client to trigger the deliberate SQL failure; no generic transaction framework. | `bun run db:verify-event-store concurrency` twice with independent synthetic IDs; `bun run typecheck`; `bun run test`. Stop with observed blocker relationships, row deltas and safe errors for `AC-3`, `AC-4` and `AC-5`. Risk: a race test without a verified blocking point may pass without racing. |
| **D. Projection recovery, restart durability and final verification** | Add `packages/db/src/project-projection.ts` for the point read and rebuild. Add `packages/db/scripts/event-store-recovery.ts` for staging, projection and restart checks; expose `recovery`, `restart-write <evidence-path>` and `restart-read <evidence-path>` through `packages/db/scripts/verify-event-store.ts`. The write command exclusively creates a local scratch file of synthetic IDs, key, original outcomes and server start time; the read command validates that file and never writes to it. Append actual `AC-1` through `AC-6` results to `docs/verification/phase-0.md` and observed lessons to `docs/learning/0005-atomic-event-store.md`. | `bun run db:verify-event-store recovery`; `bun run db:verify-event-store restart-write <evidence-path>`; `env -u FORGE_DB_PASSWORD docker compose --env-file .env.db.local -f infra/compose.yaml restart postgres`; wait for that same service to report healthy, then `bun run db:verify-event-store restart-read <evidence-path>`. Rerun `bun install --frozen-lockfile --ignore-scripts`, `bun run typecheck`, `bun run test` and `bun run build`. Stop with `AC-6` evidence and owner review. Risk: restart may interrupt local users, so schedule it during an idle window. |

The opt in database scripts are separate from `bun run test`; the unit suite must still run without Docker or credential access. All future verification commands target only the existing disposable cluster. Keep the Compose file, volume and initial migration intact.

## Consequences

This proves the storage boundary with an auditable lock order and a durable receipt. The costs are a serialized commit section, replay work proportional to a project's history on each command, and a rebuild that temporarily blocks writers while keeping the old view readable. Measure those costs with synthetic fixtures before proposing snapshots, partitioning or an online rebuild. The restart exercise proves continuity on the existing volume, not backup and restore.

## Follow-up

The owner approved retaining accepted receipts for the lifetime of the prototype, explicit retry with the original key and normalized command after an unknown commit, and pausing writers during rebuild while ordinary reads continue. Production retention, least privilege and an online rebuild remain later decisions. Outbox processing, SSE, authentication and production routes are outside this design.

The [Increment D handover verification](../../verification/phase-0.md#16-f0-005-handover-verification) records local evidence for `AC-1` through `AC-6`. The recovery verifier creates both of its invalid history test fixtures itself. The slice is ready for owner review.
