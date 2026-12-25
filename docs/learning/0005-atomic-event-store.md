# Lesson 0005: How a project change becomes durable

These notes describe the `F0-005` exercises. The [Phase 0 report](../verification/phase-0.md#13-f0-005-increment-b-atomic-command-persistence) records the observed migration and sequential command results.

A **transaction** gives all parts of a change one outcome. The journal event, stream head, current project view, receipt and cursor advance become visible together at commit. If a statement fails after all five have been written, rollback makes all five invisible to other connections. You can prove this by reading through a separate connection before and after a deliberate failure.

A **row lock** makes another writer wait until you commit or roll back. The unique stream ID handles the very first create, when there is no committed row to lock yet. After the insert attempt, each writer reads and locks the current head. With two different keys at expected version `0`, you can predict that the first commit wins and the other writer sees a stale version.

**Idempotency** means repeating an accepted intent returns its first result. The receipt key identifies the intent and its fingerprint checks that the request still means the same thing. If a create committed and then a rename moved the stream forward, retrying that create still returns the create outcome. This is why the receipt check comes before the version check. If the connection failed during commit, keep the key and command so you can ask PostgreSQL the same question again.

A **commit cursor** is a number that describes visible commit order across projects. The singleton clock row stays locked until the transaction ends. If A holds cursor `10`, B cannot allocate `11` and commit while A still has uncommitted work. If A rolls back, B can take `10`. You can pause each writer and see that order from a third connection. A sequence can hand out both numbers without enforcing when either transaction commits.

A **projection** is the current view made from past facts. To rebuild it, start from an empty view, read each stream by version and apply the existing reducer. Temporary staging lets you validate all streams before publishing any rebuilt rows. If rebuilding fails after writing the new view, the transaction rolls it back and readers retain the previous view. That demonstrates recovery of derived state. It does not restore a lost volume or recreate request receipts.

For owner review, you can trace a create through its receipt claim, head lock, journal append and projection, then explain what a second connection can see while each lock is held. The [test matrix](../specs/db/0002-atomic-event-store.md#acceptance-test-matrix) turns each prediction into a real PostgreSQL check.

## What Increment B showed

The basic check created a project, renamed it, then retried the original creation. The current view was at version `2`, but the receipt still returned version `1` with the original event and request IDs. The retry did not ask for fresh metadata. The receipt answers what happened to that intent, while the projection answers what the project looks like now.

A malformed event context and a rename before creation both failed after work could begin on a new receipt and stream head. A separate connection found neither row after rejection. The next exercise is to force a database error after the event, projection and receipt have all been written but before commit. That will test the rollback boundary farther along the same path.

## What Increment C showed

Two calls can start close together without actually competing. Holding a writer at a known stage lets you check `pg_blocking_pids` from a third connection. In both runs PostgreSQL identified the blocking backend for the stream head, receipt and clock tests. The observer still saw the prior committed state while a writer was held.

The writer could read its own final writes before the deliberate SQL error, but the observer could not. After rollback, even the cursor advance was gone. A waiting caller using the same receipt key could then commit once. The clock test showed the same distinction across streams: a committed number became visible before the next one, and a number from a rolled back transaction could be reused.

Losing the acknowledgement is different from rolling back. The harness let PostgreSQL commit and then withheld that result from the caller. The original key recovered the accepted result from the receipt. A separate probe simulated cleanup failure after closing the client and preserved the known outcome. These simulations exercised the response handling without interrupting the network.

## What Increment D showed

You can rebuild a projection without treating its old rows as history. The test rebuilt the full view twice from the journal. Both results matched every project ID, name and version. When a synthetic view drifted, replay repaired it without editing the facts or receipts.

The table lock decides whether the writer or the rebuild goes first. A rebuild waiting behind a writer read the newly committed event once its lock was granted. A writer waiting behind a rebuild entered only after publication. An ordinary reader still saw the last committed view while either transaction was open. A real SQL failure after the projection upsert showed why staging alone is not the guarantee: the transaction is what prevents an incomplete publication from becoming visible.

Restarting changed the server start time but kept the same volume. The original facts and current view remained readable. A retry of the older create returned its existing receipt without advancing the cursor. This proves continuity after a process restart, not recovery after loss of the data volume.

The failure probe now creates two projects itself. Rebuild visits them in ID order, so the earlier fixture is staged before the decoder receives invalid data for the later one. This keeps the test independent of earlier runs and lets you predict exactly which stream should fail.
