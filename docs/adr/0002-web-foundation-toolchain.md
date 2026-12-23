# ADR 0002: Web foundation toolchain

**Status:** Proposed for owner review

**Date:** 23 December 2026

**Related:** P0-02 Increment B

## Decision

Pin `@types/node` to `24.19.5` in the root manifest to match the Node 24 runtime. A fresh Bun resolution shares that version with `bun-types`, which accepts any version. Keep one Bun lockfile and leave the dependency ranges of other packages alone.

Use Bun for workspace installation, commands and tests. Run the regular Next.js CLI with Node for the production build and server. Keep the web app in `apps/web`, with its own TypeScript settings for Next.js, React and the browser. It inherits the strict settings used by core.

Set up shadcn/ui by hand from its documentation and place the Base UI Collapsible in `apps/web/components/ui`. Keep the example schema beside the form that uses it. The page serves static HTML and validates the sample in the browser after it loads.

## Alternatives and tradeoffs

1. A root override would force the declaration version on every consumer. The existing lock retained Node 26, but a fresh resolution removed it without an override. Future dependency changes can be checked with `bun why @types/node`.
2. The shadcn monorepo starter would create a shared UI package and add tooling for multiple apps. The manual setup keeps one component beside its only caller. A shared package can wait until there is a real second caller.
3. Server validation would add a request to a page that has nothing to save. Browser validation is enough to exercise Zod here. A future server boundary will need its own validation.

The exact pins, file map and observed checks are in the [Phase 0 verification report](../verification/phase-0.md#8-p0-02-increment-b-web-foundation).
