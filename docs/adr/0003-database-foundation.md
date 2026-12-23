# ADR 0003: Local database foundation

**Status:** Proposed for owner review  
**Date:** 23 December 2026  
**Related:** P0-02 Increment C, TR-STACK-05, TR-STACK-06

## Decision

Use the official PostgreSQL 18.7 Bookworm image by digest for local qualification. Compose publishes port `55432` only on `127.0.0.1` and keeps the cluster in the dedicated `forge-p0-db_pgdata` volume. Mount the volume at `/var/lib/postgresql` because this image stores its PostgreSQL 18 data in `/var/lib/postgresql/18/docker`.

Keep the database boundary in the private `@forge/db` workspace. Drizzle Kit reads a schema definition and writes SQL and migration metadata without connecting to a server. The verification script opens one `pg` client, checks the actual server identity, and hands that same connection to Drizzle for migrations and fixture queries. The client closes when the command finishes.

Use one password from `.env.db.local`. The verification commands have no connection URL input. They use a fixed local host, port, role and database, then check the cluster name and PostgreSQL major before running any migration or fixture SQL. The cluster name protects against accidentally targeting another server. It is a label that an administrator can copy, so it does not provide a security boundary against a deliberately impersonating server.

Pin the stable Drizzle ORM and Kit releases and the matching `pg` and `@types/pg` releases listed in the [verification report](../verification/phase-0.md#9-p0-02-increment-c-database-foundation). Keep Better Auth, its passkey plugin and its Drizzle adapter as development dependencies for local import and type checks.

## Alternatives and tradeoffs

1. A native PostgreSQL cluster also provides real database behavior. Compose makes the image and storage layout reproducible and lets the owner test restart and recreation separately. It requires a local Docker daemon and an available port.
2. Drizzle Kit can push a schema directly. Generating a migration first gives you a SQL file to review and a history record to compare across runs.
3. An arbitrary database URL would support more environments. A fixed disposable target is simpler to review for this increment. The local bootstrap role owns the database and is suitable only for synthetic data.

Owner review can focus on the migration, the connection guard and the evidence that one row survived on the same volume. Hosted compatibility, role separation, migration concurrency and backup restore still need separate evidence.
