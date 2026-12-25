# Learning note 0006: Why the outbox belongs in the append transaction

An accepted project create now leaves two records with different jobs. The command receipt tells a caller what Forge accepted. The outbox tells a worker what Forge still intends to do. The event ties them to a durable fact and gives the outbox its place in the journal without using a second cursor.

The useful test was to stop after every SQL write but before commit. The writer could see the pending intent and the new cursor. A second connection could see neither. PostgreSQL then rejected a deliberate division by zero, and a retry with the original command key wrote one intent. Retrying after a commit returned the existing receipt and skipped the write path.

This proves that a project and its intent become visible together. It does not prove the fake action happened. That needs a separate durable observation, which the next increment will test by restarting a worker after the action commits.

## What recovery proved

Two worker exits can leave the same `pending` status. In one run, the worker had not called the fake provider. In the other, PostgreSQL already held its receipt. Only the receipt tells the next worker which case it is in. After the first exit the next worker ran the effect. After the second it copied the outcome into Forge without calling the effect again.

A receipt read that times out tells you neither of those things. The worker stopped and reported `OUTCOME_UNKNOWN`. When PostgreSQL could answer again, a fresh worker could confirm absence, run the fake once and finish.
