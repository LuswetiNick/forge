# ADR 0006: Atomic outbox intent

**Status:** Accepted for Increment A

**Date:** 2026-12-25

**Owner approval:** Approved to build Increment A on 25 December 2026.

**Related:** `FOR-18`, `F0-006`, `TR-EVT-02`

## Decision

Record one pending fake action for each newly accepted synthetic project creation. Insert it in the existing append transaction and reference the initiating event. Derive the effect key from the effect type and that event ID. The event owns the cursor. A rename, command receipt replay or migration of old data does not create work.

## Tradeoffs

A separate insert after commit could leave a durable project with missing work if the process stopped between the two writes. Calling the effect inside the transaction could leave the reverse problem if the action succeeded but the database rolled back. Saving intent with the event avoids both gaps at the write boundary. It adds one SQL insert while the global clock is locked.

## Evidence and reversal

[Increment A verification](../verification/phase-0.md#17-f0-006-increment-a-atomic-outbox-intent) shows the expected commit, rollback and retry behavior on disposable PostgreSQL with synthetic data. Keep the applied migration and use a reviewed forward migration for any change. Pending rows are evidence of intent only. Completion and its recovery protocol belong to Increment B.
