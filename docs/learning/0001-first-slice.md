# Lesson 0001 — command, fact, projection

A command requests something: rename a project only if the current version is the one the owner saw. A fact says the change was accepted. A projection is the current view calculated from the facts. A reducer is a pure function that calculates the next view; replay folds the same facts in order.

Read packages/core/src/project.ts (three small functions) and its four tests. Predict the resulting name and version before running the tests. Change a test to use a stale expected version and reason about why it fails. Restore the test.

Discussion questions for Nicholas:

1. Why is the input project unchanged by rename?
2. Why is a version checked when deciding and when applying a fact?
3. Why doesn't deduplicating two commands in memory prove safe concurrency or recovery?
4. What must be written atomically in PostgreSQL (journal, head, projection, receipt, outbox), and what must not happen inside the transaction?

The first increment is intentionally local and pure. Using two sessions to test commit-ordered cursors and immutable command receipts comes after the toolchain and real database work. This is not a substitute for P0-03.
