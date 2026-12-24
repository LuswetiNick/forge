# 0001. Pure project events and reducer

**Date:** 2026-12-24

**Status:** In Progress

## Summary

A project starts with a creation fact and changes its name through rename facts. You can rebuild its current state by applying those facts in order, starting from an empty stream. This gives you a contract to test locally before adding PostgreSQL.

## Context

`F0-004` is the first slice of `P0-03` in the Engineering Implementation Plan, section 15.1. `packages/core/src/project.ts` demonstrates deciding and replaying a rename from a caller supplied starting project. The prototype now needs to show where that starting project comes from and what happens when an input or history is invalid. The Database Schema Design, sections 4.3 and 5, governs the later storage and transaction boundary.

## Requirements

As the owner, you can demonstrate creation, renaming and recovery of the same project from synthetic facts alone. These are the proposed slice acceptance criteria; the approved acceptance matrix is unchanged.

1. **AC-1:** From an empty stream, a valid create command at version `0` produces one valid `project.created` fact at version `1`. A valid rename at the current version produces one valid `project.renamed` fact at the next version, preserving the project ID.
2. **AC-2:** Runtime schemas reject malformed commands, caller supplied context and events. Commands normalize names before deciding; event decoding never repairs input. Unsupported event schema versions fail.
3. **AC-3:** Decisions and application reject stale commands, wrong streams, invalid transitions, repeated or skipped stream versions and version exhaustion as specified below. Failure emits no fact or replacement state.
4. **AC-4:** Repeating a decision with the same inputs gives the same result. Replaying ordered JSON facts from an empty stream gives the same state as incremental application. Corrupt history fails without returning a partial state.
5. **AC-5:** The runtime dependency direction and pure core boundary hold. The prototype requires no service, configuration or credentials. The frozen workspace install, strict typecheck and tests pass after the build.

## Options considered

1. Extend the TypeScript learning model alone. This has the fewest files but cannot validate unknown JSON at runtime.
2. Add project codecs (functions that read and validate data) in `@forge/events` and keep project decisions and state in `@forge/core`. This exercises the planned boundary with a small amount of workspace wiring and shared type checking.
3. Put Zod and the whole feature in `@forge/core`. This avoids another workspace and reduces type wiring, but makes core own the data format and leaves the approved dependency boundary unproven.

## Decision

Recommend option 2. Use the existing Zod pin `4.6.7`, strict TypeScript and Bun tests. Keep only the project contracts needed for this slice. The identifier format, name bound, same name behavior and error precedence below are proposed prototype choices for your review.

## Rationale

You can inspect the path from an untrusted request to a validated command, a proposed fact and a new view in one test. Using the existing workspace boundary also lets the later database caller share exactly the same decisions and decoding rules.

## Feature design

### State and runtime schemas

| Contract | Required fields and rules |
|---|---|
| `ProjectState` | `status: "absent"`, `id`, `version: 0`; or `status: "created"`, the same `id`, `name` and positive `version`. One project per stream. `id` is immutable and equals `streamId`. No initial name, nullable fields or foreign keys. `status` denotes existence in the prototype. |
| `ProjectCommand` | Strict union by `type`: `project.create` or `project.rename`; both take `projectId`, `expectedVersion` and `name`. The caller supplies the selected or allocated project ID. Expected version is a nonnegative safe integer. |
| `ProjectEventContext` | Strict object with `eventId`, `requestId`, `at` and `actor: { kind: "system", id: "phase-0-fixture" }`. All values are passed in by the trusted local caller. The synthetic actor has no authority outside this prototype. |
| `ProjectEvent` | Strict union by `type`: `project.created` or `project.renamed`. Each has `schemaVersion: 1`, `streamId`, positive safe integer `streamVersion`, the context fields and strict `payload: { name }`. The payload does not repeat `streamId`. |

Use canonical lowercase UUIDv4 strings for project, event and request identifiers. A fixed fixture supplies distinct IDs for separate intents and facts. Accept `at` only as a valid UTC calendar instant in `YYYY-MM-DDTHH:mm:ss.sssZ` form, with year `0001` to `9999` and exact round trip through date parsing. Time is metadata; ordering uses stream version. Equal or decreasing timestamps are valid.

