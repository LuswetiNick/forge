# Forge Phase 0 — local discovery checkpoint 01

**Date:** 23 December 2026  
**Status:** In progress; local Gate A not passed. Gate B not started.  
**Scope:** Finalised specifications v1.1; initial repository and small synthetic TypeScript learning contract; environment qualification. No external writes, paid provisioning, provider credentials or remote push.

## 1. Reviewed baseline

The six documents in docs/requirements are the approved product/planning baseline. The TRD, App Flow Document and Database Schema Design v1.1 were reviewed for owner authentication, external observation vs command authority, queue vs admitted execution, task hierarchy, metadata-only audit, approval fences, budget settlement, restore and read snapshot consistency. Markdown table/fence structure checked; all 212 canonical acceptance IDs in the matrix match the plan's Appendix A (AT-FG-*). Implementation acceptance remains Planned; specification review is not application verification.

## 2. Current environment and observed checks

| Check | Actual result |
|---|---|
| Bun runtime | 1.5.0, ran the four synthetic tests |
| Node | v24.19.0 |
| Git | 2.53.0; new repository on main, no commits or remotes |
| Global compiler | TypeScript 7.0.2; pure source only strict check passed using explicit flags |
| Pinned workspace compiler | Candidate TypeScript 6.0.3, Bun types 1.4.0. Not installed; not qualified |
| Offline install | `bun install --offline --ignore-scripts` failed with EROFS accessing temporary directory, including explicit writable BUN_TMPDIR/BUN_INSTALL attempts |
| Complete workspace typecheck | Failed TS2688: Bun type declarations missing because install failed |
| Next.js, React, Tailwind, Base UI, Zod, Better Auth, Drizzle | Approved stack, not yet installed/qualified. Next offline metadata check ENOTCACHED; exact versions beyond starter candidates remain open |
| Docker/Postgres | Docker CLI present; docker info denied access to daemon socket. No psql/postgres executable found. No database provisioned, no migrations executed |
| Runtime tests | 4 pass, 0 fail, 9 assertions, 1 file; fake/pure only |
| Cloud provisioning and credential use | None; zero incremental service spend initiated |

Observed passing command (from repository root):
```sh
bun test
tsc --ignoreConfig --strict --noUncheckedIndexedAccess --exactOptionalPropertyTypes --noEmit --target ES2022 --module ESNext --moduleResolution Bundler packages/core/src/project.ts
```

Observed failing commands:
```sh
bun install --offline --ignore-scripts
bun run typecheck
docker info
```

The global compiler differs from the candidate pinned package; this is a narrow source sanity check, not the reproducibility gate. No lockfile fabricated. No security or production claims arise from these tests.

## 3. Phase 0 work items

| Item | Status | Evidence / next action |
|---|---|---|
| P0-01 Greenfield kickoff | In progress | Original empty repo, docs, ADR, reference boundary, private manifest, .gitignore and lesson written. Owner reviews and authors first commit after dependency lock/review. No origin configured |
| P0-02 Toolchain | Blocked / partial | Bun/Node/Git and pure checks ran; read-only installer environment, missing dependencies and Docker access prevent clean frozen install, full build/typecheck and Postgres. Restore authorised package access and writable cache; verify supported versions before expanding |
| P0-03 Event store | Not started (preparatory exercise passed) | Pure decide/apply/replay teaching contract; real DB atomic append/receipt/outbox, concurrency, cursor and SSE not tested |
| P0-04 Workflow | Planned | Fake effect crash/reconciliation after DB spike; live Render gated |
| P0-05 Sandbox | Planned | Fake adapter and synthetic fixtures first; real Render gated |
| P0-06 ACP | Planned | Fake JSON-RPC harness then all four authorised provider qualifications |
| P0-07 GitHub | Planned | Fake webhook/head contract then explicitly approved disposable GitHub App/repo |
| P0-08a Preflight | Planned; paid trials blocked | Obtain actual Render credits/entitlements, quotes, FX/fees and owner-approved experiment limits; KES 1,000/month cap |
| P0-08b Reconciliation | Not applicable until authorised live trial | No spend incurred by checkpoint |
| P0-09 Security/DR | Planned | Threat model, isolation and secret canaries, backup/restore with actual DB/key |
| P0-10 Sign-off | Planned | Review each spike including pinned reference evidence only; owner explains boundaries |

## 4. First learning slice

`packages/core/src/project.ts` is a deliberately small TypeScript model. `rename` decides a fact after expected-version and name checks; `apply` validates stream and sequence, returns a new projection; `replay` folds the ordered facts. The tests establish pure behaviour, stale command rejection, wrong-stream/gap/duplicate fact rejection and replay equality. No durable persistence, transaction, event ID/cursor, authentication, outbox, reservation or external effect exists in this exercise.

Next owner review: read ADR 0001 and lesson 0001. Explain why a pure reducer is not enough to solve two concurrent writers or a lost process. Inspect the proposed scaffold. Do not proceed to a production feature until P0-02 is complete.

## 5. Unblock local qualification

