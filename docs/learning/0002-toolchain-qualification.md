# Lesson 0002 — Dependency resolution and typechecking

Bun can run the reducer tests without TypeScript's declaration packages. The compiler needs those declarations to check imports such as `bun:test`, so a passing runtime test suite and a missing-types compiler error can occur together.

The cache held the exact starter packages, but the offline installer could not resolve the pinned versions from cached registry manifests. A scratch layout built from the extracted packages gave a separate check. TypeScript 6.0.3 found the Bun declarations and typechecked both source and tests. The scratch layout also exposed a review item: `bun-types` accepts any `@types/node` version, and the cached declarations were for Node 26 while the installed Node runtime was 24.

A lockfile records the package versions and transitive dependency choices Bun actually resolved. After an authorized registry install, check that a frozen install in a fresh copy can recreate the layout before counting the toolchain as reproducible. [P0-02 verification](../verification/phase-0.md#6-p0-02-follow-up--23-december-2026), [Bun lockfile](https://bun.com/docs/pm/lockfile)
