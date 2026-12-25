# ADR 0007: Reconcile the fake effect from a durable receipt

**Status:** Accepted for Increment B

**Date:** 2026-12-25

**Related:** `FOR-18`, `F0-006`, `AC-2`

## Decision

Use a separate guarded PostgreSQL connection to observe or record the fake effect. The effect is the committed insert of a receipt under the stable outbox effect key. This table has no foreign key to Forge tables. A fresh worker first looks for this receipt. If it finds it, the worker records completion without invoking the effect. If it confirms absence, the worker may call this fake provider with the same key. A failed lookup returns an unknown outcome and leaves the intent pending.

## Tradeoffs

One transaction would remove the gap between executing the fake action and recording completion. That would hide the failure this prototype needs to prove. A separate service could test transport failures too, but is not needed to observe the two commits. One shared cluster does not simulate independent outages or prove that a real provider supports the same recovery behavior.

## Evidence and reversal

[Increment B verification](../verification/phase-0.md#18-f0-006-increment-b-recover-the-fake-effect) records two runs of each child exit and the PostgreSQL lookup timeout. The worker runs manually for one event. To pause the experiment, stop invoking it and leave pending intents and receipts in place.
