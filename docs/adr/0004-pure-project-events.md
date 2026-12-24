# ADR 0004: Pure project events

**Status:** Accepted

**Date:** 2026-12-24

**Owner review:** Approved on 24 December 2026, with raw replay decoding and applying each event before moving to the next.

**Related:** `P0-03`, `F0-004`, `F0-005`, `TR-ARCH-01`, `TR-STACK-04`, `TR-EVT-01`, `TR-EVT-03`

## Context and invariants

The learning model starts from a project supplied by its caller. You need to show that the create fact establishes the first state, that renames preserve project identity and that invalid history fails before any storage is introduced. The plan lists proposed ADR numbers; `0004` is the next unused number in the repository. This proposal covers the project prototype only.

## Options and tradeoffs

1. Extend the TypeScript learning model without schemas. This is small and catches type mistakes at compile time, but cannot reject bad JSON.
2. Keep the state machine in core and decode versioned project contracts in events. This adds one workspace and a type agreement to maintain, and keeps the stored data format separate from state rules.
3. Keep codecs in core alongside decisions. This makes a small feature easy to navigate, but moves the format boundary into core and diverges from the planned package direction.

## Decision and why

Use option 2. A command asks for a change against an expected version. The decision produces one proposed fact if the transition is valid. The reducer derives new state from that fact and can use the same rule when replaying a stored history. Version `0` means absent. Creation advances to `1`; each rename advances by one. The caller supplies IDs and UTC time as values, so replay does not depend on a clock or a generator.

This decision does not classify all Forge data as event sourced. The project name and stream version are derived from the facts in this prototype. Auth records, secret material, coordination, financial obligations and retained evidence have their own sources of truth under the Database Schema Design.

## Security, cost and recovery

The only actor in the prototype is synthetic. A valid shape conveys no authority. Names and IDs in examples are synthetic. There is no service cost or secret configuration. A bad stream stops replay; a pure decision cannot prevent races, enforce durable uniqueness or confirm a commit.

## Validation and evidence

The [build specification](../specs/core/0001-project-events.md) defines local acceptance tests for the valid path, invalid transitions, malformed inputs and deterministic replay. The [Phase 0 report](../verification/phase-0.md#11-f0-004-pure-project-event-verification) records the observed results and the approved replay refinement.

## Reversal and follow-up

You can revise the contract before any facts are stored. Once facts are written, keep their version decoder and add a new decoder or a pure conversion as needed. After review, `F0-005` can exercise the boundary with real PostgreSQL concurrency, a request receipt and a rebuildable projection. That later work supplies the required durability evidence.
