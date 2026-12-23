# Forge — Reference Feature and Architecture Parity Matrix

**Version:** 1.0 · 23 December 2026
**Document type:** Behavioural parity and implementation traceability
**Status:** Final traceability baseline companion to Forge PRD v1.0 and Engineering Implementation Plan v1.1. Greenfield; all 212 criteria are Planned, not passed.  
**Reference:** [`ski043/marshal-factory-v2`](https://github.com/ski043/marshal-factory-v2) (architectural and behavioural study only)
**Reference comparison revision:** [`641b310ada40535c1968960d925a7ab44d2f217a`](https://github.com/ski043/marshal-factory-v2/commit/641b310ada40535c1968960d925a7ab44d2f217a) located 23 December 2026; evidence paths inherited from the original inspection must be rechecked at this revision in Phase 0; no claim that every path has been revalidated.  
**Purpose:** Define observable parity, intentional deviations, Forge-only capabilities, delivery phases and original acceptance criteria. Every Forge capability will be implemented from scratch in a fresh repository. Do not fork, port or copy upstream source, schemas, tests, configuration, UI or assets.

---

## 1. Status definitions

| Classification | Meaning |
|---|---|
| **Equivalent** | Independently implement the same observable capability, not upstream code. |
| **Adapted** | Independently implement with Forge-specific behaviour or defaults. |
| **Enhanced** | Independently implement a broader capability, with the reference as a behaviour benchmark. |
| **Original** | Design and build a Forge-specific capability beyond reference parity. |
| **Exclude** | Deliberately omit a feature incompatible with single-owner scope; verify it cannot be accessed. |
| **Planned / Implemented / Verified / Blocked** | Separate Forge delivery status: planned until original implementation exists; verified only after the named acceptance criterion passes with relevant reproducible evidence. |

A reference code path is only evidence of upstream behaviour. It does not establish Forge implementation, compatibility or acceptance. Test IDs are the requirement ID prefixed `AT-`; final evidence must record test path, fixture/commit, environment, run date and result. All statuses start Planned. Exclusions are verified by negative tests. The implementation plan Appendix A assigns every requirement to a primary epic and any follow-up gates; the matrix remains authoritative for the observable criterion. Phase ranges indicate incremental development, not verification of a later capability by an earlier prototype.

## 2. Executive summary

Forge should independently build the factory engine and native engineering workspace, preserving behavioural parity, boundary discipline and the agreed technology choices. Development is learning-first: study, design, author, test, explain and document.

| Product area | Reference position | Forge treatment | Phase |
|---|---|---|---|
| Core technologies | Established | Equivalent — implement independently | 0–1 |
| Authentication | Owner plus member accounts | Adapted — implement owner-only behavior | 1 |
| Project management | Job-oriented board | Original project/task domain | 1 |
| GitHub integration | Implemented foundation | Equivalent + enhancement — implement independently | 1 |
| Agent orchestration | Four ACP harnesses | Equivalent — implement independently | 2 |
| Job lifecycle | Durable state machine | Equivalent + enhancement — implement independently | 2 |
| Render execution | Render Sandboxes and Workflows | Equivalent — implement independently | 2 |
| Human takeover | Steering and takeover foundation | Equivalent + refinement — implement independently | 2 |
| Pull requests and merging | Implemented workflow | Adapted — implement Forge-specific safety defaults | 2–3 |
| CI repair | Reference pipeline loop | Equivalent + enhancement — implement independently | 3 |
| Linear and Slack | Modules and routes present | Equivalent — implement and verify; optional connections | 3 |
| Budget enforcement | Spend tracking | Enhanced — independently implement hard budget controls | 1–2 |
| Browser testing | Browser tooling and screenshots | Enhanced — build an original verification framework | 3 |
| Deployments | Forge hosting configuration | Original application deployment management | 4 |
| Environments | Not established as a project feature | Original | 4 |
| Infrastructure as Code | Forge's own Render configuration | Original project-level capability | 4 |
| Codebase intelligence | Repository setup and context | Original indexing and retrieval system | 4 |
| DORA metrics | Not established | Original | 4 |
| Knowledge Centre | Not established | Original | 4 |
| Local Forge Runner | No production runner established | Original | 5 |
| Templates | No complete project-template system established | Original | 5 |
| Autonomous backlog execution | Not established as a backlog engine | Original, policy controlled | 5 |

## 3. Detailed feature parity matrix

### 3.1 Platform and architecture

| Requirement ID | Capability | Reference evidence (not Forge code) | Forge implementation approach | Phase | Acceptance criterion (planned) | Status |
|---|---|---|---|---|---|---|
| FG-PLT-01 | TypeScript | Root and package manifests | Equivalent — implement independently | 0–1 | Strict typecheck passes; intentional invalid type fails CI. | Planned |
| FG-PLT-02 | Bun runtime and workspaces | Root `package.json`, `bun.lock` | Equivalent — implement independently; create and pin Forge's own dependencies | 0–1 | Clean Bun frozen-lockfile install builds all workspaces; pin changes are explicit. | Planned |
| FG-PLT-03 | Next.js App Router | `apps/web` | Equivalent — implement independently | 0–1 | Build and serve an App Router authenticated route; unauthenticated access redirects. | Planned |
| FG-PLT-04 | React and Tailwind CSS | `apps/web/package.json` | Equivalent — implement independently | 0–1 | Render responsive light/dark UI; keyboard and contrast checks pass. | Planned |
| FG-PLT-05 | Base UI / coss component approach | Web dependency and UI structure | Equivalent — use the same open-source component libraries; develop Forge identity | 0–1 | Original components meet focus, keyboard and aria requirements; no upstream assets. | Planned |
| FG-PLT-06 | Zod validation | Shared package dependencies | Equivalent — implement independently at boundaries | 0–1 | Reject invalid and oversized inputs at API/event/recipe boundaries. | Planned |
| FG-PLT-07 | Better Auth | `apps/web/src/auth.ts` | Equivalent — implement independently | 1 | Only designated owner authenticates through Better Auth; expired/revoked sessions fail. | Planned |
| FG-PLT-08 | PostgreSQL | `packages/db` | Equivalent — implement independently | 0–1 | Migration, transactional append and concurrent connection tests succeed. | Planned |
| FG-PLT-09 | Drizzle ORM and migrations | `packages/db` | Equivalent — implement independently | 0–1 | Apply migrations to empty and previous-version DB; schema drift check passes. | Planned |
| FG-PLT-10 | PostgreSQL event notifications and SSE | `packages/db/src/store.ts`, web live-feed routes | Equivalent — implement independently | 2 | Disconnect after event N; reconnect and replay N+1 without loss/duplication. | Planned |
| FG-PLT-11 | Render Blueprint | `render.yaml` | Equivalent — implement independently as Forge's hosting baseline | 0–1 | Validate original Blueprint and successfully deploy only after approved quote. | Planned |
| FG-PLT-12 | Render Workflows | `apps/workflows` | Equivalent — implement independently | 2 | Start/retry a workflow with deterministic request key and reconcile outcome. | Planned |
| FG-PLT-13 | Render Cron reconciliation | `apps/reconcile` | Equivalent — implement independently | 2 | Miss a scheduled tick; next tick recovers due work and avoids duplicate dispatch. | Planned |
| FG-PLT-14 | Test infrastructure and fakes | `packages/testing`, workflow tests | Equivalent + enhancement — implement independently | All | Contract-test fakes against provider adapters; CI runs without paid services. | Planned |

**Decision:** Adopt the agreed stack in a new monorepo; implement independent configuration, contracts and tests. Change core choices only with a validated ADR and owner approval.

### 3.2 Authentication and account model

| Requirement ID | Capability | Reference evidence (not Forge code) | Forge implementation approach | Phase | Acceptance criterion (planned) | Status |
|---|---|---|---|---|---|---|
| FG-AUTH-01 | GitHub OAuth | Implemented | Equivalent — implement independently | 1 | OAuth valid owner succeeds; wrong GitHub account and invalid OAuth state fail. | Planned |
| FG-AUTH-02 | Passkeys | Implemented | Equivalent — implement independently | 1 | Register passkey for authenticated owner; sign in; reject wrong origin/challenge. | Planned |
| FG-AUTH-03 | Designated owner binding | Implemented | Equivalent — implement independently and simplify configuration | 1 | Bind immutable GitHub account ID during bootstrap; renamed login retains identity; other ID denied. | Planned |
| FG-AUTH-04 | Session management | Better Auth | Equivalent — implement independently | 1 | Session expiry, revoke, CSRF and cookie attribute tests pass. | Planned |
| FG-AUTH-05 | Member invitations | Implemented in reference | Exclude — single-owner scope | 1 | No invite endpoints/controls or invite-based sign-ins; attempted registration denied. | Planned |
| FG-AUTH-06 | Owner/member roles | Implemented in reference | Adapted — implement owner-only access | 1 | Every protected route/action rejects unauthorised identities; no team-role escalation. | Planned |
| FG-AUTH-07 | Member activity attribution | Implemented | Adapted — implement independently to one owner and system/agent actors | 1 | Timeline distinguishes owner, system and agent with stable IDs. | Planned |
| FG-AUTH-08 | Sensitive-action auditing | Implemented foundation | Enhanced — audit all new Forge operations | 1 onward | Sensitive action writes redacted actor, target, policy and correlation ID; denied action recorded. | Planned |

**Identity design rule:** Design the owner identity and actor attribution independently. Do not implement member invitations or team roles; do distinguish owner, system, agent and verified external identity for audits.

### 3.3 Project and task management

| Requirement ID | Capability | Reference evidence (not Forge code) | Forge implementation approach | Phase | Acceptance criterion (planned) | Status |
|---|---|---|---|---|---|---|
| FG-TASK-01 | Job board | Implemented | Equivalent — design an original job board, not the job model as a task model | 2 (task board in 1) | Jobs board separately displays job stages, filters and current attempt. | Planned |
| FG-TASK-02 | Project entity | No dedicated project domain established | Original | 1 | Create/archive/search project; isolated repository listing and milestones. | Planned |
| FG-TASK-03 | Repository-to-project association | Repository management exists | Enhanced — implement independently | 1 | Associate repo to project; duplicate association rejected; remove does not lose jobs. | Planned |
| FG-TASK-04 | Task/backlog entity | Job-oriented workflow exists | Original | 1 | Create/update/close task without creating an agent job. | Planned |
| FG-TASK-05 | Kanban task board | Job board exists | Enhanced — implement separate task board | 1 | Move task across valid task columns; invalid domain transition rejected. | Planned |
| FG-TASK-06 | Task priorities and labels | Some job/source metadata exists | Original task-level model | 1 | Filter and sort by saved label/priority; persist edits. | Planned |
| FG-TASK-07 | Task dependencies | Not established | Original | 1 | Reject dependency cycles; blocked task cannot auto-dispatch. | Planned |
| FG-TASK-08 | Milestones | Not established | Original | 1 | Roll up completed tasks to milestone without treating queued jobs as done. | Planned |
| FG-TASK-09 | Personal human tasks | Not established | Original | 1 | Human task persists without job; owner can delegate explicitly. | Planned |
| FG-TASK-10 | Convert a task into an agent job | Job intake exists | Original — integrate task and job domains | 1–2 | Create job for eligible task with selected repo, immutable task input and idempotency key. | Planned |
| FG-TASK-11 | Multiple attempts per task | Attempt model exists for jobs | Equivalent — independently model relationship; link attempts through jobs | 2 | Retry creates new attempt on same job; new delegation creates separate job; all visible from task. | Planned |
| FG-TASK-12 | Cross-repository project planning | Not established | Original | 1–5 | Create two repo-specific jobs for one task; honour dependency and expose partial completion. | Planned |

**Model boundary:** A task describes the work. A job represents an execution of that work. An attempt represents one execution attempt. A turn represents a unit of agent work. These must remain separate concepts.

### 3.4 Agent orchestration

| Requirement ID | Capability | Reference evidence (not Forge code) | Forge implementation approach | Phase | Acceptance criterion (planned) | Status |
|---|---|---|---|---|---|---|
| FG-ACP-01 | Agent Client Protocol | Driver and ACP dependencies | Equivalent — implement independently | 2 | Fake ACP handshake, version check, streaming, prompt, permission and cancel contract passes. | Planned |
| FG-ACP-02 | Claude Code | Harness adapter and sandbox provisioning | Equivalent — implement independently | 2 | Run isolated Claude ticket through verified draft PR; capture reported capabilities. | Planned |
| FG-ACP-03 | Codex | Harness adapter and sandbox provisioning | Equivalent — implement independently | 2 | Run isolated Codex ticket through verified draft PR; capture reported capabilities. | Planned |
| FG-ACP-04 | Cursor | Harness adapter and sandbox provisioning | Equivalent — implement independently | 2 | Run isolated Cursor ticket through verified draft PR; capture reported capabilities. | Planned |
| FG-ACP-05 | Grok Build | Harness adapter and sandbox provisioning | Equivalent — implement independently | 2 | Run isolated Grok Build ticket through verified draft PR; capture reported capabilities. | Planned |
| FG-ACP-06 | API-key authentication | Provider connections and credential storage | Equivalent — implement independently | 2 | For each provider, approved key login works, invalid/revoked key fails without leaking it. | Planned |
| FG-ACP-07 | Subscription login | Provider login flows | Equivalent — implement independently | 2 | For each provider, test current permitted login, expiry and resume; unsupported combination explicitly blocked. | Planned |
| FG-ACP-08 | Model selection | Harness and settings configuration | Equivalent — implement independently and add project defaults | 2 | Enumerate/choose compatible model per harness; reject unsupported selections. | Planned |
| FG-ACP-09 | Global/repository/job overrides | Harness selection and override logic | Equivalent + enhancement — implement independently for project-level defaults | 2 | Resolve job > repository > project > global and persist effective config at dispatch. | Planned |
| FG-ACP-10 | Provider usage reporting | Usage and spend tracking | Equivalent + enhancement — implement independently | 2 | Persist usage and source; distinguish actual, estimated, tokens-only and unknown. | Planned |
| FG-ACP-11 | Agent fallback recommendation | No complete policy established | Enhanced — implement independently | 2 (manual), 5 (advanced) | Recommend alternative on simulated outage; never switch or spend without approval. | Planned |
| FG-ACP-12 | Same-session continuity | Turn/driver protocol | Equivalent — implement independently; preserve fallback summaries when needed | 2 | Resume persisted session where supported; fallback context explicitly labelled new session. | Planned |
| FG-ACP-13 | Factory reporting interface | `packages/driver/src/report-mcp` | Equivalent — implement independently | 2 | Each adapter submits validated stage/question/PR/evidence reports; fabricated authority rejected. | Planned |
| FG-ACP-14 | Autonomous backlog selection | No dedicated backlog executor | Original | 5 | Select eligible task under all policies; stop when blocked, budget exhausted or disabled. | Planned |

The four agent integrations are a feature-parity requirement, not optional alternatives to one preferred provider.

### 3.5 Job lifecycle and reliability

| Requirement ID | Capability | Reference evidence (not Forge code) | Forge implementation approach | Phase | Acceptance criterion (planned) | Status |
|---|---|---|---|---|---|---|
| FG-JOB-01 | Job state machine | `packages/core/src/stages.ts`, `job-steps.ts` | Equivalent — implement independently | 2 | Property-test allowed transitions; illegal transition/cancelled dispatch rejected. | Planned |
| FG-JOB-02 | Attempts and retries | `retry.ts`, `packages/db/src/attempts.ts` | Equivalent — implement independently | 2 | Retry allocates distinct attempt and branch without overwriting prior evidence. | Planned |
| FG-JOB-03 | Turn lifecycle | `turns.ts`, driver and workflow modules | Equivalent — implement independently | 2 | Track turn lifecycle and dedupe repeated/gapped sequence events. | Planned |
| FG-JOB-04 | Append-only event store | `packages/db/src/store.ts` | Equivalent — implement independently | 0–1 | Concurrent expected-version writes conflict safely; repeated idempotency key returns prior result. | Planned |
| FG-JOB-05 | Rebuildable projections | `packages/db/src/projections.ts` | Equivalent — implement independently | 0–1 | Truncate derived tables in isolated DB and replay to identical canonical state. | Planned |
| FG-JOB-06 | Idempotent workflow tasks | Workflow and database boundaries | Equivalent — implement independently | 2 | Crash before/after external mutation; reconcile existing effect, do not duplicate. | Planned |
| FG-JOB-07 | Crash recovery | `apps/workflows/src/crash-suite.test.ts` | Equivalent + enhancement — implement independently | 2 | Inject web/workflow/sandbox failures at boundaries; recover or expose explicit unrecoverable reason. | Planned |
| FG-JOB-08 | Webhook deduplication | Delivery records and source adapters | Equivalent — implement independently | 2–3 | Send duplicate/out-of-order/missing deliveries; one logical effect and reconciliation catches misses. | Planned |
| FG-JOB-09 | Reconciliation | `apps/workflows/src/reconcile`, `apps/reconcile` | Equivalent — implement independently | 2 | Restart scheduler with stale leases/due jobs; renew/fence leases and recover. | Planned |
| FG-JOB-10 | Sandbox cleanup | Sweep and retention modules | Equivalent — implement independently | 2 | Verify orphaned sandbox is removed idempotently; retain active attempt. | Planned |
| FG-JOB-11 | Failed-job history | Attempts and retention model | Equivalent — implement independently and align with Forge retention | 2 | Failed attempt stays inspectable through retention; archived evidence references still resolve. | Planned |
| FG-JOB-12 | Job activity timeline | Job live feed and event projections | Equivalent — implement independently | 2 | Timeline reconnect, ordered event ingestion and role-authenticated SSE verified. | Planned |

Reliability is foundational. New project, deployment and knowledge workflows must adopt the same idempotency and recovery principles.

### 3.6 Execution environments and repository onboarding

| Requirement ID | Capability | Reference evidence (not Forge code) | Forge implementation approach | Phase | Acceptance criterion (planned) | Status |
|---|---|---|---|---|---|---|
| FG-RUN-01 | Render Sandboxes | `packages/sandbox` | Equivalent — implement independently as remote default | 2 | Create/read/exec/terminate a disposable Render sandbox via Forge adapter; measured cost logged. | Planned |
| FG-RUN-02 | One sandbox per attempt | Job attempt workflow | Equivalent — implement independently | 2 | Run two attempts; each has isolated filesystem, ID and branch. | Planned |
| FG-RUN-03 | Base snapshots | Base snapshot modules | Equivalent — implement independently | 2 | Build sanitized toolchain image/snapshot; versioned manifest matches tools. | Planned |
| FG-RUN-04 | Per-repository warm snapshots | Warm snapshot modules | Equivalent — implement independently | 2 | Warm from safe recipe key, ensure second repo cannot read its state. | Planned |
| FG-RUN-05 | Network allowlists | Sandbox provisioning and policy | Equivalent — implement independently | 2 | Deny unapproved host/port and public port exposure; allowed provider traffic works. | Planned |
| FG-RUN-06 | Suspend while waiting | Sandbox lifecycle | Equivalent — implement independently | 2 | Suspend after question; resume and continue where supported; track retention limit. | Planned |
| FG-RUN-07 | Failed sandbox retention | Cleanup and retention | Equivalent — implement independently; define Forge defaults | 2 | Keep failed environment until configured TTL; then delete with audit. | Planned |
| FG-RUN-08 | `.factory/setup.json` | `packages/core/src/recipe.ts`, onboarding workflow | Equivalent — implement independently | 2 | Change/validate versioned recipe; reject unknown fields/unsafe scope; run configured commands. | Planned |
| FG-RUN-09 | Automated recipe creation | Onboarding workflow | Equivalent — implement independently | 2 | Onboard repo without recipe via owner-approved job and draft PR. | Planned |
| FG-RUN-10 | Recipe-triggered snapshot refresh | Warm snapshot lifecycle | Equivalent — implement independently | 2 | Change lockfile/recipe/base version; rebuild once; unchanged inputs use valid snapshot. | Planned |
| FG-RUN-11 | Existing GitHub repo import | GitHub App repository selection | Enhanced — implement project onboarding | 1 | Import selected App installation repo; inaccessible repos denied. | Planned |
| FG-RUN-12 | Cross-repository project context | Not established | Original | 4 | Retrieve commit-pinned cross-repo context without opening unrelated repositories. | Planned |
| FG-RUN-13 | Local Forge Runner | No production runner established | Original execution adapter | 5 | Authenticated local runner accepts leased job, isolates container, resumes/reports offline and cannot access host credentials. | Planned |

`packages/sandbox/src/local-root.ts` should be reviewed before designing the local runner. Its presence is not sufficient evidence that a supported, owner-facing local execution mode already exists.

### 3.7 Human control, review and delivery

| Requirement ID | Capability | Reference evidence (not Forge code) | Forge implementation approach | Phase | Acceptance criterion (planned) | Status |
|---|---|---|---|---|---|---|
| FG-CTRL-01 | Agent questions | Question handling and Inbox | Equivalent — implement independently | 2 | Agent emits validated question; job waits and Inbox shows once. | Planned |
| FG-CTRL-02 | Answer and resume | Question and turn workflow | Equivalent — implement independently | 2 | Owner answers exact pending question; duplicate/stale answer rejected; turn resumes. | Planned |
| FG-CTRL-03 | Steer an active turn | Job controls and turn protocol | Equivalent — implement independently | 2 | Steer active turn with bounded intent and acknowledgement; no duplicate turns. | Planned |
| FG-CTRL-04 | Interrupt | Job controls | Equivalent — implement independently | 2 | Interrupt active turn; confirm stopped, otherwise fence and reconcile. | Planned |
| FG-CTRL-05 | Take over | `packages/core/src/takeover.ts` | Equivalent — implement independently | 2 | Owner acquires exclusive driver lease; automated advancing/merge stops. | Planned |
| FG-CTRL-06 | Hand back | Takeover workflow | Equivalent — implement independently | 2 | Hand-back revalidates state and releases owner lease; automation resumes safely. | Planned |
| FG-CTRL-07 | Diff review | Job diff UI and PR view | Equivalent — implement independently | 2 | Display actual commit/files changed; binary/large content safely handled. | Planned |
| FG-CTRL-08 | File browser | Job Files tab and Lens | Equivalent — implement independently | 2 | Read only workspace paths; traversal, symlink escape and secret reads denied. | Planned |
| FG-CTRL-09 | Restricted command box | `packages/core/src/commands.ts`, workflow command modules | Equivalent — implement independently | 3 | Owner command executes as restricted user with timeout, output cap, exit code and redaction. | Planned |
| FG-CTRL-10 | Request changes | Inbox and review feedback | Equivalent — implement independently | 3 | Request changes on current PR head; one bounded repair turn. | Planned |
| FG-CTRL-11 | GitHub PR creation | `packages/github` and PR workflows | Equivalent — implement independently | 2 | Server pushes approved patch/branch and opens one draft PR; agent cannot push directly. | Planned |
| FG-CTRL-12 | CI-fix loop | PR and check workflows | Equivalent — implement and verify independently | 3 | Fail mandatory check; feed bounded logs into repair, rerun at updated SHA. | Planned |
| FG-CTRL-13 | Conflict loop | PR reactor | Equivalent — implement and verify independently | 3 | Introduce branch conflict; resolve or pause; no force-push to protected main. | Planned |
| FG-CTRL-14 | Retry on new attempt branch | Retry and branch logic | Equivalent — implement independently | 2 | Retry creates new branch/attempt; idempotent re-dispatch returns same attempt. | Planned |
| FG-CTRL-15 | Merge confidence assessment | `packages/core/src/assessment.ts`, `merge-decision.ts` | Equivalent — implement independently, adjust policy defaults | 3 | Assessment cannot pass hard gates; record evidence and reasons. | Planned |
| FG-CTRL-16 | Automatic merge | Reference supports autonomy modes | Adapted — implement explicit owner opt-in | 3 | Trial logs would-merge; opt-in merges only pinned SHA after all checks/approvals. | Planned |
| FG-CTRL-17 | Post-merge revert | Reference PRD and workflow recovery | Equivalent — implement and verify independently | 3 | In disposable repo break main; safe revert only exact factory merge; failure becomes Inbox item. | Planned |
| FG-CTRL-18 | Human approval of high-risk changes | Partial policy foundation | Enhanced — implement independently and enforce | 2 (draft safety), 3 (merge) | Sensitive paths, unknown checks or production effect require approval; stale approval unusable. | Planned |

### 3.8 Source integrations and notifications

| Requirement ID | Capability | Reference evidence (not Forge code) | Forge implementation approach | Phase | Acceptance criterion (planned) | Status |
|---|---|---|---|---|---|---|
| FG-SRC-01 | Dashboard intake | New job form and intake service | Equivalent — implement independently as job intake | 2 | Submit new job from dashboard task with same dedupe/authorisation path. | Planned |
| FG-SRC-02 | GitHub issue intake | `packages/sources/src/github-issues.ts` | Equivalent — implement independently | 2–3 | Apply factory label; one task/job; reply answers authorised question; unlabel/close requests stop and status writes back. | Planned |
| FG-SRC-03 | Linear integration | `packages/sources/src/linear` and web routes | Equivalent — implement and verify; optional connection | 3 | Linear fixture then authorised live test: route label, status/comment write-back, reply and dedupe. | Planned |
| FG-SRC-04 | Slack commands and shortcuts | `packages/sources/src/slack` and web routes | Equivalent — implement and verify; optional connection | 3 | Slack signed command/shortcut opens composer; owner identity mapped; replay rejected. | Planned |
| FG-SRC-05 | Slack interactive controls | Slack interaction routes and source actions | Equivalent — implement and verify independently | 3 | Owner interactive answer/review/retry/dismiss works exactly once; stale or foreign user refused. | Planned |
| FG-SRC-06 | In-app Inbox | `packages/core/src/inbox.ts`, dashboard Inbox | Equivalent — implement independently | 2 | Question/failure/review/recovery produces deduped actionable Inbox record. | Planned |
| FG-SRC-07 | Activity history | Database activity and dashboard | Equivalent — implement independently | 1–2 | Owner can inspect chronological task/job/action audit history. | Planned |
| FG-SRC-08 | Browser notifications | Not established as a complete feature | Original/extend | 3 | Opt-in browser notifications send only permitted categories; deny gracefully. | Planned |
| FG-SRC-09 | Email notifications | Not established | Original | 5 (optional) | Opt-in email adapter sends one redacted alert and handles bounced/disabled state. | Planned |
| FG-SRC-10 | Forge task intake | Reference job intake is not a full task system | Original integration with task model | 1–2 | Native and external intake upsert task and launch only after consistent eligibility policy. | Planned |

**Verification note:** Linear and Slack source modules exist in the repository, despite a stale statement in `docs/tech-stack.md` describing them as planned. Their end-to-end status needs a deployed acceptance run.

### 3.9 Budget and spending

| Requirement ID | Capability | Reference evidence (not Forge code) | Forge implementation approach | Phase | Acceptance criterion (planned) | Status |
|---|---|---|---|---|---|---|
| FG-COST-01 | Per-job cost visibility | Spend reporting and dashboard | Equivalent — implement independently | 2 | Per-job/attempt sums reconcile with ledger; label estimates. | Planned |
| FG-COST-02 | Provider usage capture | Usage modules | Equivalent — implement independently | 2 | Normalise usage units and provider receipt IDs; duplicate receipt no double charge. | Planned |
| FG-COST-03 | Spend history | Spend page and database records | Equivalent — implement independently | 2 | Historical ledger retains actual price/exchange basis across later price changes. | Planned |
| FG-COST-04 | Monthly budget | No enforced cap in reference PRD | Original | 1 | Global atomic reservation prevents concurrent overcommit including fixed commitments. | Planned |
| FG-COST-05 | Per-project budgets | Not established | Original | 1 | Project cap enforced independently of remaining overall budget. | Planned |
| FG-COST-06 | Per-repository budgets | Not established | Original | 1 | Repo cap enforced with simultaneous dispatch; project/global checks still apply. | Planned |
| FG-COST-07 | Per-job limits | Not established as a hard policy | Original where measurable | 1–2 | Reject per-job reservation beyond cap; safe stop on extra-cost request. | Planned |
| FG-COST-08 | Budget threshold alerts | Not established as full enforcement | Original | 1–2 | Threshold alert appears once per band/month and respects policy. | Planned |
| FG-COST-09 | Pause new dispatch at ceiling | Explicitly excluded by reference PRD | Original | 1–2 | At ceiling or unknown unapproved cost, refuse new dispatch. | Planned |
| FG-COST-10 | Safe handling of active work at ceiling | Not established | Original | 1–2 | Active job reaches limit: checkpoint/pause, release unused reservation and request bounded extension. | Planned |
| FG-COST-11 | Provider-switch cost approval | Not established | Original | 2 | Changing provider/model/credential invalidates cost approval; reject silent fallback. | Planned |
| FG-COST-12 | Hosting-cost attribution | Limited provider visibility | Enhanced — implement independently | 0–1 (fixed), 4 (detailed) | Import/estimate hosting, snapshot and workflow invoices separately and display uncertainty. | Planned |

Forge's enforced budget policy is a deliberate departure from the reference's display-only spend approach.

### 3.10 QA and browser verification

| Requirement ID | Capability | Reference evidence (not Forge code) | Forge implementation approach | Phase | Acceptance criterion (planned) | Status |
|---|---|---|---|---|---|---|
| FG-QA-01 | Repository install/check recipe | `.factory/setup.json` | Equivalent — implement independently | 2 | Execute validated recipe in clean sandbox; exact commands/results logged. | Planned |
| FG-QA-02 | Build and test execution | Recipe checks and PR checks | Equivalent — implement independently | 2 (basic), 3 (full gate) | Gate PR on baseline checks, then independent clean check at exact PR head. | Planned |
| FG-QA-03 | CI failure feedback to agent | PR workflow | Equivalent — implement independently | 3 | Provide sanitised failed-check evidence; repaired SHA must re-pass. | Planned |
| FG-QA-04 | Automated screenshots | Driver screenshot support and job screenshot routes | Equivalent — implement independently | 3 | Capture artefact with commit, attempt, timestamp and checksum. | Planned |
| FG-QA-05 | Headless Chrome | Sandbox base provisioning | Equivalent — implement independently | 3 | Run headless browser only inside sandbox; no public port or host profile. | Planned |
| FG-QA-06 | `agent-browser` | Sandbox base provisioning | Equivalent — implement independently | 3 | Run compatible local-only browser interaction and output; fallback documented. | Planned |
| FG-QA-07 | Configured user journeys | Not established as a complete Forge feature | Original | 3 | Configure journey with safe test data; assert expected page behaviour. | Planned |
| FG-QA-08 | Functional regression gates | Partial foundation | Enhanced — implement independently | 3 | Deliberately break journey/build; gate fails. | Planned |
| FG-QA-09 | Visual regression comparison | Not established as a complete workflow | Original | 3 | Compare controlled screenshot baseline; intentional changes need review; flaky diff labelled. | Planned |
| FG-QA-10 | Screenshot evidence on PR | Reference PRD requirement | Equivalent — implement and verify independently | 3 | Upload safe evidence link/artifact to PR; no secrets or personal browser state. | Planned |
| FG-QA-11 | Test coverage trends | Not established | Original | 4 | Persist comparable coverage by repo/commit; missing value unknown. | Planned |
| FG-QA-12 | Quality trend reporting | Not established at project level | Original | 4 | Show quality trends only for comparable runs and definitions. | Planned |

The reference demonstrates sandbox browser tooling. Forge independently builds a repeatable, repository-configured verification system, not simply a browser tool.

### 3.11 Deployment and environment management

| Requirement ID | Capability | Reference evidence (not Forge code) | Forge implementation approach | Phase | Acceptance criterion (planned) | Status |
|---|---|---|---|---|---|---|
| FG-DEP-01 | Render deployment of Forge itself | Implemented in `render.yaml` | Equivalent — implement independently | 0–1 | Original configuration validated locally; live deploy, migration and health verified only after approved budget. | Planned |
| FG-DEP-02 | Render project deployments | Not established | Original | 4 | Connect read-scoped Render target; import deployment state; mock outage handled. | Planned |
| FG-DEP-03 | Vercel project deployment integration | Explicitly not part of reference stack | Original provider adapter | 4 | Connect Vercel target with minimum required scope; import state; mock outage handled. | Planned |
| FG-DEP-04 | Deployment history per application | Not established | Original | 4 | List deployment history with provider IDs and statuses; reconcile duplicate webhook. | Planned |
| FG-DEP-05 | Commit-to-deployment correlation | Not established as project intelligence | Original | 4 | Associate deployment with repo/commit/environment; unknown mapping shown. | Planned |
| FG-DEP-06 | Deployment logs and status | Factory infrastructure health is narrower | Original/extend | 4 | Read available logs with redaction and size cap; missing access explicit. | Planned |
| FG-DEP-07 | Redeploy and promotion controls | Not established | Original | 4 | Approval-gated redeploy/promotion uses idempotency/reconciliation and logs outcome. | Planned |
| FG-DEP-08 | Rollback controls | Not established as application management | Original | 4 | Rollback supported provider to verified known target; unsupported action unavailable. | Planned |
| FG-DEP-09 | Development environment | Not established as project feature | Original | 4 | Record development target/config independently from prod. | Planned |
| FG-DEP-10 | Staging environment | Not established | Original | 4 | Record staging target and authorised promotion history. | Planned |
| FG-DEP-11 | Production environment | Not established | Original | 4 | Production target protected: denied unauthorised mutation and secret access. | Planned |
| FG-DEP-12 | Custom environments | Not established | Original | 4 | Add custom environment without default production authority. | Planned |
| FG-DEP-13 | Environment-specific configuration | Existing secrets foundation | Enhanced — implement independently | 4 | Update intended config; compare provider readback; redact values. | Planned |
| FG-DEP-14 | Environment-specific secrets | Existing encrypted secrets foundation | Enhanced — implement independently | 4 | Resolve only explicitly scoped secret refs to approved environment operation. | Planned |
| FG-DEP-15 | Drift detection | Not established | Original | 4 | Compare desired/observed config versions and display unknown if provider read fails. | Planned |
| FG-DEP-16 | Release promotion history | Not established | Original | 4 | Record release source, destination, commit, approval, request and result. | Planned |

Render remains the primary provider for the Forge application and default remote agent execution. Vercel is an additional provider for suitable user projects, not a replacement for Render in the factory architecture.

### 3.12 Infrastructure as Code

| Requirement ID | Capability | Reference evidence (not Forge code) | Forge implementation approach | Phase | Acceptance criterion (planned) | Status |
|---|---|---|---|---|---|---|
| FG-IAC-01 | Render Blueprint for Forge | Implemented | Equivalent — author original configuration guided by platform requirements | 0–1 | Validate Forge-owned Blueprint as a deployable config with safe migrations. | Planned |
| FG-IAC-02 | Dockerfile inspection | Not a Forge product capability | Original | 4 | Parse Dockerfile and report syntax/unsafe patterns without executing it. | Planned |
| FG-IAC-03 | Docker Compose inspection | Not established | Original | 4 | Parse Compose file; report invalid references without starting services. | Planned |
| FG-IAC-04 | Project-level `render.yaml` management | Not established | Original | 4 | Read project Blueprint from pinned commit and validate structure. | Planned |
| FG-IAC-05 | Vercel project configuration | Not established | Original | 4 | Parse Vercel config; expose unsupported fields and missing data. | Planned |
| FG-IAC-06 | Pre-deploy validation | Limited recipe checks | Enhanced — implement independently | 4 | Reject invalid configuration before deploy action. | Planned |
| FG-IAC-07 | Infrastructure change review | Not established | Original | 4 | Show commit-pinned diff and approval requirement for proposed change. | Planned |
| FG-IAC-08 | Drift detection | Not established | Original | 4 | Compare desired IaC to available provider state; unknown not healthy. | Planned |
| FG-IAC-09 | Infrastructure history | General job history exists | Enhanced — implement independently with infrastructure-specific records | 4 | Record infra diff, actor, approvals and deployment link. | Planned |
| FG-IAC-10 | Approval of production infrastructure changes | Not established as a policy system | Original policy enforcement | 4 | Block all prod infra edits/operations without exact-target approval. | Planned |

### 3.13 Repository intelligence and knowledge

| Requirement ID | Capability | Reference evidence (not Forge code) | Forge implementation approach | Phase | Acceptance criterion (planned) | Status |
|---|---|---|---|---|---|---|
| FG-KNOW-01 | Repository metadata | Repository management | Equivalent — implement independently | 1 | Fetch selected repo metadata and last observed commit; stale/unknown shown. | Planned |
| FG-KNOW-02 | Setup recipe context | Recipe system | Equivalent — implement independently | 2 | Load validated setup instructions at pinned commit without secret values. | Planned |
| FG-KNOW-03 | Agent instructions | Driver and sandbox skills | Equivalent — implement independently | 2 | Use Forge-authored reporting instructions; test contextual input cannot elevate privileges. | Planned |
| FG-KNOW-04 | General repository indexing | Not established | Original | 4 | Index safe allowlisted file types and exclusions; retrieve references to exact commit/path. | Planned |
| FG-KNOW-05 | Dependency and framework inventory | Partial environment/recipe context | Enhanced — implement independently | 4 | Inventory manifests and dependencies; compare to actual lockfile. | Planned |
| FG-KNOW-06 | Architecture mapping | Not established as a product feature | Original | 4 | Build evidence-linked architecture map; hypotheses labelled. | Planned |
| FG-KNOW-07 | Technical debt analysis | Not established | Original | 4 | Report identified debt with path/commit and severity reasoning; editable owner review. | Planned |
| FG-KNOW-08 | Cross-repository search | Not established | Original | 4 | Search two authorised repos in same project; exclude unrelated repo and secrets. | Planned |
| FG-KNOW-09 | Incremental indexing | Not established | Original | 4 | Reindex changed/deleted files on event; scheduled reconciliation corrects drift. | Planned |
| FG-KNOW-10 | Searchable Knowledge Centre | Not established | Original | 4 | Create/edit/search knowledge entry; link source evidence. | Planned |
| FG-KNOW-11 | Learning Journal | Not established | Original | 4 | Generate editable job learning note linked to actual changes and failures. | Planned |
| FG-KNOW-12 | Architecture Decision Records | Not established | Original | 0 (engineering ADRs), 4 (product records) | Record ADR status, alternatives and supersession history. | Planned |
| FG-KNOW-13 | Operational runbooks | Not established as a managed feature | Original | 0–1 (operational), 4 (product records) | Create versioned runbook with validation/test date and links. | Planned |
| FG-KNOW-14 | Evidence-linked explanations | Job events provide source evidence | Enhanced — link knowledge to original evidence records | 4 | Prune verbose logs; durable evidence summary and link remain meaningful. | Planned |

### 3.14 Engineering intelligence and observability

| Requirement ID | Capability | Reference evidence (not Forge code) | Forge implementation approach | Phase | Acceptance criterion (planned) | Status |
|---|---|---|---|---|---|---|
| FG-OBS-01 | Job event log | PostgreSQL event store | Equivalent — implement independently | 0–1 | Write ordered job domain events and actor/correlation IDs; replay validates state. | Planned |
| FG-OBS-02 | Per-service Render health | Health page and Render metrics | Equivalent — implement independently | 1 (local), 2 (live) | Health endpoint checks readiness; dashboard reports provider health/unknown honestly. | Planned |
| FG-OBS-03 | Source webhook health | Health page | Equivalent — implement independently | 1 (intake), 2–3 (live) | Track delivery success, lag and signature failures; quiet source is not falsely healthy. | Planned |
| FG-OBS-04 | Provider connection health | Health page/settings | Equivalent — implement independently | 1 (connection model), 2 (live) | Show authenticated provider availability and last validation without credentials. | Planned |
| FG-OBS-05 | Sandbox quota and sweeper status | Health page | Equivalent — implement independently | 2 | Show quota/heartbeat/sweeper state; missed tick raises alert. | Planned |
| FG-OBS-06 | Structured operational logging | Existing service logs | Enhanced — implement independently | 1–4 | JSON logs include request/project/job/attempt IDs and redact secrets. | Planned |
| FG-OBS-07 | OpenTelemetry-compatible tracing | Not established | Original | 4 | Propagate trace across web, dispatch, workflow and adapter; no sensitive payload. | Planned |
| FG-OBS-08 | Project-level health scorecard | Not established | Original | 4 | Compute scorecard from evidence with visible weights/unknown/last updated. | Planned |
| FG-OBS-09 | Needs Attention queue | Inbox is a foundation, not project health | Enhanced — implement independently | 4 | Dedup and prioritise attention items; resolve when source condition clears. | Planned |
| FG-OBS-10 | Pipeline Doctor | Not established | Original | 4 | Analyse actual failed CI log; link findings and launch owner-approved repair job. | Planned |
| FG-OBS-11 | Uptime monitoring | Not established as a project feature | Original | 4 | Ingest configured uptime checks; missing samples unknown, no unsupported certainty. | Planned |
| FG-OBS-12 | Deployment correlation | Not established | Original | 4 | Correlate commit, deployment and incident timestamps with explicit evidence. | Planned |
| FG-OBS-13 | Change lead time | Not established | Original | 4 | Compute change commit timestamp to successful production deployment lead time from fixture; unknown if mapping absent. | Planned |
| FG-OBS-14 | Deployment frequency | Not established | Original | 4 | Count successful production deployment events per window with dedupe. | Planned |
| FG-OBS-15 | Failed deployment recovery time | Not established | Original | 4 | Measure incident-causing deployment to verified restored service; exclude unresolved from completed measure and show separately. | Planned |
| FG-OBS-16 | Change failure rate | Not established | Original | 4 | Compute failed production changes / eligible deployments; unknown missing denominator or incidents. | Planned |
| FG-OBS-17 | Deployment rework rate | Not established | Original | 4 | Compute unplanned remedial production deploys / eligible deploys with documented attribution. | Planned |
| FG-OBS-18 | Unknown-data handling | Not established as DORA policy | Original | 4 | With absent/partial source show unknown and coverage rather than fabricated green status. | Planned |

### 3.15 Security, secrets, backups and recovery

| Requirement ID | Capability | Reference evidence (not Forge code) | Forge implementation approach | Phase | Acceptance criterion (planned) | Status |
|---|---|---|---|---|---|---|
| FG-SEC-01 | Encrypted provider credentials | Database sealing and connection modules | Equivalent — implement independently | 1–2 | Encrypt/decrypt with authenticated encryption and labelled key version; ciphertext tamper fails. | Planned |
| FG-SEC-02 | Repository secrets | `packages/db/src/repo-secrets.ts` | Equivalent — implement independently | 2 | Create/list names/revoke scoped repo secret; never return value in browser. | Planned |
| FG-SEC-03 | GitHub App credential isolation | GitHub package and server workflows | Equivalent — implement independently | 1–2 | Attempt token access/push inside sandbox fails; server-side App can perform allowed operation. | Planned |
| FG-SEC-04 | Secret redaction | Sanitisation and command handling | Equivalent + enhancement — implement independently | 2–3 | Inject canary into log/error/path/artefact; persisted/displayed output redacted or blocked. | Planned |
| FG-SEC-05 | Environment-scoped secrets | Not established as complete product feature | Enhanced — implement independently | 4 | Validate environment-scoped access; production secret denied to coding agent. | Planned |
| FG-SEC-06 | Render and Vercel credentials | Not established as project deployment secrets | Original | 4 | Store Render/Vercel keys encrypted; approved workflow access only. | Planned |
| FG-SEC-07 | Secret rotation and revocation | Partial connection management | Enhanced — implement independently | 1–2 (base), 4 (environment) | Rotate secret/key, revoke old credential, verify snapshot/session cannot reuse it. | Planned |
| FG-SEC-08 | Secret access auditing | Existing activity/event foundation | Enhanced — implement independently | 1–2 (base), 4 (environment) | Audit secret access metadata only; denied read recorded. | Planned |
| FG-SEC-09 | Encryption key backup | `packages/db/src/key-backup.ts` | Equivalent — independently implement and verify recovery process | 0–1 | Restore key from independent protected backup and decrypt non-production test record. | Planned |
| FG-SEC-10 | Automated database backups | Primarily provider-level capability | Original — define and configure | 0–1 | Schedule backups and verify timestamp, hash and completeness; alert on failure. | Planned |
| FG-SEC-11 | Off-platform backup strategy | Not established as complete DR programme | Original | 0–1 | Store encrypted backup off-platform; deletion or provider outage simulation recoverable. | Planned |
| FG-SEC-12 | Restore testing | Needs explicit acceptance coverage | Original | 0–1 | Restore fresh DB and keys; replay projections, verify RPO/RTO and safe disabled execution. | Planned |
| FG-SEC-13 | Disaster-recovery runbooks | Not established | Original | 0–1 | Run restore runbook with clean environment and documented incident decisions. | Planned |

### 3.16 Additional PRD coverage and greenfield validation

| Requirement ID | Capability | Reference evidence (not Forge code) | Forge implementation approach | Phase | Acceptance criterion (planned) | Status |
|---|---|---|---|---|---|---|
| FG-EX-01 | Fresh repository and learning workflow | Not a reference product feature | Original | 0 | Empty Git history (no upstream parent); original ADRs, own dependency setup, study notes and owner walkthrough. | Planned |
| FG-EX-02 | Provider capability and cost spikes | Upstream documents and public provider APIs | Original validation | 0 | Record tested adapters, actual allowed auth modes, quotas and prices; approve budgets before live tests. | Planned |
| FG-EX-03 | Manual project plans and milestones | Not established | Original | 1 | Create project brief, milestone/task hierarchy, backlog dependencies and progress. | Planned |
| FG-EX-04 | AI planning | Not established | Original | 4–5 | Generate editable schema-validated proposals with risks, architecture, deliverables, subtasks and dependencies; owner confirms conversion; no automatic spend or authority. | Planned |
| FG-EX-05 | Rule-based delegation | Not established as task policy engine | Original | 5 | Matching label/priority/project/repo rule dispatches only eligible tasks; opt-out and safety tests pass. | Planned |
| FG-EX-06 | Project templates | Not established | Original | 5 | Create and customise original web/API/full-stack/infra template with tests, CI, recipe and docs; dry-run file list and review. | Planned |
| FG-EX-07 | AI-assisted scaffolding | Not established | Original | 5 | Draft template from brief; review changes and verify new project's build; no unattended overwrite. | Planned |
| FG-EX-08 | Dashboard widgets and search | Reference dashboard is job-focused | Enhanced | 1–4 | Persist widget preferences; search authorised projects/tasks/jobs, then knowledge/index; consistent navigation. | Planned |
| FG-EX-09 | Accessible responsive design and shortcuts | Reference provides dashboard | Equivalent + original identity | 1–5 | Keyboard navigation, focus, reduced motion, responsive layout, light/dark contrast and shortcuts verified. | Planned |
| FG-EX-10 | Deployment read-only metadata | Reference manages Forge hosting | Original | 1 | Store target URLs/environment metadata and show last-known/unknown status; no external mutation. | Planned |
| FG-EX-11 | Advanced deployment automation and recovery | Not complete | Original | 5 | Policy-bound staging promotion and recovery, stale approval and production safety tests. | Planned |
| FG-EX-12 | Durable evidence and retention | Upstream prunes detailed job events | Adapted | 1–4 | Audit/domain history and stable evidence remain valid after configured log/artifact prune; restore drill passes. | Planned |
| FG-EX-13 | Owner account recovery | Upstream identity/passkeys | Adapted | 0–1 | Document secure recovery; losing one factor does not expose account or require unauthenticated public registration. | Planned |
| FG-EX-14 | Safe default configuration | Reference merge autonomy differs | Adapted | 1–3 | Fresh app starts with manual delegation, manual merge, concurrency one, no billable dispatch until approved. | Planned |
| FG-EX-15 | Reviewable risks, blockers, next actions | Not established as project feature | Original | 1–4 | Create and resolve project risks/blockers; show evidence-grounded next actions without automatic mutations. | Planned |
| FG-EX-16 | Advanced diagnostics | Not established | Original | 5 | Correlate actual traces, availability and deploys; clearly separate verified results from recommendations. | Planned |


## 4. Architecture mapping

The most important architectural decision is to independently implement the proven separation of responsibilities; the proposed names are organizational conventions, not imported packages.

### 4.1 Reference responsibilities mapped to original Forge modules

| Reference module (study only) | Upstream responsibility | Proposed original Forge role |
|---|---|---|
| `apps/web` | Dashboard, auth, webhooks, APIs and live feeds | Forge UI and application API |
| `apps/workflows` | Durable pipeline tasks | Agent jobs, deployments and controlled external operations |
| `apps/reconcile` | Scheduled reconciliation | Job, sandbox and operational reconciliation |
| `packages/core` | Pure domain logic and state machines | Author pure project, task, job, delegation and policy rules |
| `packages/events` | Event definitions and codec | Author Forge event schemas and versioned codecs |
| `packages/db` | Event store, projections and queries | Build original event store, relational schema and projections |
| `packages/driver` | Sandbox driver and agent reporting | Author ACP execution and reporting contracts |
| `packages/sandbox` | Render Sandbox integration | Build remote execution adapter against verified SDK |
| `packages/github` | GitHub App and controlled operations | Build original controlled source-control adapter |
| `packages/sources` | Intake and source adapters | Implement GitHub, Linear, Slack and dashboard intake |
| `packages/testing` | Fakes and integration-test support | Author fakes and contract tests for each adapter |

### 4.2 New domain modules to introduce

These are proposed boundaries, not instructions to create one package for every feature immediately.

| Proposed module | Responsibility | Initial dependencies |
|---|---|---|
| `packages/projects` | Projects and repository grouping | Core domain and database |
| `packages/tasks` | Backlog, task lifecycle and dependencies | Projects and core |
| `packages/planning` | AI planning and plan-to-task conversion | Tasks, repositories and agent interfaces |
| `packages/budgets` | Spending policies, ledgers and dispatch decisions | Usage and database |
| `packages/deployments` | Render and Vercel provider adapters | Workflow and database |
| `packages/environments` | Environment configuration and release promotion | Projects, secrets and deployments |
| `packages/indexing` | Repository scanning and retrieval | GitHub, sandbox and database |
| `packages/knowledge` | Notes, runbooks, ADRs and Learning Journal | Events and database |
| `packages/intelligence` | DORA calculations, scorecards and diagnosis | GitHub, deployments and checks |
| `packages/runner` | Local runner protocol and lifecycle | Core execution interfaces |

Some of these can begin as modules inside the initial Forge packages. New package boundaries should be introduced only when they protect a real responsibility or dependency boundary.

### 4.3 Proposed high-level architecture

```text
                         FORGE
                            |
               Next.js / React Dashboard
                            |
           +----------------+----------------+
           |                |                |
       Projects           Inbox           Settings
       Tasks              Jobs            Secrets
       Planning           Knowledge       Budgets
           |                |                |
           +----------------+----------------+
                            |
                    Domain and Event Layer
                            |
                 PostgreSQL / Drizzle ORM
                 Append-only event store
                 Rebuildable projections
                            |
                     Workflow Engine
                            |
        +-------------------+-------------------+
        |                   |                   |
     Agent jobs         Deployments         Indexing
        |                   |                   |
     ACP driver        Provider adapters    GitHub reads
        |                   |                   |
   Render Sandbox     Render / Vercel       Repo content
        |
 Claude / Codex / Cursor / Grok
        |
 GitHub-controlled PR operations
```

This is a logical view. Forge's ADRs and original application/workflow boundaries determine where individual operations are implemented.

### 4.4 Architectural constraints

1. `packages/core` and `packages/events` remain pure and side-effect free.
2. All external mutations are performed by controlled server-side workflow operations.
3. The web application records intent and reads projections; it does not independently perform workflow-owned writes.
4. Every new workflow operation must be idempotent.
5. Database projections must be rebuildable from the durable event log.
6. Sandbox code is untrusted and must not import database or credential-handling packages.
7. Provider integrations are isolated behind adapters.
8. Author Forge-owned fakes and contract tests so integrations can be tested without real paid services.
9. Redis or a paid vector database must not be introduced by default.
10. The local runner must implement the same execution interface as the remote runner.

## 5. Data model impact

All entities are authored from scratch. Reference entities inform semantic boundaries; Forge independently models them plus project management and operations.

| Entity | Status | Purpose |
|---|---|---|
| Owner / User | Greenfield — reference-informed | Authenticate the single owner |
| Project | Greenfield — Forge-specific | Group repositories, tasks and activity |
| Repository | Greenfield — reference-informed | Connect a codebase to a project and policies |
| Task | Greenfield — Forge-specific | Represent planned or assigned work |
| Task dependency | Greenfield — Forge-specific | Model sequencing and blockers |
| Milestone | Greenfield — Forge-specific | Track project deliverables |
| Job | Greenfield — reference-informed | Represent one execution of work |
| Attempt | Greenfield — reference-informed | Preserve independent execution attempts |
| Turn | Greenfield — reference-informed | Track agent work units |
| Event | Greenfield — reference-informed | Record state changes and actions |
| Provider connection | Greenfield — reference-informed | Store encrypted agent and integration credentials |
| Budget policy | Greenfield — Forge-specific | Define cost and dispatch limits |
| Usage ledger | Greenfield — reference-informed | Record provider and execution usage |
| Execution environment | Greenfield — reference-informed | Record remote or local execution |
| Deployment provider | Greenfield — Forge-specific | Represent Render or Vercel connections |
| Environment | Greenfield — Forge-specific | Development, staging, production and custom |
| Deployment | Greenfield — Forge-specific | Record commit, target, status and timing |
| Release promotion | Greenfield — Forge-specific | Track movement between environments |
| Verification run | Greenfield — reference-informed | Capture checks, browser journeys and evidence |
| Knowledge entry | Greenfield — Forge-specific | Store notes, explanations and reusable knowledge |
| Architecture Decision Record | Greenfield — Forge-specific | Preserve technical decisions |
| Repository index snapshot | Greenfield — Forge-specific | Track indexed repository state |
| Health metric snapshot | Greenfield — Forge-specific | Preserve calculated health and DORA data |
| Notification | Greenfield — reference-informed | Inbox, browser and optional external delivery |
| Secret version and scope | Greenfield — reference-informed | Support environment-scoped secret lifecycle |

The event store should record important changes to these entities. The exact event taxonomy and relational schema should be designed before implementation, rather than inferred from screen designs.

## 6. Important policy differences

Forge must intentionally choose different defaults in these areas.

| Policy | Reference behaviour | Forge policy |
|---|---|---|
| Users | Owner and invited members | One owner |
| Project management | External ticket sources and job board | Native projects and tasks |
| New repository merge autonomy | Reference default is Merge when confident | Manual approval by default |
| High-risk changes | Reference hard merge limits | Always require human approval |
| Agent concurrency | Configurable workspace/repository limits | Start at one active job; allow owner configuration |
| Budget | Display spend; no enforced stop | Hard monthly and scoped spending controls |
| Autonomous backlog | Not established | Explicit opt-in |
| Production operations | Not a full deployment-management system | Approval required initially |
| Execution provider | Render Sandboxes | Render default, local runner later |
| Deployment provider | Render hosts the factory | Render and Vercel for connected projects |

## 7. Verification gaps before treating parity as complete

The following live checks should be tracked rather than assumed. Implement original tests and run only within approved cost and permission limits; reference tests are informational.

| Verification item | Reason | Required evidence |
|---|---|---|
| Four-agent end-to-end run | Adapter files do not prove current provider compatibility | Successful job-to-PR acceptance run for each agent |
| Subscription login flows | Provider authentication can change independently | Fresh authentication and session-resume tests |
| Linear integration | Source tree and tech-stack documentation disagree | Intake, write-back, answering and retry acceptance tests |
| Slack integration | Source tree and tech-stack documentation disagree | Command, shortcut, notifications and interactive-action tests |
| Crash recovery | Upstream tests exist; Forge must author its own and prove deployed behaviour | Workflow, web service and sandbox fault-injection results |
| CI repair loop | Workflow implementation exists | Failed checks repaired and reverified on a real PR |
| Conflict repair | Must be verified against current GitHub behaviour | Main branch conflict scenario |
| Merge and automatic revert | High-impact workflow | Controlled test repository acceptance |
| Browser screenshots | Tooling exists | Evidence attached to a PR from a configured journey |
| Key backup and restore | Key backup module exists | Successful key and database recovery exercise |
| Render cost | Reference Blueprint contains paid resources | Actual current quote and measured monthly usage |

## 8. Implementation dependency order

The following order avoids building higher-level features on unstable foundations.

0. **Engineering discovery:** fresh repository, original prototypes, provider/price research, threat model, ADRs and test harness; pin reference study revision without importing it.
1. **Secure foundation:** owner identity, migrations, event store, key recovery and deployment budget.
2. **Project domain:** projects, repositories, tasks, milestones and activity.
3. **Task-to-job integration:** manual delegation, agent selection and attempt history.
4. **Factory execution:** independently implement ACP, Render Sandbox, Workflow and GitHub operations.
5. **Safety and cost:** implement reservation, concurrency and approval gates *before* dispatch or external mutations; deepen verification and repair in Phase 3.
6. **Engineering operations:** deployments, environments, secrets and infrastructure changes.
7. **Intelligence:** indexing, DORA, health scorecards and Pipeline Doctor.
8. **Knowledge:** Learning Journal, runbooks and architecture decisions.
9. **Advanced automation:** rules, autonomous backlog execution and local runner.

## 9. Scope protection

The following are non-negotiable scope rules:

- Do not fork, port, copy or use upstream as the repository/template starting point; design and implement Forge independently.
- Do not replace ACP with a proprietary single-agent interface.
- Do not remove any of the four reference coding agents.
- Do not replace Render Workflows or Sandboxes without a validated architectural reason.
- Do not remove the GitHub App or controlled GitHub write boundary.
- Do not merge tasks and jobs into one entity.
- Do not weaken crash recovery or event durability to simplify new features.
- Do not silently drop Linear or Slack support.
- Do not introduce paid services without an approved cost justification.
- Do not allow agents to access personal browser sessions.
- Do not enable autonomous production operations by default.

## 10. Completion definition

The parity matrix is complete when every reference capability has:

1. A confirmed Forge requirement.
2. A source-code or documentation reference.
3. An equivalent, adapted, enhanced, original or excluded independent implementation decision; no code reuse implied.
4. A delivery phase.
5. An acceptance criterion (and negative test for an exclusion), implementation status and actual test evidence.

The matrix should be maintained alongside the PRD as the implementation traceability document.

**Final direction:** Forge is a greenfield personal software factory; independently achieve the reference's core behaviour and add the owner-specific engineering command centre. Learn the system by designing, implementing, testing and explaining each subsystem.
