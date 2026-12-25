# ADR 0005: Atomic event persistence and command receipts

**Status:** Accepted

**Date:** 2026-12-24

**Owner review:** Approved on 24 December 2026.

**Related:** `P0-03`, `F0-005`, `TR-EVT-01`, `TR-EVT-02`, `TR-EVT-03`

## Context

A pure project decision can run twice against the same old version. A connection can also fail after the database has committed. The caller needs one durable answer for the intent, and a reader needs an order that cannot skip a late commit.

## Options and tradeoffs

1. A unique event version can catch races at insert with little locking code, but it cannot by itself return the original result of a retry or serialize commit cursors across streams.
2. A global lock taken at the start makes the write order simple, but blocks unrelated streams while a command validates and replays.
3. A receipt claim, one stream lock and a clock lock taken last allow separate streams to validate in parallel. The final writes still share a short serialized section.

## Decision

Use option 3 in the existing `@forge/db` workspace. Use one `READ COMMITTED` transaction through the guarded `pg` client. Resolve a receipt before checking the expected stream version. Use a deterministic fingerprint of the normalized command with no generated event metadata. Take the head row lock before deriving facts from the journal and the singleton clock lock just before writing. Commit the event, head, projection and outcome together.

The clock row stays locked through commit. An aborted transaction returns its uncommitted increment to the clock. A bare sequence does not have those visibility guarantees.

1. Retain accepted command receipts for the lifetime of the prototype.
2. After an unknown commit, require an explicit retry with the original key and normalized command. The new connection resolves it using the receipt protocol. A cleanup failure cannot overwrite a confirmed outcome.
3. Rebuild at `READ COMMITTED`, pausing writers while ordinary reads continue. Test contention in both directions and verify what a reader sees before and after publish.

## Security, cost and recovery

Use the existing disposable PostgreSQL 18 service and synthetic actor only. The bootstrap role owns the tables for this prototype. Production role separation and permissions still need their own decision and evidence. No service cost is added.

Treat the journal as project history and the receipts as durable intent results. Rebuild derived project rows from the journal in temporary staging and publish them atomically. Do not rebuild receipts from events, rewrite history or delete stored data.

## Evidence and reversal

The [build specification](../specs/db/0002-atomic-event-store.md) defines the schema, lock order and real database test matrix. The [Phase 0 report](../verification/phase-0.md#16-f0-005-handover-verification) records local migration, command, rebuild and restart evidence. The rebuild pauses appends but leaves ordinary reads available. The restart verifies durability on the existing volume. Preserve the applied migration and use reviewed forward migrations for later changes. Phase 0 Gate A remains open.
