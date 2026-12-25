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

## 8. P0-02 Increment B: Web Foundation

**Date:** 23 December 2026

**Status:** Verified locally and ready for owner review. P0-02 and Phase 0 Gate A remain open.

**Environment:** Bun 1.5.0, Node v24.19.0, Linux x86_64 and Chrome 159.0.8154.112. The working tree started clean on `main` at `51b5032`, even with `origin/main` after a fetch.

### Dependency resolution

Before creating `apps/web`, the public npm registry confirmed that `@types/node@24.19.5` exists. `bun-types@1.4.0` declares `@types/node: "*"`. Adding the root pin to the old lock kept its nested `26.6.12` copy. An update of just `@types/node` in a scratch copy also kept both versions. Running `bun install --ignore-scripts --registry=https://registry.npmjs.org` from the starter manifests without the old lock generated a lock with one copy. That Bun generated lock was applied to the workspace and passed a frozen install and core typecheck before scaffolding. The final workspace and fresh copy both resolve `24.19.5` for Forge, `bun-types` and the optional `sharp` peer. No root override was needed.

Exact versions were checked against public npm metadata independently of Increment A and then verified by installation and the checks below.

| Package | Exact version | License | Compatibility evidence |
|---|---|---|---|
| `next` | `16.5.3` | MIT | Node `>=20.9.0`, React and React DOM `^19.0.0` accepted. Includes declarations. |
| `react`, `react-dom` | `19.3.1` each | MIT | React DOM requires React `^19.3.1`. |
| `@types/react`, `@types/react-dom` | `19.3.4`, `19.3.0` | MIT | React DOM declarations require React declarations `^19.3.0`. |
| `@types/node`, `undici-types` | `24.19.5`, `7.24.6` | MIT | The Node declarations require `>=7.24.0 <7.24.7` for `undici-types`. |
| `tailwindcss`, `@tailwindcss/postcss` | `4.3.5` each | MIT | The plugin requires this Tailwind version and PostCSS `^8.5.25`. The packages supply their own declarations. |
| `postcss` | `8.5.35` | MIT | Used by the app and Tailwind plugin. Next.js separately pins its internal PostCSS to `8.5.23`. |
| `@base-ui/react` | `1.10.0` | MIT | Accepts React, React DOM and React declarations in major 19. Includes its own declarations. |
| `zod` | `4.6.7` | MIT | Includes its own declarations. Exercised in Bun tests and in the production browser build. |
| `typescript`, `@types/bun`, `bun-types` | `6.0.3`, `1.4.0`, `1.4.0` | Apache-2.0, MIT, MIT | Starter pins retained. Both TypeScript checks use the local compiler. |
| shadcn/ui | `base-nova` Collapsible registry item | MIT | The local component imports only `@base-ui/react/collapsible`. The registry item has no package version and declares no extra dependencies. Its source and license are recorded beside the component. |

