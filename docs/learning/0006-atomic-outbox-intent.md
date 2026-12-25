# Learning note 0006: Why the outbox belongs in the append transaction

An accepted project create now leaves two records with different jobs. The command receipt tells a caller what Forge accepted. The outbox tells a worker what Forge still intends to do. The event ties them to a durable fact and gives the outbox its place in the journal without using a second cursor.

The useful test was to stop after every SQL write but before commit. The writer could see the pending intent and the new cursor. A second connection could see neither. PostgreSQL then rejected a deliberate division by zero, and a retry with the original command key wrote one intent. Retrying after a commit returned the existing receipt and skipped the write path.

This proves that a project and its intent become visible together. It does not prove the fake action happened. That needs a separate durable observation, which the next increment will test by restarting a worker after the action commits.