Trim commands with `String.prototype.trim()` before validation. The canonical name has 1 through 120 UTF16 code units, no NUL and no unpaired surrogate. Preserve case and internal spacing. Compare names exactly after normalization. Both event variants require the already canonical name. Reject unknown properties at every object level and never coerce field types. Decode schema version `1` only. A later version can add a separate decoder and a pure conversion of old facts when required.

This is the proposed fact before commit. It has no cursor, causation or correlation extension. The full stored envelope remains governed by `TR-EVT-01`; the commit transaction supplies its global cursor. A stream version, request ID or timestamp cannot stand in for that cursor.

### Pure interfaces and transitions

| Function | Inputs and result |
|---|---|
| `parseProjectId`, `parseProjectCommand`, `parseProjectEventContext`, `parseProjectEvent` | In `@forge/events`, decode `unknown` values into typed data or a safe validation error. |
| `emptyProject` | In `@forge/core`, take a validated project ID and return the absent state at version `0`. |
| `decideProject` | Take current state, decoded command and decoded context. Return one proposed fact or a typed command error. This function does not apply the fact. |
| `applyProjectEvent` | Take current state and a decoded or newly decided fact. Return a new state or a typed history error. |
| `replayProject` | Take a validated project ID and an ordered array of decoded facts. Start at `emptyProject`, fold with `applyProjectEvent` and return the full final state or the first history error with its zero based index. Empty history returns the absent state. |
| `replayRawProject` | Take a validated project ID, an ordered array of raw event values and a decoder such as `parseProjectEvent`. Start at `emptyProject` and return the full final state or the first error with its zero based index. Empty history returns the absent state. |

For raw replay, decode each event and apply it before reading the next event. Stop immediately at the first decoding or transition failure and return its stable error code and zero based index, with no partial state. Replay preserves supplied order. It never sorts, fills gaps, drops repeated facts or invokes the decider. No function mutates its inputs; use frozen inputs in tests.

| State | Command and proposed fact | New state |
|---|---|---|
| Absent at version `0` | `project.create` at `0`, producing `project.created` at `1` | Created with that name at `1` |
| Created at version `n` | `project.rename` at `n` with a different canonical name, producing `project.renamed` at `n + 1` | Created with the new name at `n + 1` |

Validation and failure order is part of the proposal:

1. Decode the command, then context, before decision. Return `INVALID_COMMAND` or `INVALID_CONTEXT`. Before applying a raw event, decode it. Fail with `UNSUPPORTED_SCHEMA_VERSION` if the input is an object with an integer `schemaVersion` other than `1`; otherwise any failed shape check returns `INVALID_EVENT`. A bad initial ID returns `INVALID_PROJECT_ID`.
2. Decision checks `WRONG_STREAM`, then `STALE_VERSION` if expected is unequal to current. Next reject a create for an existing project (`PROJECT_ALREADY_EXISTS`), a rename before creation (`PROJECT_NOT_FOUND`) or a rename to the same canonical name (`NAME_UNCHANGED`). Reject version exhaustion (`VERSION_LIMIT`) before incrementing beyond `Number.MAX_SAFE_INTEGER`.
3. Application checks `WRONG_STREAM`, then requires exactly `current.version + 1` (`UNEXPECTED_STREAM_VERSION` for a duplicate, gap or reversal). Then reject create after creation, rename before creation or a fact that leaves the same name, with `INVALID_TRANSITION`.

Return discriminated results (success with a value or failure with a stable code). Version conflicts may include expected and actual numbers; replay errors include the failing index. Do not return raw input, Zod error payloads or stack traces. A caller can reload and reconsider a stale intent. A failed replay signals bad or incompatible history and callers must stop rather than trust a partial projection.

### Value sources and authority

| Value | Source |
|---|---|
| Project ID and stream ID | The test caller supplies an allocated ID for create and the known project ID for rename. The command target must match the state; facts use the state's ID. |
| Expected and next versions | The caller supplies the version it observed; absence is `0`. The decider derives the next version from current state. |
| Fact type, schema version and name | The command selects the fact type; the codec contract fixes version `1`; the command supplies the normalized name. |
| Fact metadata | The caller supplies event ID, request ID, synthetic actor and UTC time as plain values. Tests use fixed values or a controlled clock outside core. |
| Replayed state | A validated target ID and accepted facts. Name comes from the last applied payload and version from the last applied fact. |