The [shadcn/ui manual setup](https://ui.shadcn.com/docs/installation/manual), [monorepo guide](https://ui.shadcn.com/docs/monorepo), [Base UI Collapsible docs](https://base-ui.com/react/components/collapsible) and [Tailwind Next.js guide](https://tailwindcss.com/docs/installation/framework-guides/nextjs) informed the setup. The web workspace owns `components.json`, the `@/*` alias and the Tailwind CSS entry. The Tailwind config field is blank for v4. The chosen registry item needs no class merging helper, shadcn CLI package, icons, animations or remote fonts. There is no shared UI package.

`bun.lock` records exact transitive versions, including optional builds for other platforms. The fresh Linux install reported 61 external packages. Their manifests declared MIT, Apache-2.0, LGPL-3.0-or-later, CC-BY-4.0, BlueOak-1.0.0, MPL-2.0, ISC and BSD-3-Clause. The optional Next.js `sharp` dependency pulled in `@img/sharp-libvips-linux-x64@1.3.5` under LGPL-3.0-or-later. The inspected manifests listed `prepare` hooks in `enhanced-resolve@5.27.3` and `lightningcss@1.33.0`; installs ran with scripts disabled. This is a local inventory, not a distribution license review.

**Lockfile SHA256:** `016f2c789845d5a3d01af23013be2d2b839ecba13f39def03305f699c4bd051a`

### Verification results

| Command or check | Observed result |
|---|---|
| `bun install --ignore-scripts --registry=https://registry.npmjs.org` and `bun why @types/node` | Installed the app and generated the updated Bun lock. Only Node declarations `24.19.5` resolved. |
| `NEXT_TELEMETRY_DISABLED=1 bun run typecheck` | Passed. Checks core with the root `tsconfig.json`, generates Next.js route declarations and checks web, including the validation tests. Both use `strict`, `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`. |
| `bun test packages/core/src` | All 4 existing core tests passed, with 9 assertions. |
| `bun test apps/web/app/sample-name.test.ts` | All 4 validation tests passed. They cover trimming, both accepted length limits, blank and short values, an oversized value and a value that is not a string. |
| `bun run test` | All 8 tests passed across 2 files. The command searches `packages` and `apps` so it does not collect vendor tests if the package cache is inside a working copy. |
| `NEXT_TELEMETRY_DISABLED=1 bun run build` | Passed with Next.js 16.5.3 and Turbopack. `/` was rendered as static content. |
| `NEXT_TELEMETRY_DISABLED=1 bun run --cwd apps/web start --port 3100`, `curl --fail http://127.0.0.1:3100/` and `ss -ltn 'sport = :3100'` | HTTP 200 and title `Web Foundation \| Forge`. The only listener for that port was `127.0.0.1:3100`. The server was stopped after verification. |
| Headless Chrome via the Chrome DevTools Protocol | Tab reached the disclosure with a visible focus ring. Enter opened its panel and set `aria-expanded` to `true`; Space closed it and retained focus. Tab reached the sample input. Enter on an empty input showed the minimum length error. Enter on `  Ore  ` showed `Valid sample: Ore`. The page made only local GET requests, with no form request or browser error. Reviewed desktop and 360 pixel screenshots and confirmed no horizontal overflow at 360 pixels. |
| `bun install --frozen-lockfile --ignore-scripts --registry=https://registry.npmjs.org` | Passed in place with no changes. |
| `bun install --frozen-lockfile --ignore-scripts --registry=https://registry.npmjs.org --cache-dir="$scratch/cache"` | Passed in a fresh copy under `/tmp/opencode`, with the cache beside the copy and no existing `node_modules` or `.next`. The lock matched the original byte for byte before and after typecheck, all 8 tests and the production build, which all passed there. |

### Files

| Path | Purpose |
|---|---|
| `package.json`, `bun.lock` | Register `apps/*`, pin Node declarations, expose the root commands and record the resolved tree. |
| `.gitignore` | Ignore `next-env.d.ts`, which Next.js regenerates along with its ignored `.next` types. |
| `apps/web/package.json` | Define the private web workspace, its exact dependencies and the production start command bound to loopback. |
| `apps/web/tsconfig.json` | Inherit core strictness and add browser libraries, JSX, app aliases and Next.js generated types. |
| `apps/web/postcss.config.mjs` | Run the Tailwind CSS v4 PostCSS plugin. |
| `apps/web/components.json` | Tell shadcn/ui where this app keeps its CSS and local components. |
| `apps/web/components/ui/collapsible.tsx`, `apps/web/components/ui/LICENSE.shadcn` | Provide the shadcn/ui wrapper for the Base UI disclosure and retain its MIT notice. |
| `apps/web/app/layout.tsx` | Set the document language and metadata, and load global CSS. |
| `apps/web/app/globals.css` | Load Tailwind, define the smoke page colors and style focus. |
| `apps/web/app/page.tsx` | Render the original Forge smoke page at `/` with the disclosure and form. |
| `apps/web/app/sample-name-form.tsx` | Handle form submissions in the browser and announce the Zod result. |
| `apps/web/app/sample-name.ts`, `apps/web/app/sample-name.test.ts` | Define and test the sample name rules with no browser or server required. |
| `docs/adr/0002-web-foundation-toolchain.md`, `docs/verification/phase-0.md` | Record the decisions, tradeoffs and verification evidence. |

**Limits:** Verification covered a local production build and one browser. A literal checkout containing these uncommitted changes was unavailable, so reproduction used a fresh copy of the build inputs. The validation tests run through Bun; native `node --test` is not a supported command for the extensionless TypeScript imports. The smoke page has one dark palette. A full accessibility review, application features and database qualification remain outside this increment. `AGENTS.md`, all six approved requirements documents and the existing core files match their starting versions. No canonical acceptance status advanced. No commit, push, deployment or paid provisioning was performed.

### Local development command

`NEXT_TELEMETRY_DISABLED=1 bun run dev` from the root started the web app on `127.0.0.1:3000`. `curl` returned HTTP 200 with the Forge page title, and `ss` confirmed the loopback listener. `apps/web/next.config.ts` disables Next.js agent file generation so `bun run dev` does not add workspace instructions. The root `AGENTS.md` stayed unchanged. Typecheck and all 8 tests passed. The server was stopped after the check.

## 9. P0-02 Increment C: Database Foundation

**Date:** 23 December 2026

**Status:** Requested local checks passed. Increment C is ready for owner review. Phase 0 Gate A remains open.

**Environment:** Linux x86_64, Bun `1.5.0`, Node `24.19.0`, TypeScript `6.0.3`, Docker Engine `29.10.2`, Compose `5.5.1`.

### Versions and dependency inventory

| Package | Pin | Declared license | Compatibility evidence |
|---|---|---|---|
| `drizzle-orm` | `0.45.4` | Apache-2.0 | Stable release. Accepts `pg >=8`. Its PostgreSQL migration runner and fixture queries passed against PostgreSQL 18.7. |
| `drizzle-kit` | `0.31.11` | MIT | Stable release. Satisfies Better Auth's range beginning at `0.31.4`. Generated one migration and found no changes on a second generation. |
| `pg`, `@types/pg` | `8.23.1` each | MIT | The driver requires Node 16 or newer and satisfies Better Auth's `pg ^8.0.0` peer range. The declarations typechecked against the actual connection code. |
| `better-auth`, `@better-auth/passkey`, `@better-auth/drizzle-adapter` | `1.7.31` each | MIT | Public registry metadata allows this matching set. Better Auth and the adapter accept `drizzle-orm ^0.45.2`. The plugin and adapter resolved their shared Better Auth peers. All three imports loaded locally, and strict TypeScript checked that the adapter and plugin return types fit `BetterAuthOptions`. |

The [dependency and license inventory](phase-0-dependencies.tsv) lists all 277 distinct external npm name and version pairs in `bun.lock`, including optional builds for other platforms. It identifies 20 direct pins and 257 transitive pins. It marks the 138 pairs present in the fresh Linux x64 install. License declarations came from installed manifests where available and exact version registry metadata for the rest. All entries declared a license. The 148 newly locked pairs use 0BSD, Apache-2.0, BSD-3-Clause, ISC or MIT. The local workspaces are private and excluded from those counts. This list inventories package declarations, with no distribution license review or operating system package inventory for the PostgreSQL image.

Installs skipped lifecycle scripts. The installed manifests declared hooks in `enhanced-resolve`, `lightningcss`, `pvutils` and `set-cookie-parser` (`prepare`), and in three versions of `esbuild` (`postinstall`). Drizzle Kit generation worked with the installed platform binaries. `bun why @types/node` still resolved only `24.19.5`.

**Lockfile SHA256:** `1c6b7ba2465153cb1f4917d67fdf5d256942030a0b08e809e4a537c974a9a902`

### Database evidence

The official `postgres:18.7-bookworm` tag resolved to image index `sha256:d010eedf02d9fddccef1645e12d6ea4154b2b412606e130bc2149740613fcbc0`. Docker pulled that exact reference. The Linux amd64 manifest was `sha256:6cac465fdb2d06f43c6ea5460c735aeab0040349dde4999a13b5f50ac48cf774`. Docker inspect confirmed the `forge-p0-db_pgdata` mount at `/var/lib/postgresql`, and `pg` reported `18.7 (Debian 18.7-1.pgdg12+5)`. Compose and `ss -ltn 'sport = :55432'` confirmed only `127.0.0.1:55432` was published.

| Command or check | Observed result |
|---|---|
| `bun run db:generate --name=p0_db_fixture` | Generated `0000_p0_db_fixture.sql` and its two metadata files. Review confirmed it creates only `p0_db_fixture`, with a UUID primary key and required sample text. The second generation reported no changes. |
| Compose `config --quiet` and `up -d --wait --wait-timeout 60`; `bun run db:verify connection` | Compose validated and reported healthy. The host connected through `pg` to PostgreSQL 18.7 and confirmed the disposable role, database and cluster name. |
| `bun run db:verify migrate` with a temporary Compose override using a different cluster name | Exited 1 on a live local server before applying SQL. After restoring the normal service configuration, `to_regclass` confirmed that both the fixture table and migration history table were absent. |
| `bun run db:verify connection postgres://192.0.2.1:5432/other` | Exited 1 on argument validation. The command accepts no target URL. A missing password file and the example placeholder also exited 1 before connecting. |
| `bun run db:verify migrate` against the empty disposable database | Ran Drizzle's PostgreSQL migration runner twice. After each run there was one history row, with the same ID, hash and timestamp. `psql` confirmed the primary key and both required columns. History ID was `1`, timestamp was `1798053664061`, and hash `1ff7504d6ebe34204171a527553e95927e652de89e9728a4289ef9062a818748` matched the SQL file. |
| `bun run db:verify insert` and `bun run db:verify read <fixture UUID>` | Inserted and selected synthetic row `8dd6a093-22e5-4d3d-bb10-7f9bee844c9d`. A read with an absent UUID exited 1. |
| Compose `restart postgres`, then `up -d --wait --wait-timeout 60` and the same `read` | Docker retained container `8220865b4ab3` with a new start time. The fixture read passed without a write. |
| Compose `up -d --force-recreate --wait --wait-timeout 60` and the same `read` | Docker replaced the container with `94829c930f94`, using the same named volume. The fixture read passed without a write. `psql` confirmed one fixture row and the original migration history row. |

### Reproduce the local checks

The verification commands use `.env.db.local`, which is ignored. The file used here was created with mode `0600`. For a new local setup, this example creates a file only if one does not exist. The password is read from the file and does not appear in terminal output. The official image reads it during initial database setup, so replacing the file alone does not change a password stored in an existing volume.

```sh
(umask 077; set -C; python3 -c 'import secrets; print("FORGE_DB_PASSWORD=" + secrets.token_hex(32))' > .env.db.local)

db_compose() {
  env -u FORGE_DB_PASSWORD docker compose --env-file .env.db.local -f infra/compose.yaml "$@"
}

db_compose config --quiet
db_compose up -d --wait --wait-timeout 60
bun run db:verify connection
bun run db:verify migrate
bun run db:verify insert
# Copy the ID printed by insert into fixture_id before running these reads.
bun run db:verify read "$fixture_id"
db_compose restart postgres
db_compose up -d --wait --wait-timeout 60
bun run db:verify read "$fixture_id"
db_compose up -d --force-recreate --wait --wait-timeout 60
bun run db:verify read "$fixture_id"
```

The service was left healthy for review. `db_compose stop postgres` is an option when you are finished inspecting it. It preserves the named volume.

### Workspace checks and files

| Command | Observed result |
|---|---|
| `bun install --frozen-lockfile --ignore-scripts --registry=https://registry.npmjs.org` | Passed in the workspace. The lockfile hash matched before and after. |
| `NEXT_TELEMETRY_DISABLED=1 bun run typecheck` | Passed including the database workspace, the auth compatibility declarations and the web app. Existing strict flags remain in effect. |
| `bun run test` | All 8 existing tests passed across 2 files. The database verification commands are separate from this suite. |
| `bun run db:auth-imports` | All three local auth exports resolved as callable functions. No auth instance or provider was used. |
| `NEXT_TELEMETRY_DISABLED=1 bun run build` | Next.js `16.5.3` production build passed. `/` was generated as static HTML. |
| Separate fresh copy under `/tmp/opencode` with no existing dependencies, `.next` or secret file | Frozen install using a separate cache, strict typecheck, all 8 tests, auth imports and production build passed. The copied lockfile matched byte for byte after the checks. |

| Path | Purpose |
|---|---|
| `package.json`, `bun.lock`, `.env.example` | Explicit commands, exact dependency resolution and a password placeholder. |
| `infra/compose.yaml` | Pinned local service, readiness check, loopback port and dedicated volume. |
| `packages/db/package.json`, `packages/db/drizzle.config.ts` | Private workspace pins and SQL generation settings. Generation does not read credentials. |
| `packages/db/src/schema.ts`, `packages/db/migrations/0000_p0_db_fixture.sql`, `packages/db/migrations/meta/0000_snapshot.json`, `packages/db/migrations/meta/_journal.json` | One synthetic table, reviewed SQL and Drizzle Kit metadata. |
| `packages/db/src/local-connection.ts`, `packages/db/scripts/verify.ts`, `packages/db/scripts/check-auth-imports.ts` | Fixed local connection and server identity check, explicit migration and fixture commands, and local auth import and type checks. |
| `docs/adr/0003-database-foundation.md`, `docs/learning/0003-database-foundation.md`, `docs/verification/phase-0.md`, `docs/verification/phase-0-dependencies.tsv` | Decisions, learning notes, results and license inventory. |

**Limits:** The database check used the Linux amd64 image and one disposable bootstrap role. Restart and recreation qualify continuity on an intact volume. Backup and restore, role separation, concurrent migrations, an upgrade from an earlier schema and hosted PostgreSQL compatibility still need evidence. Authentication qualification stops at imports and types. Production schemas, authentication behavior and the P0-03 journal, outbox and cursor work remain separate. A literal clean checkout with Increment C awaits an owner commit. `AGENTS.md` and all six approved requirements documents match their starting versions. No acceptance status advanced, no volume was deleted, and no commit, push, deployment or external provisioning occurred.

## 10. P0-02 merged commit verification

**Date:** 24 December 2026

**Status:** P0-02 closed for local toolchain qualification by the owner. Section 9 contains the existing disposable PostgreSQL evidence. Phase 0 Gate A remains open.

PR #2 was verified in a detached Git worktree at `5ee1fb02bd94d006561ede25f65d45907179f1a0`, confirmed on `origin/main`. The worktree began clean with no `node_modules`, `.next` or `.env.db.local`. The checks ran on Linux x64 with Bun `1.5.0`, Node `24.19.0` and Git `2.53.0`, using a separate home and initially empty Bun cache. The check environment contained only the tool path, scratch home and `NEXT_TELEMETRY_DISABLED=1`. The registry was used for anonymous package downloads.

| Check | Observed result |
|---|---|
| `bun install --frozen-lockfile --ignore-scripts --registry=https://registry.npmjs.org --cache-dir="$HOME/cache"` | Passed. Bun reported 138 packages installed. |
| `bun run typecheck` | Passed. Root and web TypeScript checks used the locked `6.0.3` compiler with `strict`, `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`. Next.js generated route types. |
| `bun run test` | 8 passed, 0 failed, 9 assertions across 2 files. |
| `bun run db:auth-imports` | Passed. Better Auth, passkey and Drizzle adapter exports loaded. This checks imports and types, with no auth session or provider call. |
| `bun run build` | Passed with Next.js `16.5.3` and Turbopack. `/` and `/_not-found` were prerendered as static content. |
| `cmp` against `git show HEAD:bun.lock` and `git status --porcelain` | Exact byte match after installation and again after all checks. The checkout was clean before the report and design drafts were added. |

`bun.lock` SHA256 before and after: `1c6b7ba2465153cb1f4917d67fdf5d256942030a0b08e809e4a537c974a9a902`.

### Dependency license evidence and limits

Compared the [committed inventory](phase-0-dependencies.tsv) with the distinct external package names and versions in `bun.lock` and with installed package manifests. All 277 distinct name and version pairs had matching inventory rows, 20 direct and 257 transitive. All 138 Linux x64 packages matched the installed flag and declared license. The remaining 139 rows retain the registry evidence from Section 9; their package contents were outside this install.

| Installed package | Declaration and evidence |
|---|---|
| `@img/sharp-libvips-linux-x64@1.3.5` | `LGPL-3.0-or-later`. Contains `lib/libvips-cpp.so.8.18.8`, a `versions.json` and a README with component license terms. The package contains no standalone `LICENSE`, `COPYING` or `NOTICE` file. The README names LGPL components, Cairo under MPL 1.1 and AOM with separate patent terms, among others. |
| `lightningcss@1.33.0`, `lightningcss-linux-x64-gnu@1.33.0` | `MPL-2.0`. Both packages contain a `LICENSE` file. |
| `caniuse-lite@1.0.30001835` | `CC-BY-4.0`. Contains a `LICENSE` file. |
| `graceful-fs@4.2.12` | `BlueOak-1.0.0`. Contains `LICENSE.md`. |
| Local shadcn wrapper | `apps/web/components/ui/LICENSE.shadcn` retains the MIT notice. The wrapper is outside the npm counts. |

Package declarations and spot checks establish the local inventory, not distribution clearance. Before distributing an artifact, identify what it ships and review the applicable notices, attribution and source obligations, including libraries bundled in native binaries. The PostgreSQL image and its operating system packages are outside the npm inventory. The production build confirms compilation; it does not establish that the native packages are included in, or excluded from, a distribution.

No database or server was started for this rerun. The existing checkout, `AGENTS.md` and the six approved requirements were left intact. No credentials, production infrastructure, commit or push were used.

## 11. F0-004 pure project event verification

**Date:** 24 December 2026

**Status:** All five slice criteria passed locally. Ready for owner review.

**Revision:** Uncommitted changes on `p0-03-project-events`, based on `5ee1fb02bd94d006561ede25f65d45907179f1a0`. Linux x64, Bun `1.5.0`, Node `24.19.0`, TypeScript `6.0.3`.

| Criterion | Observed evidence |
|---|---|
| `AC-1` | `packages/events/src/project.test.ts` drives the public package entry points from an absent project through creation and two renames. The project ID is preserved and versions advance from `0` to `3`. |
| `AC-2` | Project codec tests cover unknown and missing fields, incorrect field types, UUIDv4 and UTC timestamp rules, name normalization and bounds, and unsupported schema versions. Sixty emoji pass the 120 UTF16 code unit bound; sixty one fail. Strict TypeScript checks the three schema outputs against the domain types with `satisfies`. |
| `AC-3` | `packages/core/src/project.test.ts` covers wrong stream, stale version, illegal transitions, duplicates, gaps, reversed history and exhaustion. The codec tests reject unsafe stream versions and confirm a rename to the same trimmed name fails. Failures return a stable code with no replacement state or event. |
| `AC-4` | The core test repeats a decision on frozen inputs. The codec tests compare JSON replay with incremental application, including equal and decreasing timestamps. Raw replay decodes and applies each entry before reading the next, per owner review. It returns the first failure with its zero based index and no state. A test proves a later malformed event is never read after an earlier transition failure. |
| `AC-5` | Both package exports resolve in tests. Bun's import scan found no runtime imports in core and only `zod` in events. The core manifest has no runtime dependencies. Workspace installation, strict typecheck, all tests and the web build passed. |

| Command | Observed result |
|---|---|
| `bun install --frozen-lockfile --ignore-scripts --registry=https://registry.npmjs.org --cache-dir=/tmp/opencode/forge-p002.Bp9jxG/cache` | Passed after generating the workspace lock change with Bun. Existing external lock entries are unchanged and the events workspace uses the existing Zod pin `4.6.7`. |
| `NEXT_TELEMETRY_DISABLED=1 bun run typecheck` | Passed for all workspace TypeScript and Next.js route types. |
| `bun run test` | 54 passed, 0 failed, 167 assertions across 3 files. |
| `NEXT_TELEMETRY_DISABLED=1 bun run build` | Passed with Next.js `16.5.3`; `/` and `/_not-found` were prerendered as static content. |

The updated `bun.lock` SHA256 stayed `8420e53e4c2e2e62240d3ef2b9295c6299234ef38a7f718c3c63a10dfb5798be` through the frozen install and checks. `AGENTS.md` and all six approved requirements matched the branch base.

This evidence covers pure behavior with synthetic input. `F0-005` still needs real PostgreSQL checks for concurrent append, request deduplication and projection rebuild. Commit ordering, outbox and SSE remain later experiments. This result does not advance the approved parity matrix or close Phase 0 Gate A.

## 12. F0-005 Increment A: Journal schema and migration

**Date:** 24 December 2026

**Status:** `AC-1` passed on the existing disposable cluster. Increment A is ready for owner review. Phase 0 Gate A remains open.

**Target:** The original container `94829c930f94` and volume `forge-p0-db_pgdata`, with PostgreSQL `18.7 (Debian 18.7-1.pgdg12+5)`. The container was stopped at the start. Docker confirmed the approved image, loopback port and volume mount. The existing guard confirmed database, role and cluster `forge_p0_disposable` and PostgreSQL major `18` before allowing any query other than the identity check.

| Check | Observed result |
|---|---|
| `bun run db:verify connection` and `bun run db:verify inspect` | Guard passed. Before migration there was one history row, one original synthetic fixture and no `event_clock` table. |
| `bun run db:generate --name=atomic_event_store` | Generated one migration and snapshot. Drizzle Kit could not serialize a JavaScript bigint default on the first generation attempt. Using SQL `DEFAULT 0` allowed generation while retaining PostgreSQL bigint columns and Drizzle bigint mode. After the seed was added, regeneration reported no schema changes. |
| `bun run db:verify migrate`, first invocation | The first migration run added history ID `2` and seeded exactly `(true, 0)`. Its second run preserved the two history rows, fixture and clock. Catalog verification initially flagged the named PostgreSQL 18 `NOT NULL` constraints. The script now checks nullability with column metadata and checks other constraints separately. The applied SQL was unchanged. |
| `bun run db:verify migrate`, corrected verifier | Both runs succeeded with no further migrations or seeds. The catalog returned all five tables and 29 columns with the expected types and nullability, 33 validated primary key, unique, foreign key and check constraints, and 11 valid indexes. The output included the definitions, including restrictive foreign keys and the index limited to events with a correlation ID. |
| `bun run db:verify read 8dd6a093-22e5-4d3d-bb10-7f9bee844c9d` | The original synthetic row was readable. The ordered fixture snapshot held one row before and after, with the same SHA256 `6cb5ad6b08628554847a8735b9323dbfa8eced5d96464d9471d34d82044e5a49`. |
| `NEXT_TELEMETRY_DISABLED=1 bun run typecheck` and `bun run test` | Strict typecheck passed. All 54 existing tests passed with 167 assertions across 3 files. |

| History ID | Migration | Drizzle journal timestamp | SQL SHA256 |
|---|---|---|---|
| `1` | `0000_p0_db_fixture` | `1798053664061` | `1ff7504d6ebe34204171a527553e95927e652de89e9728a4289ef9062a818748` |
| `2` | `0001_atomic_event_store` | `1798118181328` | `d697a532b522e462b6e933cf7d3a84c37d4959ce793475e4d9be2d50f06cb71f` |

The original SQL, snapshot and journal entry match the branch base. The new migration adds the five tables and only one seed row. The guarded runner checks existing migration hashes before applying anything, then compares history, fixture and clock across both runs. `AGENTS.md`, all six approved requirements, the Compose file and the lockfile are unchanged.

This evidence covers schema and migration behavior on the disposable bootstrap role. No command writes or advanced clock values were exercised. Application enforcement of finalized receipts and nonempty committed heads, transaction rollback, commit recovery, contention, projection rebuild and production role separation still need evidence. Increments B through D were not started.

## 13. F0-005 Increment B: Atomic command persistence

**Date:** 24 December 2026

**Status:** `AC-2` passed on the existing disposable PostgreSQL 18.7 cluster. Increment B is ready for owner review. Phase 0 Gate A remains open.

**Revision:** Uncommitted changes on `p0-03-event-store`, based on `538c18c`. The unchanged loopback connection guard verified the database, role, cluster name and server major.

| Check | Observed result |
|---|---|
| `bun install --frozen-lockfile --ignore-scripts` | Passed. The lock change adds only the two local workspace links from `@forge/db`. |
| `NEXT_TELEMETRY_DISABLED=1 bun run typecheck` and `bun run test` | Strict typecheck passed. All 54 tests passed, with 167 assertions across 3 files. |
| `bun run db:verify-event-store basic` | Passed. Synthetic project `2197ba39-9260-4538-90a3-2b6b141c45f2` was created at stream version `1` and cursor `1`, then renamed at version `2` and cursor `2`. |
| Stored data | Both events decoded back to the same facts, including millisecond UTC timestamps and their supplied IDs. The projection followed both versions. Independent guarded reads found two events, two finalized receipts, one head and one projection added. The head ended at version `2` and cursor `2`. |
| Sequential retry | Retrying the original create after the rename with an equivalent trimmed name returned exactly the original result, including its event ID, request ID, version and cursor. The metadata function was not called, and the database snapshot did not change. |
| Rejected commands | Blank name, invalid actor, malformed event context, rename before creation, same name, duplicate creation and stale version each returned a typed failure. A fresh guarded read after each rejection showed no additional rows or clock advance. The committed project facts, head, projection and receipts remained unchanged. No unfinished receipts or committed version `0` heads were found. |
| `bun run db:verify inspect` after the run | Both original migration records and the fixture fingerprint were unchanged. The singleton clock held `2`. |

The basic harness proves the sequential write path and rollback on rejection before final writes. It did not inject a lost commit response or connection close failure. Deliberate rejected inserts still need to prove enforcement of important database constraints in subsequent integration tests. Concurrent writers, rollback after partial writes, commit recovery, cross stream cursor ordering, projection rebuilding and restart durability remain pending. The applied migration, core and event contracts, and approved requirements were unchanged.

## 14. F0-005 Increment C: Concurrency, idempotency and rollback

**Date:** 24 December 2026

**Status:** `AC-3`, `AC-4` and `AC-5` passed on the existing disposable PostgreSQL 18.7 cluster. Phase 0 Gate A remains open.

**Revision:** Uncommitted changes on `p0-03-event-store` at `97144a2`, with the same file tree as reviewed commit `fd793ab`. Docker reported the existing container healthy and the guarded connection confirmed its database, role, cluster and major version. The starting cursor was `2`.

`bun run db:verify-event-store concurrency` passed twice using independent synthetic IDs. The rename fixtures were `9b6b59a5-b432-4d2d-83aa-2ee9b263a949` and `fec99163-62f1-4c53-8963-d37cf9b7f803`. Each writer had its own guarded connection. An independent guarded observer checked `pg_blocking_pids` and the waiting SQL statement before releasing the first writer. Promise gates bounded each wait and released both writers on exit.

| Blocked operation | Run 1: waiter → blocker | Run 2: waiter → blocker | Observed outcome |
|---|---|---|---|
| Rename head lock, `FOR UPDATE` | `13406 → 13405` | `13479 → 13478` | One rename committed. The other returned `STALE_VERSION`, expected `1`, actual `2`. |
| New stream head insert | `13410 → 13409` | `13483 → 13482` | One create committed. The other returned `STALE_VERSION`, expected `0`, actual `1`. |
| Identical receipt claim | `13412 → 13411` | `13485 → 13484` | Both calls returned the same outcome. The waiting caller generated no event metadata. |
| Receipt claim with original writer rolling back | `13416 → 13415` | `13489 → 13488` | Original writer returned `STORE_INTEGRITY`. The waiting caller accepted the same key once. |
| Clock update on different streams, first writer commits | `13423 → 13422` | `13502 → 13501` | Neither fact was visible while A held the clock. After A committed and before B committed, only A was visible. B committed the next cursor. |
| Clock update on different streams, first writer rolls back | `13425 → 13424` | `13504 → 13503` | Neither fact was visible after A rolled back and before B committed. B committed using the cursor A had allocated but never published. |

| Case | Events | Heads | Projections | Receipts | Cursor in runs 1 and 2 |
|---|---:|---:|---:|---:|---|
| Competing renames, excluding setup create | +1 | 0 | 0 | +1 | `3 → 4`, `14 → 15` |
| Different fingerprint and identical retry after rename | 0 | 0 | 0 | 0 | Remained `4`, `15` |
| Competing creates | +1 | +1 | +1 | +1 | `4 → 5`, `15 → 16` |
| Concurrent identical requests | +1 | +1 | +1 | +1 | `5 → 6`, `16 → 17` |
| SQL failure after final writes | 0 | 0 | 0 | 0 | Remained `6`, `17` |
| Reuse of original key after rollback | +1 | +1 | +1 | +1 | `6 → 7`, `17 → 18` |
| Waiting claimant after rollback | +1 | +1 | +1 | +1 | `7 → 8`, `18 → 19` |
| Real commit with simulated acknowledgement loss | +1 | +1 | +1 | +1 | `8 → 9`, `19 → 20` |
| Retry to reconcile that receipt | 0 | 0 | 0 | 0 | Remained `9`, `20` |
| Confirmed new write with simulated cleanup failure | +1 | +1 | +1 | +1 | `9 → 10`, `20 → 21` |
| Receipt lookup and stale rejection with simulated cleanup failure | 0 | 0 | 0 | 0 | Remained `10`, `21` |
| Cursor contention with both commits | +2 | +2 | +2 | +2 | `10 → 11 → 12`, `21 → 22 → 23` |
| Cursor contention with A rollback | +1 | +1 | +1 | +1 | `12 → 12 → 13`, `23 → 23 → 24` |
| Rejected insert probes | 0 | 0 | 0 | 0 | Remained `13`, `24` |
| **Each run, including setup create** | **+11** | **+10** | **+10** | **+11** | **`2 → 13`, `13 → 24`** |

A different fingerprint returned `IDEMPOTENCY_CONFLICT` even when the command was stale. Retrying the original create after rename returned its version `1` outcome. The first rollback probe saw the event, head, projection, receipt and clock increment on the writer's connection before PostgreSQL raised SQLSTATE `22012`. The observer saw none of them. The API returned `STORE_INTEGRITY`, and the original key succeeded on retry.

For reconciliation, PostgreSQL returned a real `COMMIT` response. The harness then deliberately reported `COMMIT_UNKNOWN` to the caller. An observer read the committed receipt, and the original key returned that exact outcome without another write. No network interruption was induced. The cleanup probe closed each real client first, then simulated a close error at the helper boundary. The confirmed commit, confirmed existing receipt and `STALE_VERSION` outcome were preserved, with separate cleanup warnings.

The database returned exact decimal text for `9007199254740991`, `9007199254740992` and `9223372036854775807`. The adapter accepted only the first as a JavaScript stream version and kept all three exact as cursor values. The probes did not change the clock.

| SQLSTATE | Rejected inserts on PostgreSQL |
|---|---|
| `23505` | Duplicate event cursor, duplicate stream version and a second singleton clock row. |
| `23514` | Unsafe stream head version, event payload that was not an object, blank projection name and incomplete receipt finalization. |
| `23503` | Event and projection with no referenced stream head. |

The insert probes used savepoints and rolled back their enclosing transaction. No existing journal fact was changed. Neither run left an unfinished receipt or committed version `0` head.

After both runs, `bun run db:verify migrate` ran both migration passes at cursor `24`. Both migration records and the existing fixture fingerprint were unchanged. Ordered row fingerprints and counts also matched before and after for the clock, 24 events, 21 heads, 21 projections, 24 receipts and the one original fixture. The migration SQL and snapshot files are unchanged.

`bun install --frozen-lockfile --ignore-scripts`, strict `bun run typecheck` and all 54 unit tests passed, with 167 assertions. The first typecheck exposed an inferred UUID template type in the harness; the test helper now accepts the domain's string type. Both final database runs passed. Projection rebuilding, writer contention with rebuild, restart durability and real transport interruption remain outside this evidence.

## 15. F0-005 Increment D: Projection recovery and restart durability

**Date:** 24 December 2026

**Status:** `AC-6` passed on the existing disposable PostgreSQL 18.7 cluster. All six `F0-005` criteria now have local evidence. Closure is proposed for owner review. Phase 0 Gate A remains open.

**Revision:** Uncommitted changes on `p0-03-event-store` at `97144a2`, on top of the reviewed Increment C work. The original database guard verified the loopback target, database, role, cluster name and server major.

### Recovery evidence

`bun run db:verify-event-store recovery` passed. The first two rebuilds each reconstructed all 22 project rows into empty temporary staging. The published rows exactly matched the previous view by project ID, name and version. Separate guarded reads found the complete journal, heads, receipts and clock unchanged after each rebuild.

| Scenario | Observed result |
|---|---|
| Point read and repair | A valid absent project returned `null`, and an invalid ID returned `INVALID_PROJECT_ID`. The guarded read returned `PROJECTION_MISMATCH` for a malformed stored name and separately for a version that disagreed with the head. A successful rebuild repaired the drift in the synthetic projection. |
| Invalid journal input | The harness replaced decoder input for event index `0` in the second stream, after the first stream had staged. Recovery returned `HISTORY_INVALID` with cause `INVALID_EVENT`. No journal fact was edited. The full prior projection and authoritative rows remained identical. |
| Failure after publication work | The writer connection saw the rebuilt view after its upsert while an ordinary reader still saw the prior view. A real PostgreSQL division by zero raised SQLSTATE `22012`. Recovery returned `STORE_INTEGRITY`, and rollback preserved the complete prior projection and authoritative rows. |
| Writer blocks rebuild | `pg_blocking_pids` showed rebuild PID `18545` waiting for writer PID `18544` at `LOCK TABLE public.stream_heads`. An ordinary reader saw version `1` while the writer was held. After writer commit it saw version `2`, including while the rebuild was publishing. The rebuild did not revert the write or change authoritative rows. |
| Rebuild blocks writer | `pg_blocking_pids` showed writer PID `18557` waiting for rebuild PID `18550` at the stream head insert. An ordinary reader saw the old drifted name during the rebuild. It saw restored version `1` after publication and then version `2` when the writer committed its one append. The journal, heads, receipts and clock were identical before and after the rebuild itself. |

### Restart evidence

`restart-write` created and renamed synthetic project `19ca5c41-59aa-43bf-b856-e3b7d079bffc` at cursors `43` and `44`. The evidence file was created exclusively in a local scratch directory with mode `0600`. It contained only synthetic identifiers, the retry key, accepted outcomes and the original server start time.

An independent guarded query found zero other PostgreSQL client sessions immediately before restarting the existing Compose `postgres` service. Docker retained container `94829c930f94` and volume `forge-p0-db_pgdata` mounted at `/var/lib/postgresql`. After the service was healthy, the guard passed again. `restart-read` observed the server start time change from `2026-12-24T13:14:32.079620Z` to `2026-12-24T14:50:14.722422Z`. It read the original facts, head and projection. Retrying the create returned the identical receipt at cursor `43` and left the full authoritative state and projection unchanged.

### Final acceptance and regressions

| Criterion | Evidence |
|---|---|
| `AC-1` | Section 12 records the additive migration and singleton seed. The guarded migration runner repeated both passes after restart at cursor `44`; the two history rows, original fixture and existing clock value remained unchanged. A separate fixture read passed. |
| `AC-2` | Section 13 records the basic command evidence. `bun run db:verify-event-store basic` also passed during final regression, creating and renaming a fresh synthetic project at cursors `30` and `31` and rejecting invalid commands without durable changes. |
| `AC-3` | Section 14 records both independent concurrency runs, observed backend blockers, stale writer rejection and receipt precedence. The final concurrency regression passed again at cursors `31` through `42`. |
| `AC-4` | Section 14 records real SQL rollback, retry after rollback, and confirmed outcomes despite simulated acknowledgement or cleanup failure. The final concurrency regression also passed these scenarios. |
| `AC-5` | Section 14 records cursor order and reuse on rollback, exact bigint conversion and deliberate PostgreSQL constraint rejections. The final concurrency regression also passed these scenarios. |
| `AC-6` | Complete projection comparison, both contention directions, ordinary reader visibility, atomic repair and rollback, and restart durability are recorded above. |

Frozen Bun installation and strict workspace typecheck passed. All 54 unit tests passed with 167 assertions. The Next.js production build passed and rendered `/` and `/_not-found` as static pages. The applied migrations, approved requirements and original fixture were preserved.

The restart proves continuity on the same disposable volume. It does not establish backup restoration, production role separation, behavior under a real network interruption, or acceptable rebuild times for a larger journal. Outbox and SSE remain outside `F0-005`.

## 16. F0-005 handover verification

**Date:** 25 December 2026

**Status:** `AC-1` through `AC-6` verified locally; ready for owner review. Phase 0 Gate A remains open.

The working tree started clean at `a6c75cb`, matching the local `origin/main` reference. Increment D was already present. The rerun used the original loopback only PostgreSQL 18.7 service and `forge-p0-db_pgdata` volume, with Bun 1.5.0 and Node 24.19.0.

| Criteria | Rerun and observed result |
|---|---|
| `AC-1` | `bun run db:verify migrate` verified all five tables. Both migration passes preserved the two history rows, the original fixture fingerprint and cursor `64`. `bun run db:verify read 8dd6a093-22e5-4d3d-bb10-7f9bee844c9d` read the original fixture. The initial seed evidence is in section 12. |
| `AC-2` | `bun run db:verify-event-store basic` created and renamed a fresh project at cursors `45` and `46`. Stored facts, the projection and both receipts matched. Rejected requests left no new durable rows or clock advance. |
| `AC-3` to `AC-5` | `bun run db:verify-event-store concurrency` passed at cursors `46` through `57`. PostgreSQL identified blockers for the head, receipt and clock. SQLSTATE `22012` rolled back the final writes. The original key recovered a committed outcome after simulated acknowledgement loss. Bigint values round tripped exactly and rollback let the next writer reuse the unpublished cursor. |
| `AC-6`, recovery | `bun run db:verify-event-store recovery` passed on the committed code and again after making the failure probe create both of its own fixtures. The final run rebuilt all 53 rows twice and preserved the journal, heads, receipts and clock across each rebuild. An invalid decoder input and SQLSTATE `22012` after the upsert both left the live view unchanged. PostgreSQL showed rebuild PID `274` waiting on writer `273` at `LOCK TABLE public.stream_heads`, and writer PID `280` waiting on rebuild `279` at the head insert. Ordinary reads saw only committed views in both races. |
| `AC-6`, restart | `restart-write` and `restart-read` used the same private scratch file, mode `0600`. With zero other PostgreSQL client sessions, Compose restarted container `94829c930f94` on the same volume. The guarded postmaster start time changed from `2026-12-25T10:04:55.242993Z` to `2026-12-25T10:05:22.994733Z`. The original facts, head and view survived. A retry returned the original create receipt at cursor `63` without changing state. |

After the fixture fix, the frozen install, strict typecheck, 54 unit tests (167 assertions), and Next.js production build all passed. The lockfile matched the committed bytes. The database logs are in `/tmp/opencode/forge-f0005.dei18r/database.log` and `recovery-after-fixture-fix.log`; the workspace log is in `workspace.log` in the same directory.

To reproduce, start the existing disposable service as in section 9. Run `db:verify-event-store` with `basic`, `concurrency`, then `recovery`, each via `bun run`. Run `restart-write` with a new file path under a private scratch directory. Use the Compose restart and health check from Increment D in the specification, then run `restart-read` with the same file path. Run `db:verify migrate` afterward and compare the migration and fixture evidence.

The separate code and evidence review is recorded in [the handover review](../reviews/2026-12-25-p0-03-event-store.md). This verification does not change canonical acceptance statuses.

## 17. F0-006 Increment A: Atomic outbox intent

**Date:** 25 December 2026

**Status:** `AC-1` passed on the guarded local PostgreSQL 18.7 service. Ready for owner review.

**Revision:** Working tree on `p0-03-event-store` at `5c3162d`. The existing service used port `127.0.0.1:55432` and volume `forge-p0-db_pgdata`. The connection guard verified the database, role, cluster and server major.

| Check | Observed result |
|---|---|
| `bun run db:verify migrate`, first invocation | Applied `0002_project_outbox` as migration `3`. The sixth verified store table had five columns, seven validated constraints and two valid unique indexes. The second migration pass changed nothing. Both passes preserved the original fixture, 70 events and receipts, 55 heads and projections, and cursor `70`. The outbox had zero rows, so prior events were not backfilled. |
| `bun run db:verify-event-store basic` | Project `76e31294-d57f-4776-874e-663a20602d64` created event `d23c1603-0932-4506-b5b3-ccb065a2e597` at cursor `71`. Exactly one pending row referenced that event and its cursor. The rename at cursor `72` added no intent. The equivalent create retry returned the original receipt, generated no metadata and added no row. Rejected writes left counts and cursor unchanged. |
| `bun run db:verify-event-store concurrency` | The writer saw its event, receipt, head, projection, intent and clock increment before SQLSTATE `22012`. An independent connection saw none of them. After rollback the cursor stayed at `76`, and the original key then committed one intent at `77`. Competing creates and concurrent identical commands each yielded one intent. Retrying after a simulated lost commit acknowledgment added no intent. PostgreSQL rejected an invalid key, a missing event reference and completion without a timestamp. |
| `bun run db:verify-event-store recovery` | Both rebuilds matched all 68 projects and left the journal, receipts, heads, clock and outbox unchanged. The failure and writer contention checks also passed. |
| Migration rerun and older receipt | Both passes preserved cursor `89`, all 15 pending intents, 89 events and receipts, 70 heads and projections, and the original fixture. A guarded retry of a create from cursor `1` returned the preexisting receipt without enqueueing work or moving the cursor. Drizzle regeneration reported no schema changes. |
| Workspace | Strict `bun run typecheck`, all 54 unit tests with 167 assertions, and `git diff --check` passed. |

Reproduce with `bun run db:verify migrate`, then `bun run db:verify-event-store` with `basic`, `concurrency` and `recovery` in that order, followed by another migration check. Run the database checks serially. Local logs are in `/tmp/opencode/forge-f0006-a.HJKvkD/`. The prior migrations, fixture and synthetic rows were preserved. The service was returned to its initial stopped state after a guarded query found zero other client sessions. No provider calls or SSE behavior were exercised. Phase 0 Gate A and canonical acceptance statuses remain open.

## 18. F0-006 Increment B: Recover the fake effect

**Date:** 25 December 2026

**Status:** `AC-2` passed on guarded local PostgreSQL 18.7. Ready for owner review.

**Revision:** Working tree on `p0-03-outbox-recovery` at `6b6742e`. The existing service and `forge-p0-db_pgdata` volume were reused.

| Check | Observed result |
|---|---|
| `bun run db:verify migrate` | Migration `0003_p0_fake_effect_receipts` added an empty receipt table with three required columns and two unique keys. The fixture, 15 existing outbox rows, journal, head, projection and command receipt fingerprints, and cursor `89` were unchanged on both passes. |
| Exit before effect | The child reached the call boundary and exited with code `61`. An independent connection saw a pending intent without a receipt. A fresh child applied the effect once and completed the intent. Cursors were `90` and `112` in two runs. |
| Exit after effect commit | The child exited with code `62` after PostgreSQL confirmed the receipt insert. The observer saw the committed receipt and no completion. A fresh child reused that exact receipt ID and time and wrote completion without reaching the effect call. Cursors were `91` and `113`. |
| Failed receipt lookup | A separate connection locked the fake receipt table. The child’s receipt query failed with SQLSTATE `55P03` and returned `OUTCOME_UNKNOWN`. The child did not reach the effect call. The intent stayed pending without a receipt. After the lock was released, a fresh child ran the effect once and completed the intent at cursors `92` and `114`. |
| Manual worker and regressions | `bun run db:run-project-outbox 372057e0-3579-4aa9-b87e-5224bf6e9cd0` completed the synthetic intent created by `basic`. An identical manual run returned the same completion. `basic`, `concurrency` and `recovery` passed. The final migration rerun preserved all 36 intents, seven fake receipts and cursor `114`. |
| Workspace | Frozen Bun install, strict typecheck, all 54 unit tests with 167 assertions, and `git diff --check` passed. Drizzle regeneration found no schema changes. |

Reproduce with `bun run db:verify migrate`, then `bun run db:verify-event-store outbox`. Run these commands serially on the existing disposable service. The verification harness launches fresh child processes, checks their exit codes, and waits for each child to exit before the next run. Logs are in `/tmp/opencode/forge-f0006-b.n6wvdY/`. The service was returned to its initial stopped state after the guard confirmed zero other client sessions. The synthetic rows and volume were kept. This demonstrates two commit boundaries on one cluster and a real receipt query failure. It does not qualify an external provider, worker concurrency or SSE reconnect.
