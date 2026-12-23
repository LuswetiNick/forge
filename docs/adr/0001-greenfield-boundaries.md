# ADR 0001: Original greenfield architecture and starting slice

- Status: Proposed for owner review (greenfield and product constraints already approved)
- Date: 2026-12-23
- Related: P0-01/P0-02, FG-PLT-01..09, FG-PLT-14

## Context and invariants

Forge is a personal, single-owner software factory. Source and tests must be independently authored. The product requires controlled execution and one repository per job, durable state, evidence and cost limits. No cloud calls needed to understand the initial model.

## Options

- Single application: simplest packaging, but discipline needed to keep pure domain logic separate from privileged workflow operations.
- Incremental Bun workspace: traceable boundaries and independent tests, but extra configuration.
- Full multi-service monorepo up front: premature scaffolding and greater cognitive overhead.

## Proposed decision

Use an incremental Bun workspace starting with a pure core package; introduce events, DB and web only when their actual contract is exercised. No fork. Pin current candidate TypeScript and Bun type declarations from available cache, validate real compatibility, then expand to the approved stack. Exact production package versions and hosting remain open.

## Consequences

A tiny reducer is a learning aid, not a production event store; database concurrency and restart correctness require a real Postgres integration test. No paid resources, remote, or credentials. The initial Git repository is empty pending an owner-authored commit.

## Evidence and next step

Local environment and check results are in docs/verification/phase-0.md. Owner explains the reducer, reviews this ADR, commits the starter, then proves the complete P0-02 toolchain. If package access or local Postgres is blocked, keep the gate open.