The local harness is the only caller in this slice. Each schema validates shape; a matching actor field does not authenticate a caller. Real owner authorization and evidence about safe inputs belong to the trusted service boundary. Use synthetic names and identifiers only. The feature has no route, provider, secret, environment variable, database or uncontrolled clock.

### Package layout

| Path | Purpose |
|---|---|
| `packages/core/src/project.ts` | Project types, decision, reducer and replay. Evolve the existing learning model; its current fixtures are not stored history. |
| `packages/core/src/project.test.ts` | Transition, version, purity and incremental versus replay tests. |
| `packages/core/package.json` | Expose the single project module as `@forge/core/project`; core has no new runtime dependency. |
| `packages/events/package.json` | Private workspace using the pinned Zod and the local core workspace for type imports. |
| `packages/events/src/project.ts` | Project codecs, exposed as `@forge/events/project`. Check codec outputs against the shared domain types at compile time. |
| `packages/events/src/project.test.ts` | Runtime schema tests and a synthetic command to JSON to replay test across public package entry points. |
| `bun.lock` | Record workspace wiring in the later build, then verify a frozen install. |

Runtime logic in core imports neither events nor infrastructure. Events imports core types only. The later trusted caller can import both; core does not depend on that caller. No generic store port, shared test package or dispatcher is necessary.

### Critical test scenarios

1. Create at `0`, rename at `1` and replay the JSON round trip to the same ID, name and version, **AC-1**, **AC-4**.
2. Reject a malformed name or actor context before deciding, and reject a valid rename fact at the wrong version during replay, **AC-2**, **AC-3**.
3. Repeat decision and replay with identical inputs and verify the package dependency direction, **AC-4**, **AC-5**.

## Build plan

Use a thin path through all layers in the slice first, then add the remaining behavior.

1. Wire the two package entry points and prove empty state, validated create, JSON round trip and replay with fixed context. This satisfies **AC-1**, **AC-2**, **AC-4** and **AC-5**.
2. Add rename and test creation followed by two renames. Compare exact state and version after incremental application and replay. Reuse the same context when deciding the same intent twice. Use distinct IDs for distinct intents and equal or reversed timestamps to prove ordering comes from version. This satisfies **AC-1** and **AC-4**.
3. Add table tests for unknown fields and types, missing metadata, invalid UUIDs and UTC dates, name bounds, noncanonical event names, unsupported schema versions and unsafe stream versions. Test wrong stream, stale command, same name, rename before creation, second creation, duplicate, reverse order, gaps, and exhaustion in a synthetic state. Confirm failed decisions and replay expose no partial result and frozen inputs remain intact. This satisfies **AC-2**, **AC-3** and **AC-4**.
4. Check package imports, run a frozen install, `bun run typecheck` and `bun run test`, and record actual evidence. Run `bun run build` as a workspace regression check. This satisfies **AC-5**.

## Consequences

One stream is enough to prove the model. Strict decoders and an explicit transition table make failures visible, at the cost of maintaining an immutable versioned format once anything is stored. Name equality is intentionally local to the stream. Slugs, ownership records, project descriptions, archival and repository associations belong to later product work. No migration or persistent prototype data exists to roll back in this slice.

## Follow-up

`F0-005` can decode stored facts and rebuild state with these same functions. The trusted caller will resolve the request receipt before stale version checks, obtain the state and expected version under transaction protection, decide, apply, then commit the fact, stream head, receipt and projection together. PostgreSQL owns global event ID uniqueness and durable request idempotency. Two decisions can both succeed from the same old state; only the real database test can show that one competing append commits and the stale one fails. The adapter must check the PostgreSQL `bigint` stream version before converting to a JavaScript safe integer.

The storage work still owes real PostgreSQL tests for competing writers, same key and same input returning the original result, same key with different input failing, and projection equality after replay. The commit cursor experiment, outbox and SSE remain later work. The slice provides partial design coverage for `TR-EVT-01` and `TR-EVT-03` and does not verify `AT-FG-JOB-04` or `AT-FG-JOB-05`.
