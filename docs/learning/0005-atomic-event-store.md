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
