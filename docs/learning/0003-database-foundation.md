# Lesson 0003: Where the database state lives

Drizzle Kit turns the TypeScript schema into SQL and records the schema it saw in a snapshot. You can read that SQL before it runs. The Drizzle runner applies the file, and its history row records what was applied. Running the runner twice should leave the same history row.

The connection can disappear while the data stays. A container restart starts the server again inside the same container. Recreation replaces the container and attaches the same volume to it. The persistence check inserts one row with a fresh ID, then reads that ID after each transition. A missing row fails the check, so the check cannot accidentally recreate its own evidence.

For review, you can trace the password from the ignored file to Compose and `pg`, then trace the fixture ID from the insert to both later reads. A surviving volume shows local persistence. Recovering after losing that volume will need a separate backup and restore exercise.
