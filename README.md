# Forge

An independently authored personal software factory. One owner; controlled repository-specific agent jobs; verification and evidence before delivery. Build from first principles, learn each component, and preserve all approved requirements.

## Current milestone: Phase 0A — local engineering discovery

This is not the finished application. No upstream source, templates, tests or commit history were imported. No remote is configured. No providers, actual repositories, secrets, paid services or hosting are connected.

Read the six approved documents in `docs/requirements/`, then [Phase 0 status](docs/verification/phase-0.md), [ADR 0001](docs/adr/0001-greenfield-boundaries.md), and the [first learning exercise](docs/learning/0001-first-slice.md).

## First local slice

A tiny pure TypeScript reducer models renaming a project from versioned facts. It is deliberately **not** the database/event store. The exercise is to understand the difference between a requested command, an accepted fact, and a derived view before introducing PostgreSQL transactions or external calls.

```sh
bun --version
bun install    # only with authorised registry access; creates bun.lock
bun run typecheck
bun test
bun install --frozen-lockfile  # reproducibility check after lock exists
```

The initial offline install was blocked by the read-only cache/temp environment; no lockfile exists yet. Before registry access is available, `bun test` runs the isolated smoke exercise with the installed Bun. Do not treat the global compiler or this test as the pinned workspace typecheck. See the verification report for actually run checks. The whole application stack, real DB, durable outbox and SSE have not yet been validated.

## Owner's first commit

Inspect the diff, read the learning exercise, and run the checks yourself. After you can explain the reducer, approve this initial scaffold and obtain the actual lockfile:

```sh
git status
git add README.md AGENTS.md .gitignore .env.example package.json bun.lock tsconfig.json docs packages
git diff --cached --stat
git commit -m "chore: establish Forge greenfield discovery baseline"
```

No remote push is required; don't add a remote until you choose a private destination.