On an authorised developer environment with writable Bun cache and working Docker, verify actual toolchain versions, establish pinned dependencies and lockfile, run frozen install and strict full-workspace typecheck/build/tests. Start a **disposable** local PostgreSQL instance via reviewed Compose configuration after choosing a compatible major. Test empty migration, rollback, commit cursor order under two connections, replay equality, command receipt fingerprint and outbox. Record actual output and review ADRs. If Docker cannot be used, propose a supported local PostgreSQL alternative and record the deviation instead of silently switching to an in-memory database.

Live and paid experiments remain gated by target, scope, owner authorisation, bounded cap and expiration; never use actual production resources.

**Exit:** Gate A not passed. No transition to Phase 1 yet. Owner review, full toolchain install and real database validation outstanding.

## 6. P0-02 follow-up — 23 December 2026

The opening sections record checkpoint 01. This follow-up records the checks in the current Forge session.

| Area | Observed result |
|---|---|
| Host and runtime | Ubuntu 26.04.1 LTS, Linux x86_64. Bun 1.5.0 matches `packageManager`. Node 24.19.0 exceeds the documented Next.js minimum of 20.9. Git 2.53.0 is installed, but this session cannot see a usable Git worktree, so clean-checkout verification is pending. [Next.js system requirements](https://nextjs.org/docs/app/getting-started/installation#system-requirements) |
| Repository checks | `bun test` passed all four tests with nine assertions. `bun run typecheck` failed with TS2688 for missing Bun declarations. The source-only check with global TypeScript 7.0.2 passed. The workspace contains only the core package and has no build script, `node_modules`, or Bun lockfile. |
| Starter compatibility | In a disposable copy, TypeScript 6.0.3 passed the workspace's configured typecheck, including the test file. All four Bun tests passed. The scratch copy used cached package contents laid out under `node_modules`. Bun dependency resolution and lockfile reproducibility are still open. |
| Registry and cache | The session could write to `/tmp`, while the default Bun cache was read-only. With a writable scratch cache and temp directory, `bun install --offline --ignore-scripts` reached dependency resolution and reported no usable cached manifests for `typescript` and `@types/bun`, even though the extracted packages exist. An anonymous request to `registry.npmjs.org` failed DNS resolution from this shell. [Bun cache documentation](https://bun.com/docs/pm/global-cache), [Bun offline and frozen installs](https://bun.com/docs/pm/cli/install) |
| App and data dependencies | None of the app stack is installed in Forge. The inspected Bun cache contains React and React DOM 19.2.8, Tailwind CSS 4.3.3, PostCSS 8.5.26, Zod 4.4.3, and Drizzle ORM and Kit 1.0.0-rc.4. The cache had no extracted entries for Next.js, `@tailwindcss/postcss`, `@base-ui/react`, Better Auth, its passkey package, or the `pg` and `postgres` drivers. These cache observations do not select exact app versions. |
| Docker and PostgreSQL | Docker CLI 29.10.2 and Compose v5.5.1 are installed. `docker info --format '{{.ServerVersion}}'` was denied at the default socket. No socket was visible at the usual per-user rootless path. PostgreSQL server and client tools were unavailable, and the local package index lists PostgreSQL 18 as available but not installed. No database was started or tested. |

The scratch dependency and license inventory is TypeScript 6.0.3 (Apache-2.0), `@types/bun` 1.4.0, `bun-types` 1.4.0, `@types/node` 26.4.0, and `undici-types` 8.3.0 (MIT). The only cached Node declarations inspected were for Node 26. Review that transitive version against Node 24 before finalizing the lockfile. A complete inventory still needs the resolved app and database dependency tree. See [Lesson 0002](../learning/0002-toolchain-qualification.md) for what the scratch layout proved.

### Proposed order

1. Use a developer shell with approved package registry access and a writable Bun cache. Keep the starter pins for the first normal install. Generate `bun.lock` with Bun, verify it with `bun install --frozen-lockfile` in a fresh copy, then run the workspace compiler and tests.
2. Add one hand-authored App Router smoke page within P0-02. Verify an exact Next.js and React/React DOM combination, Tailwind's PostCSS integration and one Base UI primitive. Check Zod and the selected Better Auth, passkey and Drizzle packages against the actual peer ranges. Compare stable Drizzle releases before choosing a version. Run a build and refresh the dependency and license inventory. [Next.js setup](https://nextjs.org/docs/app/getting-started/installation), [Tailwind setup](https://tailwindcss.com/docs/installation/framework-guides/nextjs), [Base UI setup](https://base-ui.com/react/overview/quick-start), [Zod requirements](https://zod.dev/), [Better Auth Next.js integration](https://better-auth.com/docs/integrations/next), [Better Auth passkeys](https://better-auth.com/docs/plugins/passkey), [Better Auth Drizzle adapter](https://better-auth.com/docs/adapters/drizzle)
3. Check Docker daemon access from the owner development shell. Prefer Compose with a disposable, locally bound PostgreSQL 18 instance. The major is a candidate because PostgreSQL supports it upstream and Render lists it as its default. Rootless Docker can retain the Compose path if the host supports it. A disposable native PostgreSQL 18 cluster is a real database alternative if Compose is unavailable. Record any deviation and keep Compose verification pending. Run a basic connection, create/query, migration re-run and restart check before the P0-03 journal experiments. [PostgreSQL version policy](https://www.postgresql.org/support/versioning/), [Render PostgreSQL 18 support](https://render.com/changelog/postgresql-18-is-now-available-for-render-postgres-databases), [Docker rootless mode](https://docs.docker.com/engine/security/rootless/)

**Status:** P0-02 is partially verified and blocked on registry resolution and usable local database access. The starter typecheck in the scratch layout is the only new compatibility pass. The frozen install, app build, complete license inventory and PostgreSQL smoke checks are pending. Gate A has not passed. No cloud resources, credentials, or paid services were used.

## 7. P0-02 Increment A: Workspace Foundation

**Date:** 23 December 2026  
**Status:** Increment A verified locally and ready for owner review. This entry updates the workspace results from checkpoint 01 and section 6. P0-02 and Phase 0 Gate A remain open.

| Command or check | Result |
|---|---|
| `pwd -P` and `git rev-parse --show-toplevel` | Confirmed `/home/devnick/Desktop/projects/forge` using the path and existing Forge files. Git initially reported no repository. |
| `bun --version`, `node --version`, `git --version` | Bun 1.5.0 matched `packageManager`; Node v24.19.0; Git 2.53.0. The public npm registry returned metadata for `bun@1.5.0`, `typescript@6.0.3`, `@types/bun@1.4.0` and `bun-types@1.4.0` at `https://registry.npmjs.org/<package>/<version>`. |
| `git init --initial-branch=main --template=` | Initialized an empty local repository. `git symbolic-ref --short HEAD` returned `main`; `git rev-parse --verify --quiet HEAD` found no commit. `git remote -v` and `git ls-files` returned no entries. The empty template skips template hooks and files. |
| `bun install --ignore-scripts --registry=https://registry.npmjs.org` | Installed five external packages and generated `bun.lock`. This run did not hit the earlier registry or cache errors. |
| Review of lifecycle scripts | Read the root manifest, core workspace manifest and five distinct installed manifests under `node_modules/.bun`. Checked `preinstall`, `install`, `postinstall`, `preprepare`, `prepare` and `postprepare`; none were present. `find node_modules -name binding.gyp -print` returned no paths. The registry entry for the Bun runtime package has a `postinstall` hook; the runtime was already installed and is not a workspace dependency. All installs kept scripts disabled. |
| `./node_modules/.bin/tsc --version` and `bun run tsc --version` | Both reported `Version 6.0.3`. The workspace binary resolves to the locally installed TypeScript package. |
| `bun run typecheck` and `bun test` | The workspace typecheck exited 0. Tests passed: 4 tests, 0 failures, 9 assertions in 1 file. |
| `bun install --frozen-lockfile --ignore-scripts --registry=https://registry.npmjs.org` | Ran in the workspace and reported no changes. `sha256sum bun.lock` matched before and after. A frozen install fails if the manifest requires a lockfile change. |
| `bun install --frozen-lockfile --ignore-scripts --registry=https://registry.npmjs.org --cache-dir="$scratch/cache"` | Ran in a temporary copy under `/tmp/opencode` with a separate cache and no existing `node_modules`. Copied `package.json`, `tsconfig.json`, `bun.lock` and `packages/`. Installed the same five packages, and the copy of `bun.lock` matched the original byte for byte. The local compiler reported 6.0.3, typecheck exited 0, and the same 4 tests with 9 assertions passed. The temporary copy was cleaned up after the checks. |

The final `bun.lock` SHA256 is `b10927b187da9781669214e5925432b0bf1e34916c40190bd422c7ed388385db`.

| Resolved package | Version | License |
|---|---|---|
| `typescript` | 6.0.3 | Apache-2.0 |
| `@types/bun` | 1.4.0 | MIT |
| `bun-types` | 1.4.0 | MIT |
| `@types/node` | 26.6.12 | MIT |
| `undici-types` | 8.9.0 | MIT |

`@forge/core` is linked from the local workspace at version 0.0.0. The two direct development pins are unchanged. `bun-types` allows any `@types/node` version, so Bun resolved Node 26 declarations on a Node 24 host. The current core checks pass. Future Node facing code could typecheck against APIs that this runtime does not have. Align the declarations with the runtime before relying on Node specific APIs, subject to owner review.

**Changed files and local state:** Created `bun.lock`, initialized `.git/` and populated ignored `node_modules/`. This section was appended to `docs/verification/phase-0.md`. Before and after hashes match for `AGENTS.md`, all six approved requirements documents, both manifests, `tsconfig.json` and both core source files. There is no commit, staged content or remote.

**Blockers and limits:** No blocker remains for the requested Increment A checks. The fresh copy proves a first install from these inputs. A literal clean checkout is pending the owner's first commit. The web build, remaining application dependencies, PostgreSQL and the event store were outside this increment. No canonical acceptance criterion status was advanced.
