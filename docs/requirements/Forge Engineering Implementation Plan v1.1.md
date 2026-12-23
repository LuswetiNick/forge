# Forge — Engineering Implementation Plan

**Version:** 1.1 · 23 December 2026  
**Status:** Final planning baseline, ready for Phase 0 local discovery. Technical hypotheses, funding and live capability gates remain unverified.  
**Companions:** Forge PRD v1.0; Reference Feature and Architecture Parity Matrix v1.0.  
**Audience:** Nicholas (single owner and implementing engineer).  
**Repository:** New, independently authored Forge repository; no upstream commits or copied implementation.

## Baseline and execution control

This is the final actionable plan for the agreed product scope. Phase 0 is the next workstream; all epics and 212 acceptance criteria are initially Planned. A final planning baseline is not a production-readiness certificate. Follow PRD v1.0 for scope, this plan for sequence and design, and parity v1.0 for objective acceptance. Resolve discrepancies by documenting a change; do not silently alter requirements or copy upstream code.

**What can begin:** local, zero-incremental-cost prototyping in a fresh repository without external credentials or writes. The owner reviews each increment and can explain it. **What remains gated:** paid or externally mutating experiments, account linkage, provider-specific live acceptance, final hosting topology, production secret access, deploy/merge automation. Require explicit owner authorization with approved target, limit, and expiration before such actions. This plan itself does not grant any such permission.

## 1. Executive direction

Forge is a single-owner, self-hosted software factory and engineering command centre. It transforms projects and backlog tasks into controlled agent work, verified pull requests, deployments and evidence-based engineering knowledge.

The objective is **behavioural parity, not code parity**. Study [marshal-factory-v2](https://github.com/ski043/marshal-factory-v2/commit/641b310ada40535c1968960d925a7ab44d2f217a) for behaviour, architecture and failure modes only. Author every Forge domain model, contract, migration, application, test, deployment definition and visual asset independently. Use ordinary licensed dependencies where appropriate; do not recreate upstream UI or port its code. Record references in ADRs, not as a source tree.

**Golden path:** Owner signs in → creates project → connects a disposable GitHub repository → creates task → selects repo/agent/model → reviews planned cost and permissions → starts job → isolated agent plans and edits → verification runs → owner reviews evidence → Forge's server opens draft PR → owner approves the pinned head → CI/quality/production policy checks pass → merge or handover → evidence and learning note retained.

**Preserve the complete roadmap:** four agents (Claude Code, Codex, Cursor, Grok Build), ACP, Render Workflows/Sandboxes, GitHub App, native project backlog, human controls, CI/browser verification, optional Slack/Linear, deployment/environment/IaC integrations, Secrets Manager, repository intelligence, engineering metrics, knowledge, advanced delegation, local runner and scaffolding. The first vertical slice deliberately uses a fake agent and one real provider later; this is implementation order, not reduced scope.

### 1.1 Decision status

| Decision | Status | Note |
|---|---|---|
| Greenfield, learning-first, original interface | Owner-approved | Do not fork or port |
| Single owner, no teams, GitHub as SCM, ACP/four providers | PRD requirement | Preserve |
| TypeScript, Bun, Next.js, React, Tailwind, Base UI/coss approach, Zod, Better Auth, PostgreSQL, Drizzle | PRD baseline | Independently select exact compatible versions during Phase 0 |
| Render Workflows, Sandboxes, Blueprint and reconciliation | PRD baseline | Validate provider and affordable topology, not presumed deployable at budget |
| KES 1,000/month maximum; manual delegation and merge; concurrency one | PRD baseline/default | No paid provision before owner approval |
| Outbox, fenced leases, commit-ordered cursors, repo-specific jobs, safe retention | Proposed design | Ratify in ADRs and prototypes |
| RPO ≤24h, RTO ≤4h, limits/retention defaults below | Proposed operational targets | Adjust only with recorded owner decision |
| Deployment topology, provider credential methods and final prices | Open | Phase 0 gates; no claim of live verification |

## 2. Learning-first development agreement

1. Learn the problem: write a one-page explanation of the subsystem, invariants, what can go wrong, and two alternative designs.
2. Model first: diagram boundaries and write a small contract plus examples. Explain its inputs, outputs, and errors in your own words.
3. Implement the smallest runnable slice manually with AI coaching. Ask for explanations, reviews and smaller hints before requesting generation of large subsystems.
4. Verify: predict edge cases, author tests from requirements, run unit/integration tests, and deliberately break one assumption to observe recovery.
5. Demonstrate and reflect: narrate the request-to-storage-to-result path, inspect logs/SQL, describe trade-offs, record an ADR and a learning journal entry.
6. Only then merge the slice. No code you cannot explain; avoid prebuilding all packages, dashboards or integrations.

Every feature issue includes: purpose, parity IDs, ADR/contract link, dependencies, happy-path and negative acceptance tests, verification evidence, learning objective, rollback note, cost implications and status. Ask for owner judgment before architectural changes, paid services, external credentials, production mutations or feature reductions.

Suggested repo docs: `docs/adr/NNNN-topic.md`, `docs/design/`, `docs/learning/`, `docs/runbooks/`, `docs/verification/`, `docs/requirements/`. Keep an original `AGENTS.md` describing Forge's boundaries and checks; do not copy upstream instructions.

## 3. Phase 0 — engineering discovery and technical prototypes

**Goal:** prove the chosen primitives before committing the architecture or spending. Start with local disposable services and fakes; real calls only after budget and scope approval.

| Work item | Experiment / output | Pass condition | Depends |
|---|---|---|---|
| P0-01 Greenfield kickoff | Initialize an empty Git repository, README, ADR template, study notes with pinned reference revision, .gitignore, private default; no existing upstream history | First owner-authored commit; repo origin is Forge, all source original; owner explains scope | — |
| P0-02 Toolchain | Independently install compatible pinned Bun, TS, Next, React, Tailwind, Base UI/coss, Zod, Better Auth, Drizzle; start local Postgres via Docker Compose | Frozen install + strict typecheck + build + test from clean checkout; dependency and license inventory | 01 |
| P0-03 Event-store spike | Minimal append/replay, optimistic stream version, concurrent writers, outbox and SSE cursor experiment | Duplicate command returns original result; stale version rejects; replay equals projection; disconnect/reconnect loses no event | 02 |
| P0-04 Workflow spike | Local fake first; separately approved disposable Render Workflow experiment; persist intent, lease, retry, reconcile remote outcomes after injected crash | Kill before/after effect; one logical effect or explicit unknown state; restart processes safely | 03 local; P0-08a + approval for live |
| P0-05 Sandbox spike | Sandbox adapter fake first; approved Render create/exec/write/read/terminate/suspend/snapshot, timeout and egress/public-port checks; synthetic fixture only | Isolated directories, denied unapproved egress, port exposure off, setup snapshot clean; termination/loss behavior documented; cost measured when live | 02, 04 local; P0-08a + approval for live |
| P0-06 ACP spike | Fake JSON-RPC harness + separately approved headless test for each real CLI (handshake, prompt, update, question, cancel, resume where available); model/auth capability grid | Four provider rows with evidence or explicitly blocked entries for CLI version, auth, continuity, permissions, metering and failures | 05 local; P0-08a + approved access for live |
| P0-07 GitHub spike | Contract-test with fake; only after owner authorization create test GitHub App and selected disposable repo installation; read checkout, server draft PR, signed deliveries, pinned-head checks | Sandbox cannot write GitHub; server can perform permitted operation; duplicate webhook and stale head tests pass; no production repo touched | 02 local; approved test App/repo and target before live |
| P0-08a Cost preflight | Obtain current quote, credit expiry, FX/fee assumptions, provider entitlements and conservative duration/resource estimate for each proposed experiment | Written gross and out-of-pocket forecast, specific owner-approved experiment cap or Blocked; no paid resource created | 02; before any paid trial |
| P0-08b Cost reconciliation | After approved experiments reconcile receipts and actual sandbox/workflow/model/storage usage; classify uncertainty; update forecast and shut down temporary resources | Actual-versus-reserved ledger and validated feasible profile, or Blocked with owner options | P0-08a + approved runs of 04–06; not needed for zero-cost local work |
| P0-09 Security and DR | Threat model, secret canaries, credential broker alternatives, owner bootstrap/recovery, encrypted backup and restore of test event DB | Restriction/secret tests; restore DB+key in fresh env; ADRs for residual risk; propose RPO/RTO | 03, local 05/07; repeat remote isolation tests when live |
| P0-10 Architecture sign-off | Review prototype notes, original contracts and threat model; inspect reference evidence paths at pinned revision; document blocked live gates | Owner can explain event store, workflow, sandbox, ACP and GitHub boundaries; local critical blockers resolved; each remote blocker has evidence/mitigation and cannot enable dependent live work | Local P0-01..09 + preflight; live results tracked separately |

**Phase 0 gate A — local engineering readiness:** P0-01..03, local P0-04..07, local P0-09, cost preflight and P0-10 evidence/review. Local Phase 1 can proceed once this gate passes.

**Phase 0 gate B — live qualification:** approved access/target, bounded funding, provider conformance and measured cost evidence. Validate when available; blocked remote items restrict only the dependent live functions, never count as Verified. No deployment or live agent dispatch until the relevant guard is tested.

No obligation to purchase all providers just to complete discovery: if a live combination cannot be tested with approved access, mark it **Blocked** and keep its requirement; use a fake for local learning. Phase 2 end-to-end parity is not achieved until all four authorised runs succeed. If Render exceeds the strict budget, continue local development and defer paid deployment (or ask owner to approve an earlier production-ready local runner or alternative supported hosting topology via ADR). Do not call a reference deployment or upstream test suite “Forge verification.”

### 3.1 Engineering decision records (initial backlog)

| ADR | Decision | Options / evaluation | Required proof |
|---|---|---|---|
| 0001 | Greenfield architecture and tech stack | Original monorepo vs single service; preserve PRD boundaries | P0-01/02 |
| 0002 | Domain and event ownership | Event-sourced critical aggregates + explicit primary records vs blanket sourcing | P0-03 |
| 0003 | Reliable dispatch | DB outbox/lease + Render Workflow vs naive synchronous task launch | P0-04 |
| 0004 | Sandbox trust and restoration | Remote isolated attempt, trusted setup, sanitised checkpoint vs persistent unrestricted execution | P0-05 |
| 0005 | ACP provider contract | Common capability-aware interface vs lowest-common-denominator assumptions | P0-06 |
| 0006 | Repo access and writes | Read-only checkout + server controlled push vs agent GitHub credentials (reject latter) | P0-07 |
| 0007 | Budget accounting | Reservations, conservative limits, fixed + usage costs, actual/estimated/unknown | P0-08a/b |
| 0008 | Owner identity and recovery | Immutable GitHub ID + passkey enrolment, offline recovery | P0-09 |
| 0009 | Merge/deploy authorization | Exact target+head+policy binding, fail closed | P0-07/09 |
| 0010 | Data and artifact retention | Long-lived summaries/audit + capped large logs; backup keys separately | P0-09 |
| 0011 | Cross-repository execution | One repo per job, project task coordinates several jobs vs shared multi-repo sandbox | Phase 1 |
| 0012 | Local runner protocol | Outbound authenticated leased work, rootless containers, no host socket | Phase 5 spike |
| 0013 | DORA evidence and definitions | Commit/deploy mapping, incident/rework attribution, unknowns | Phase 4 |
| 0014 | Repository retrieval | PostgreSQL FTS + metadata first vs optional embedding service | Phase 4 |

Each ADR has context, decision/status, alternatives, trade-offs, constraints, security/cost impact, proof, owner sign-off, and reversal/follow-up plan. These are proposed decisions, not pre-approved technical facts.

## 4. Monorepo and system topology

```text
forge/
  apps/
    web/                 # App Router, owner auth, HTML, API/intent, SSE, webhook ingress
    workflows/           # Render tasks, outbox consumer, job reactor, verification/external writes
    reconcile/           # scheduled due-work, leases, external state/quotas, cleanup
  packages/
    core/                # pure policy, state machines, IDs, value objects and invariants
    events/              # versioned Forge event types, validation, codecs
    db/                  # Drizzle schemas, migrations, event store, projections, outbox, ledger
    driver/              # sandbox worker: ACP and Forge reporting adapter (no DB)
    sandbox/             # server-side execution adapter and remote sandbox lifecycle
    github/              # GitHub app read + isolated workflow write ports
    sources/             # normalized source intake; separate server-side write-back
    testing/             # independently built fake clock, agent, workflow, GitHub, sandbox; fixtures
  docs/
  infra/                 # independently authored Docker Compose, scripts and Render config
  .github/workflows/     # own CI checks
  package.json
  bun.lock
  tsconfig.json
  .env.example
  render.yaml             # author only after cost/topology approval
```

Initialize only the packages needed for the first vertical slice. Add logical domain modules (projects/tasks/budgets/planning/deployments/environments/indexing/knowledge/intelligence/runner) inside appropriate packages first; extract only when a real dependency boundary is clear.

### 4.1 Dependency and trust boundaries

```mermaid
flowchart TD
  Owner[Owner dashboard] --> Web[Web: auth + intent + read]
  External[Signed source webhooks] --> Web
  Web --> DB[(Postgres: events, projections, outbox, ledger)]
  DB --> W[Workflow dispatch + reactor]
  R[Reconciliation cron] --> DB
  R --> W
  W --> DB
  W --> S[Sandbox adapter]
  S --> D[Untrusted sandbox: ACP driver and repo code]
  D -->|Validated reports via controlled channel| W
  W --> G[GitHub App controlled operations]
  W --> P[Render/Vercel deployment adapters]
  W --> A[Artifact store + policy]
  DB -->|cursor read + wake notification| Web
```

- `core` pure: no filesystem, network, DB, runtime env or direct clock; inject clock/IDs. `events` imports core/types and schemas only. `db` imports core/events and storage libraries. Dependency checks and TypeScript project boundaries reject forbidden imports.
- Browser/web cannot import workflow write operations or provider secret unseal interfaces. Web validates identity/ownership and records intent atomically; reads projections and serves redacted event views. Only workflow identity can invoke external mutation ports. A public webhook cannot authorize an arbitrary job.
- `driver` is independently built for sandbox runtime and speaks ACP + versioned report contract. It has no DB/GitHub/Render administration credentials, no import of server DB or write packages.
- Workflow owns policy decisions, receives validated driver reports as untrusted claims, reads repository state and invokes adapters. Reconciliation resolves reality vs recorded state and schedules due work; it never bypasses policy.
- PostgreSQL is the durable application state; notifications are wake hints, not the event log. No Redis or paid vector store unless justified by ADR.
- Local development: Next app + Postgres container + fake workflow runner/agent/sandbox. Separate staging test repo/environment; production config and credentials never loaded into tests. A real local Docker runner is a Phase 5 owner-facing feature, not an excuse to expose the host in Phase 0.

## 5. Data model and lifecycle contracts

### 5.1 Relationships

```mermaid
erDiagram
  OWNER ||--o{ PROJECT : owns
  PROJECT ||--o{ PROJECT_REPOSITORY : groups
  REPOSITORY ||--o{ PROJECT_REPOSITORY : participates
  PROJECT ||--o{ MILESTONE : tracks
  PROJECT ||--o{ TASK : contains
  TASK ||--o{ TASK_REPOSITORY : targets
  REPOSITORY ||--o{ TASK_REPOSITORY : referenced
  TASK ||--o{ JOB : delegates
  REPOSITORY ||--o{ JOB : executed_on
  JOB ||--o{ ATTEMPT : retries
  ATTEMPT ||--o{ TURN : prompts
  ATTEMPT ||--o{ ARTIFACT : records
  JOB ||--o{ APPROVAL : gates
  PROJECT ||--o{ ENVIRONMENT : has
  ENVIRONMENT ||--o{ DEPLOYMENT : receives
  TASK ||--o{ KNOWLEDGE_ENTRY : informs
```

One GitHub repository identity uses immutable provider numeric repo/installation IDs, not a mutable name. Project-repository join is explicit; if a repository belongs to multiple projects, dispatch must select a project to resolve policy/budget. Task can target several linked repos, but each job targets exactly one repo. A task's completion policy is explicit: owner closes by default, optional all required jobs verified/merged. A failed job does not automatically fail or close a human task. Dependency cycle detection and transaction-level check before dispatch. Restrict destructive deletions; archived entities are not dispatchable.

### 5.2 Logical schema (design, not final migrations)

| Tables | Primary purpose and constraints | Authority |
|---|---|---|
| owner, account, session, passkey, linked_identity | One immutable GitHub account ID; provider IDs unique; session expiry/revocation; one active owner | Primary auth records |
| projects, repositories, project_repositories | Project slug/ID; unique SCM provider ID; project/repo unique pair; archived flags | Projection for domain fields |
| milestones, tasks, task_repositories, task_dependencies, labels, task_labels | Task belongs project; unique edges; no self/cycles; target must be linked repo | Projection |
| policy_versions, effective_job_policy | Immutable version ID, precedence snapshot, permitted risk/merge/dispatch, runtime and cost limits | Primary immutable policy facts + projections |
| jobs, attempts, turns | Unique (task, dispatch request ID); (job, attempt_no); (attempt, turn_no); repo/base/head SHA; resolved agent/credential metadata; explicit reason/state | Projection |
| questions, control_leases, approvals, pr_links | One open question where appropriate; lease generation, expiry; approval target SHA/policy/expiry; unique provider PR ID | Projection; lease coordination primary |
| events, stream_heads, event_clock, outbox, effects, deliveries, leases | Event version per stream; global commit-safe cursor; unique command key, provider delivery ID, deterministic effect key; retry schedule and fence | Journal + primary coordination |
| provider_connections, secret_versions, secret_bindings, key_metadata | Sealed credential envelope, key ID, scope, rotation and revocation dates; no plaintext event payload | Primary sensitive records |
| budget_policies, reservations, spend_entries, price_rates | Currency integer minor units or high-precision numeric; append-only ledger; unique usage receipt; reservation scope and expiry; exchange provenance | Primary financial ledger + projections |
| execution_environments, snapshots, checkpoints, artifact_metadata | Provider/attempt IDs, generation, content hash, retention, trusted manifest, safe locations, size bounds | Projection + content store |
| verification_runs, verification_checks, evidence_refs | Commit/recipe/policy hashes; status, exit code, logs/screenshots/checksum; evidence summary independent of raw-log TTL | Projection + retained evidence |
| external_sources, source_links, notifications | Stable external issue/action IDs; verified actor map; inbox unique condition key/delivery attempt | Primary credentials/receipts + projections |
| deployment_connections, environments, deployment_targets, deployments, promotions, config_versions, incidents | Provider IDs, mappings, immutable commits, approval, history; no double deploy/replay | Primary config + projections |
| repository_index_snapshots, indexed_files, knowledge_entries, adr_records, runbooks | Repository commit/path/hash, text search and secret exclusions; links stable summaries | Derived index + durable authored knowledge |
| metric_snapshots, health_observations, webhook_health, heartbeats | Calculation version, source data coverage/time and explicit unknown; operational lease signals | Derived metrics + authoritative observations |

IDs are opaque stable identifiers (e.g., UUID; choose exact encoding in ADR). UTC timestamps persisted; display in owner timezone; budget month uses selected timezone (proposed Africa/Nairobi). Keep money as integer microunits/high precision decimal, never JS floats; record original currency and conversion. Index outbox due/lease/stream, job repo/stage, task project/status, provider IDs, budget period, search and retention date. FK/cascade selectively: no cascade deletion of audit or settled ledger. All schema/data migrations authored and tested with real PostgreSQL; migrate empty and previous backup fixture, then verify replay. Never run destructive migration without tested restore.

### 5.3 Task, job, attempt, turn and driver control

**Task** (proposed): backlog → ready → in_progress → in_review → done; blocked/on-hold/cancelled are explicit state/reasons. Owner moves task under domain rules; task readiness depends on dependencies and archive state. Task-to-job dispatch creates immutable input snapshot, not the entire mutable task object.

**Job**: queued → triage → investigating → implementing → verifying → pull_request → waiting → merged / failed. Allow controlled transitions back to implementing for repair, waiting/resume with saved stage, and cancelled terminal outcome (or failed with distinct cancellation reason until ADR ratifies a separate state). Stop intent = stop_requested_at separate from confirmed terminal stop. No new turn if cancelled, budget blocked, or owner holds driver. Job tracks waiting reason (agent question, CI, review, budget, provider outage, owner takeover), deadline and next wake. Merged/failed/cancelled cannot advance except explicit retry/recovery policy. Agent reports progress, not authority to advance a prohibited state.

**Attempt**: allocated → provisioning → running → waiting → finishing → retired/failed/terminated; one isolated sandbox and deterministic branch per attempt. Track checkpoint SHA/digest, sandbox ID, retention and lease generation. Retry after destructive sandbox loss is a new attempt/new branch seeded from the latest safe checkpoint where supported; disclose unsaved work loss. Workflow retry may reattach the same still-existing sandbox, not silently create a different environment under the same attempt identity. Never confuse the two.

**Turn**: pending → running → completed/interrupted/failed/expired; kind start, answer, steer, CI repair, conflict, review change. Idempotent numbered records; persist cap, deadline, session ID, last accepted sequence, cancellation signal and actual result. Agent session resume capability differs per provider; if unavailable create new turn/session with bounded verified summary and mark discontinuity.

**Control**: one active driver = agent or owner, with monotonic fence and expiring lease. Takeover first records requested, stops/fences active agent, awaits acknowledgement or confirms isolation, then grants owner lease. While owner controls attempt, no automation turn/merge/repair. Hand-back revalidates branch/head, budget, policy and workspace before dispatch; old lease cannot write. If command cancellation or runner termination cannot be confirmed, quarantine attempt/stop external writes.

## 6. Events, outbox, reconciliation and APIs

### 6.1 Event envelope and invariants

Candidate TypeScript-level envelope (author final Zod schemas and versioned codecs; illustrative design):

```ts
type ForgeEvent<T> = {
  eventId: string;
  streamId: string;
  streamVersion: number;
  cursor: string;          // commit-ordered DB cursor, string-safe 64-bit value
  type: string;
  schemaVersion: number;
  at: string;              // persisted UTC timestamp
  actor: { kind: "owner" | "system" | "agent" | "external"; id: string };
  requestId: string;       // idempotency/correlation intent
  causationId?: string;
  payload: T;             // validated; no raw credentials, bounded sensitive fields
};
```

Candidate event groups: project.created/archived, task.created/changed/dependency_added/delegated, job.queued/stage_changed/stop_requested/stopped, attempt.started/sandbox_attached/checkpointed/failed, turn.started/report_received/ended, question.asked/answered, driver.takeover_requested/changed/handed_back, approval.requested/granted/expired/refused, verification.started/check_finished/finished, effect.requested/started/observed/succeeded/failed/unknown, pr.opened/head_observed/merge_requested/merged/revert_requested/reverted, secret.saved/revoked (metadata only), budget.reserved/settled/released/blocked, deployment.observed/promoted/rolled_back, knowledge.saved, policy.changed, backup.verified. Schema versions/upcasters support old immutable facts; reducers deterministic from events, no external calls during replay. Schema changes additive first; old driver versions negotiated.

Append flow: validate owner/service actor and command → check request dedupe key → lock stream/version row and applicable aggregate/coordination rows in stable order → verify expected version → append events + update projections + outbox + reservation as required in one transaction → commit → wake readers/dispatch. Allocate global notification cursor with a transaction-held serialization lock or alternative proven commit-order scheme; bare sequence allocation can commit out of order. Use streams and monotonic cursor for safe replay; SSE subscriber authenticates, sends snapshot/cursor barrier, replays committed records after cursor on reconnect, emits heartbeat and periodic polling fallback; NOTIFY wakes readers, never supplies sole durable payload. Projection rebuild on scratch copy and compare canonical state; never truncate primary credentials, receipts or ledger.

### 6.2 Durable external effects

Record desired effect and stable key before calling provider. Outbox worker claims with `FOR UPDATE SKIP LOCKED` (or equivalent tested transaction), lease owner/expiry and generation. Workflow start uses same deterministic operation ID; if provider lacks idempotency token, reconcile existing run from stored correlation before retry. Fenced worker may not update state after losing lease. An external side effect cannot be rolled back by SQL alone: after network timeout/crash mark `unknown`, look up prior branch/PR/deploy/sandbox by deterministic name/key/external receipt; adopt only if identity and desired content match; otherwise owner reconciliation required. No blind retries of merge, deployment, writes or spend.

Reconcile tick: recover expired dispatch leases; inspect due jobs/CI/deploys; identify stale external state; reconcile budget/usage; sweep orphaned sandboxes only after checking active lease; handle snapshot and log TTL; health heartbeat. Enforce bounded work/time/page sizes and backoff with jitter; webhook signature + replay protection + dedupe, provider polling handles lost deliveries within configured intervals. Retry limits are policy inputs, not infinite loops. Distinguish recoverable transient, permanent, policy blocked, unknown and owner-needed failures.

### 6.3 Web API intent/read surface (proposal)

| Endpoint family | Intent / response | Guards |
|---|---|---|
| /api/auth/* | Better Auth OAuth/passkey/session | Conditional owner ID, origin/CSRF, rate limit |
| /api/projects, /repositories, /tasks, /milestones | CRUD/read/search; JSON validated; owner writes event-backed intent | Owner auth; archive/association/dependency checks |
| /api/tasks/:id/dispatch | Create job from task with repo/model selection and cost estimate | Owner/policy, request id, budget/capacity; accepted job ID or structured block |
| /api/jobs/:id/{answer,steer,interrupt,takeover,handback,retry,stop} | Persist control intent | Current question/attempt/driver/fence; stale 409; no arbitrary exec |
| /api/jobs/:id/commands | Submit one restricted command and stream result | Owner lease, allowlist/sandbox scope, time/output cap |
| /api/jobs/:id/{files,diff,artifacts,events} | Redacted reads/SSE | Owner, job ownership, path/symlink guard, content type, cursor |
| /api/approvals/:id/{grant,deny} | Grant exact-target bounded approval | Step-up for sensitive actions, current head/policy, expire stale |
| /api/integrations/{github,linear,slack}/webhook | Verified delivery, normalised intent | Verify raw-body signature/time, linked owner identity, replay ID; quick ACK |
| /api/providers, /settings, /secrets | Connect/validate/revoke and metadata read | Owner step-up, encrypted write; never echo plaintext |
| /api/deployments/:id/{redeploy,promote,rollback} | Operation request (not direct provider call) | Approved target/commit/env; validate provider capabilities |
| /api/search, /api/knowledge, /api/health | Read authorised index/evidence, public liveness minimal | Owner except minimal health; rate cap/redact |

Use server actions where conventional for authenticated forms; same intent service and validation, not duplicated policy. Response shape: request/correlation ID, typed success or typed errors (validation, unauthorized, conflict, blocked, provider unavailable), no stack traces/tokens. Idempotency key per mutation, replay returns original accepted identity; same key with different payload rejects. Browser cannot call privileged workflow functions directly.

## 7. Provider interfaces and agent execution

Define ports independently in TypeScript (conceptual signatures, subject to P0 compatibility). Each adapter has contract suite with fakes plus controlled live verification. Do not pretend the lowest-common interface proves all providers behave identically.

```ts
interface ExecutionProvider {
  capabilities(): Promise<ExecutionCapabilities>;
  create(input: SandboxSpec, operationId: string): Promise<SandboxRef>;
  observe(ref: SandboxRef): Promise<ExecutionState>;
  exec(ref: SandboxRef, command: RestrictedCommand): AsyncIterable<Output>;
  putArtifact(ref: SandboxRef, path: SafePath, bytes: Uint8Array): Promise<void>;
  checkpoint(ref: SandboxRef, policy: CheckpointPolicy): Promise<CheckpointRef>;
  suspend(ref: SandboxRef): Promise<Outcome>;
  terminate(ref: SandboxRef): Promise<Outcome>;
}
interface AgentHarness {
  discoverCapabilities(): Promise<AgentCapabilities>;
  authenticate(ref: SecretRef, mode: AuthMode): Promise<AuthStatus>;
  start(input: TurnInput): AsyncIterable<AgentUpdate>;
  resume(input: ResumeInput): AsyncIterable<AgentUpdate>;
  cancel(turnId: string): Promise<CancelStatus>;
}
interface GitHubWritePort {
  ensureBranch(input: BranchIntent): Promise<EffectOutcome>;
  ensureDraftPullRequest(input: PullRequestIntent): Promise<EffectOutcome>;
  mergePinnedHead(input: ApprovedMerge): Promise<EffectOutcome>;
  revertOwnedMerge(input: ApprovedRecovery): Promise<EffectOutcome>;
}
interface DeploymentProvider {
  capabilities(target: TargetRef): Promise<DeploymentCapabilities>;
  observe(target: TargetRef): Promise<ObservedDeployment[]>;
  logs(deployment: DeploymentRef): AsyncIterable<RedactedLog>;
  perform(input: ApprovedDeploymentIntent): Promise<EffectOutcome>;
}
```

Use a consistent effect result: succeeded with provider identity/evidence, retryable, refused, unknown (reconcile). Sandbox adapter capability explicitly handles suspension, snapshots, maximum duration, cancellation, egress, safe file transfer; if no support, fail or use documented fallback. No SDK types leaking into core.

### 7.1 ACP / harness conformance

ACP establishes standard client-agent messages; use verified protocol/version and each provider's supported modes. Driver owns local stdin/stdout transport where available, parses validated JSON-RPC framed messages, captures stderr with limits, records sequence-numbered Forge report updates to durable host-ingested channel. Report envelope binds job/attempt/turn/fence, type/seq/time; reports include progress, question, evidence, usage, PR request, completion assertion. Agent cannot set approval, merge policy, budget, remote URL, or secret grant. Session resume/prompt, cancellation, tool permissions, model enumeration, sandbox CLI version, auth and rate-limit status capabilities are feature flags. Use a fake ACP process first.

| Provider | Required Phase 2 acceptance | Phase 0 unresolved fields |
|---|---|---|
| Claude Code | Isolated ticket → verified draft PR; question/answer; interrupt/resume as supported | Current ACP bridge/version, API key + supported subscription flow, model limits, usage |
| OpenAI Codex | Same baseline tests | Current ACP bridge/version, API key + supported login, session/usage, permitted automation |
| Cursor | Same baseline tests | Native/bridge ACP protocol, credentials/login, usage and limits |
| Grok Build | Same baseline tests | ACP-compatible CLI/bridge, credentials/login, usage and limits |

Do not store personal browser profiles or scrape subscription credentials. Use officially supported headless/device/OAuth flows only. No automatic paid fallback when a subscription runs out. Subscription supported does not mean free unlimited API work.

### 7.2 Attempt execution sequence (original design)

1. Owner dispatch or eligible source records task/job + immutable repo ref, recipe hash, selected config, budget reservation and capability policy.
2. Workflow claims due job, validates reservation and concurrency; registers deterministic attempt identity before allocation. Sandbox adapter creates isolated environment from appropriate clean snapshot; records actual provider ID; adopts matching resource if response lost.
3. Trusted setup clones exact base commit from selected repo (temporary read-only scoped token revoked before agent; verify no residue), runs validated recipe and optional approved secret setup, initializes writable working tree as restricted user. Repository-provided scripts treated as arbitrary code; isolate them too. Snapshots contain no tokens, production env, personal cookies or private credentials.
4. Driver starts selected harness in restricted account with minimal approved capability; host ingests sequenced reports and upserts cursor in Postgres. Job stage moves only via state-machine policy. Idle/wait handling suspends instance only if provider supports it; release active compute reservation appropriately without releasing ownership. Persist verified minimal checkpoint and safe artifacts at stage boundaries; sandbox deletion may lose unsaved changes, explicitly report gap and create new attempt if unrecoverable.
5. Agent edits branch and runs configured basic checks. Host validates touched paths/size and collects diff/check evidence. Run independent clean verification at candidate commit where appropriate; PR open is server-side only. If check or policy fails, do not mark verified; pause, request repair or fail explicitly.
6. Server uses least-privilege GitHub App workflow to push only deterministic branch and create one draft PR; validate requested patch against exact base and hash. Candidate branch cannot name arbitrary remote/protected branch. Owner sees diff, actual outputs and cost.
7. Source events and poll fallback track current head/checks/reviews/conflicts. CI repair loop bounded (initial proposed 2 repair turns) with explicit evidence on new head, invalidate stale approval. Manual merge by default; trial records proposed decision; auto opt-in only after safety gates. Post-merge observe checks and deployment implications, recovery on owned merge only.
8. Settle usage, release unused reservation, record job outcome, retain safe summary/test refs and clean sandbox (failed retention proposed 3 days, bounded by budget). Reconciliation sweeps orphaned resources and unresolved effects. Learning journal entry generated later from durable evidence, no fabricated insights.

### 7.3 Recipe and browser verification

Propose versioned `.factory/setup.json`: schemaVersion, runtime/toolchain constraints, install/build/lint/typecheck/test/check entries (argv where possible, cwd, timeout, output cap, environment ref names), allowlisted hosts, required test credential scopes, browser journeys (sandbox-local baseURL, fixture accounts, steps/assertions, screenshots), snapshot inputs, verification policy. Validate JSON with Zod, names and bounds; owner approves newly requested secrets/network hosts and material recipe changes. Never use arbitrary shell strings on application host. Run setup/build/tests in disposable restricted environment; redact result. Warm-key candidate = hash(repo identity + approved recipe + relevant lockfiles + base/toolchain/version + nonsecret config version); never derive from exposed secret values or persist secrets in snapshots.

Basic Phase 2 checks prove minimum task output before draft PR; Phase 3 adds required independent quality gates at exact head, CI repair, conflict repair, review loop, visual baseline comparison and safe evidence upload. Browser tools only run within isolated sandbox against loopback/approved test environments and test accounts. No personal browser/profile/cookies; no public exposed port. Screenshot comparisons control viewport, fonts, test data and timing; intentional difference requires review. Save timestamp, SHA, journey ID and digest; not an authoritative result without actual assertions.

## 8. Security, permissions and operational safety

### 8.1 Threats and mitigations

| Threat | Control | Test |
|---|---|---|
| Untrusted issue / repo prompt injection | Agent input untrusted; permission policy outside agent | Ticket asks to reveal key or merge directly: reject |
| Malicious dependency / test scripts | Restricted sandbox, deny inbound, allowlist egress, minimal mounts, CPU/memory/time limits | Secret canary/host path tests; blocked outbound attempt |
| Credential leakage | AEAD envelope keyed by key version/scope; server-only unseal; redact/tokenize; short-lived credentials where supported | Inspect logs/diffs/checkpoint/agent fs; rotation/revocation |
| Broad provider auth | Distinct read/write identity where supported; per-provider residual risk and approval; never expose server master key | Missing scope yields refusal; uncontrolled actions fail |
| Fake/replayed webhook | Verify raw body signature/time, provider ID dedupe and actor authorization | Bad signature, captured delivery replay, unauthorised actor |
| Race during takeover / merge | Fenced control lease, head-bound approval, re-observe at execution | Old lease or altered head rejected |
| DB/key loss | Backup encrypted primary data and journal, independently protected key backup, restore drills | Restore clean DB and decrypt test credential; verify replay |
| Production change via merge | Detect auto-deploy mapping; high-risk path/config policy, required checks/review, step-up approval | Simulated prod branch requires target-specific approval |
| Local runner host escape | Rootless nonprivileged containers, no host socket/mounts, restricted network/credentials, separate runtime user | Malicious container cannot access host or DB |
| Denial/cost runaway | Atomic reserve, concurrency cap, bounded retries, timeout, queue limits, emergency stop | Concurrent dispatch + provider outage fault tests |

Pin immutable owner GitHub numeric ID during controlled bootstrap; deny public registration/member APIs. Link passkey only after authenticated step-up, RP ID/origin verified. Document recovery using preconfigured trusted identity plus separately protected emergency procedure; do not implement insecure bypass. Webhook source identities are mapped to owner and exact connected account/workspace (including GitHub actor verification), not inferred by email/login string alone.

Secret management: write sealed value via authenticated owner action, separate encryption key from DB, authenticated associated data binds scope/version, store only hints/metadata in web views, audit accesses, revoke and rotate. Trusted workflows retrieve only scoped refs. If a CLI must receive credential file/env, treat arbitrary code in that sandbox as potentially able to read it; use narrow, revocable, short-lived credential or approved explicitly documented residual risk. No production secrets delivered by default. Never expose DB URI, GitHub App key/write token, Render admin key or personal browser data. Encrypt off-platform backups; redact before persisting/transferring, review artifacts before PR upload. Redaction is defense in depth, not substitute for isolation.

Merge gate requires known required check set + all passing at exact observed head, conflict-free, required reviews, policy gates, no takeover/stop, valid approval or auto opt-in, and proper environment approval. Auto-merge must refuse sensitive/production-impacting changes unless the separate policy explicitly permits the class and any mandatory human/environment approval has been recorded; default manual approval for all sensitive changes. Treat inaccessible required checks/reviews as unknown, block. GitHub App cannot bypass branch protection; pass exact head SHA in merge API and re-observe outcome. Manual approval is not overriding hard gates. Revert only confirmed Forge-owned merge when correct branch ancestry/impact is known and recovery authorized; otherwise Inbox. Detect deployment hooks and production risks before merge and before provider operations. Prefer trial mode before auto, then scope policy per repo/env.

## 9. Cost architecture and deployment strategy

### 9.1 Baseline reality and validation

The reference setup uses paid web, persistent Postgres and cron; previous inspection estimated ~USD14/month fixed compute minimum (around KES1,826 at an indicative KES130.41/USD), before workflows, storage, sandboxes and model usage. This **is not a quote or approved spend**. Obtain current quote under your actual region/workspace/credit conditions in Phase 0. Render free Postgres is time-limited and lacks backups; cannot serve as the durable production event store. Sandbox pricing varies by active CPU/provisioned memory and snapshot retention, and service beta capabilities can change. Use official pricing/API documentation at execution time.

Recommended profiles:
- **Local dev (starting point):** local Postgres Docker, fake adapters, deterministic local workflows, demo repository; no paid dependency for standard CI.
- **Remote validation:** only approved short-lived isolated resources and test App/repos, existing credits if verified. Calculate cost of build, sandbox, workflow, snapshot, DB, cron and model; tag every charge and terminate on experiment completion.
- **Production:** Render default per PRD, exact topology/Blueprint only after owner approves measured recurring forecast. Maintain private network config where feasible and backup plan; no auto deployment/provisioning from plan alone. If budget infeasible, ask owner for cheaper design or advance local runner (subject to its security gate) rather than quietly weakening durability.

### 9.2 Ledger and admission control

Policy scope: global → project → repository → per job. Enforce all applicable scopes together, concurrency one active executing job initially. Where waiting does not consume compute, distinguish waiting from active resource leases without freeing exclusive driver authority. Ensure queue fairness and prevent starvation. Scope reservations attribute a single cost to each applicable cap without double counting it globally; reservation expiry only after actual resource termination/settlement reconciliation.

Calculate available global budget in canonical units: configured ceiling minus fixed commitments, confirmed/estimated settled spending and live reservations. Track gross provider bill and credits separately (effective owner out-of-pocket after confirmed credits); show both. Decide whether pre-existing subscriptions count as fixed cost in the cap with owner before enabling paid work. Estimate conservatively including FX buffer/fees/taxes, billable duration, retries, snapshot and workflow costs; keep price version and source. Unknown/unmetered exposure not treated as zero. Subscription allowance shown separately; if overage mode can spend, require bounded owner approval/provider cap.

In a single DB transaction lock global and scope budget rows in fixed order, compute reservation, atomically reserve + enqueue. Reject insufficient room, stale estimate, disabled integration, unknown cost without bounded exception or concurrency. On metered receipt, dedupe provider receipt ID, settle actual/estimated difference without changing historic rate, release residual reservation after resource ends, reconcile monthly totals. Cross-month jobs reserve exposure across periods or pause/reauthorize. Alert once per threshold band. Active limit: safe checkpoint/pause at controlled boundary, stop new provider requests, require approval for additional reservation; emergency cancel if continuing risks uncontrolled spend. External providers' delayed bills mean Forge cannot promise an absolute invoice cap; employ vendor caps/alerts and hard resource limits.

### 9.3 Initial policy parameters (proposals for ADR)

| Setting | Safe starting value |
|---|---|
| Global monthly limit | KES 1,000; no paid actions until owner confirms budget/credits |
| Global/per-repo concurrency | 1 / 1 run, no paid automatic dispatch |
| Delegation, merge, deploy | Manual; production approval always initially |
| Turn time limit | 30 minutes initially in disposable trials; adapt to actual estimates |
| Repair retry limit | 2 per failed check/conflict context; ask before more |
| Failed environment retention | Up to 3 days, only if reserved cost and provider TTL permit |
| Large log/artifact retention | 30 days default proposal, bounded per-job bytes; review before purge |
| Durable domain/audit/evidence summary | Long term; configurable documented deletion/archive with stable tombstones and backup |
| Backups | Daily encrypted backup + independent key; monthly restore drill initially |
| Reliability targets | RPO ≤24h backups, RTO ≤4h restore; measure before production |

Provider integrations' default restrictions override optimistic deadlines; explicitly record limits that cannot be enforced.

## 10. Original UI architecture and interactions

Design Forge's own calm, dark-first engineering workspace using original typography, spacing, neutral palette, accessible status colours, responsive layouts and light theme. Focus on actual work; no decorative fake metrics. Use native components and progressive disclosure. Never display a provider secret value after save. Empty, loading, error, stale, unknown and disabled states required. Keyboard/focus, contrast, reduced motion and accessible labels tested.

| Route / main surface | Primary workflow | Delivery |
|---|---|---|
| /setup, /login, /settings/account | Owner bootstrap/sign-in/passkey/recovery | 1 |
| /home | Projects, milestones, attention and budget; add live job and deploy widgets as data available | 1–4 |
| /projects, /projects/[id] | Project brief, repos, backlog, milestones, risk/next actions, activity | 1 |
| /board, /tasks/[id] | Task Kanban/list, dependency, human/agent assignment, explicit dispatch | 1–2 |
| /repositories, /repositories/[id] | GitHub installation/import, config, recipe, agent default, secrets, status | 1–2 |
| /jobs, /jobs/[id] | Separate jobs board/list; live timeline, stage, attempts, turns, questions, control, diff/files, checks, spend, PR and evidence | 2–3 |
| /jobs/[id]/commands | One restricted command, output/error/exit code, audit | 3 |
| /inbox | Deduped blocked questions/review/failure/budget/recovery; clear safe action context | 2–4 |
| /settings/{agents,integrations,budgets,secrets,policies,health,backups} | Provider capability/connection, cost policies, permissions, revocation, health | 1–4 |
| /deployments, /projects/[id]/environments | Render/Vercel history, logs, environment mapping and approvals | 4 |
| /intelligence | Repository retrieval, quality/DORA, uptime and Pipeline Doctor | 4 |
| /knowledge | Search, Learning Journal, ADRs, runbooks, evidence | 4 |
| /planning, /templates, /automation, /runner | Advisory proposals, reviewed scaffolding, explicit policies, local runner | 4–5 |

Dashboard work first proves project/task vertical slice, not a fully wired-looking but inert UI. Every action has permission/cost feedback and a clear result. Distinguish task state from job stage. Show provider capability/unknown data, evidence source date, stale status and budget reservation. Global search initially projects/tasks/jobs; add repository/knowledge retrieval in Phase 4. Validate flows with Playwright in disposable local test profile.

## 11. Detailed phase implementation backlog

All listed epics are implementation work, not merged code. Requirement families correspond to the revised parity matrix (AT-FG-* tests). Individual issues should reference precise IDs from those families. Gate each phase on first-party tests and evidence, not simply screen completion. Foundational security/cost/fakes/observability are continuous rather than postponed.

### Phase 1 — foundations (secure local vertical slice)

| Epic | Tasks in dependency order | Requirements / acceptance |
|---|---|---|
| P1-01 Original scaffolding | Create minimal web/core/events/db/testing workspace; strict compiler, lint boundaries, frozen lock, CI; local Postgres and env schema | FG-PLT-01..06,08..09,14; fresh build and CI |
| P1-02 Store and durable intent | Event schema, stream head, append/replay, projections, dedupe/outbox, safe cursor, DB migration commands and tests | FG-JOB-04..05; P0-03 replay/concurrency evidence |
| P1-03 Identity and audit | Better Auth GitHub owner binding, passkey enrolment/revocation, session guard, CSRF, no invitations, actor audit, secure recovery | FG-PLT-07; FG-AUTH-01..08, FG-EX-13 |
| P1-04 Project/task domain | Project/repo associations, milestones, tasks/labels/priority/dependencies, archive, progress; task board and history; human tasks | FG-TASK-02..09,12; FG-EX-03,15 |
| P1-05 GitHub connect | Original App install and selection, scoped read metadata, webhook signature/dedupe before routing; test fixture, checkout contract | FG-RUN-11, FG-SEC-03, FG-KNOW-01 |
| P1-06 Security and cost foundation | Secret envelope/key backup, policy version, ledger/reservation, concurrency settings, fixed cost and threshold alert model; no paid dispatch | FG-COST-04..09,12; FG-SEC-01,03,07..13 (base), FG-EX-14 |
| P1-07 UI and ops | Original nav, home/projects/board/repos/settings; empty/loading/error, activity and search; structured logging, health endpoint/read-only deployment targets | FG-PLT-03..05, FG-OBS-01..04,06 (initial), FG-SRC-07, FG-EX-08..10 |
| P1-08 Foundation sign-off | Backup/restore test, branch CI, all above negative cases, architecture walkthrough; author original Render Blueprint; do not deploy until approved forecast and live gate | FG-PLT-11, FG-DEP-01, FG-IAC-01; FG-EX-12 |

**Exit gate:** owner-only local application imports a test repo, manages tasks/milestones and shows durable activity; replay/restore and owner/auth tests pass; cost/provisioning protected. Live hosting gate separately blocked unless approved. Demonstrate by creating a project/task, restarting web and DB and recovering state.

### Phase 2 — agent factory (from fake to four real agents)

| Epic | Tasks | Requirements / acceptance |
|---|---|---|
| P2-01 Job complex | Task dispatch idempotence, job/attempt/turn machines, immutable effective policy/provider, question/lease/control states | FG-TASK-01,10..12; FG-JOB-01..03 |
| P2-02 Workflow reactor and reconcile | Outbox consumer, task starter, durable leases/fencing, event cursor/SSE, retry/backoff, fake crashes | FG-PLT-10,12..13; FG-JOB-06..12 |
| P2-03 Sandbox and recipe | Remote adapter, one isolated attempt, trusted setup, base/warm snapshots, egress/TTL, checkpoint, onboarding recipe PR | FG-RUN-01..10; FG-OBS-05, FG-KNOW-02 |
| P2-04 ACP driver + fake | Original protocol/report schema, stream sequence, state updates, question/cancel/permission validation and fake harness | FG-ACP-01,12..13; FG-KNOW-03 |
| P2-05 Four integrations | Implement each adapter independently: Claude, Codex, Cursor, Grok; supported credentials/models/session, no paid fallback, usage mapping; mock tests and approved live acceptance | FG-ACP-02..11; capability grid |
| P2-06 Human controls | Job detail timeline/diff/files, answer/steer/interrupt/takeover/handback and retry with exclusive fence | FG-CTRL-01..08,14; FG-SRC-06 |
| P2-07 Controlled delivery | Server GitHub push and draft PR, package adapter, baseline verification, safe approval/stop guard; GitHub issue intake + source back-link | FG-CTRL-11,18; FG-SRC-01..02,10; FG-QA-01..02 (basic) |
| P2-08 Budget and reliability | Atomic reservation at admission, concurrency and hard ceilings, actual/estimated/unknown costs, safe checkpoint/pause/stop, sandbox cleanup | FG-COST-01..12; FG-SEC-02..04,07..08 (base); FG-OBS-02..04 (live); FG-EX-14 |
| P2-09 Phase acceptance | Run four approved task-to-PR scenarios in disposable test repo; reconnect, crash, duplicate webhook, unauthorised push, takeover, stop, evidence and spend; owner explains full lifecycle | All Phase 2 criteria with real provider evidence |

**Exit gate:** four agents independently execute a task in isolated environment and deliver a verified draft/reviewable PR with recorded attempt/turn/events; successful restart/fault tests; no external write from sandbox; approval and budget controls tested. If any provider inaccessible, phase remains partially verified/blocked (not “all four done”).

### Phase 3 — quality and safe delivery

| Epic | Tasks | Requirements / acceptance |
|---|---|---|
| P3-01 Independent verification | Clean exact-head check suite, recipes, CI receipts, typed results and artifacts; failure blocks; wire quality gate and bounded CI/conflict/review repair loop | FG-QA-01..03,07..08; FG-CTRL-10,12..13 |
| P3-02 Browser evidence | Headless Chrome/agent-browser, isolated journeys, safe test creds, screenshots/checksums, visual diff baseline, evidence link on PR | FG-QA-04..10 |
| P3-03 Merge controls | Manual, trial, owner opt-in auto, known required checks/reviews, head-bound approvals, protected-path and production exposure guards | FG-CTRL-15..16,18; FG-EX-14 |
| P3-04 Recovery | Monitor post-merge checks, safe exact owned merge revert rules, approval or pause, recovery alert; dispose test repo | FG-CTRL-17 |
| P3-05 Command and source integrations | Restricted one-off command, output cap/exit status; GitHub Issues complete stop/answer/writeback; Linear label routing, Slack commands/shortcut/actions; browser notifications | FG-CTRL-09; FG-SRC-02..05,08 |
| P3-06 Reliability qualification | Fault injection at every workflow boundary, duplicated/out-of-order webhook, CI repair, conflict, stale approval, takeover and budget exhaustion; safe revert in disposable fixture | FG-JOB-07..09, FG-SEC-04; verify every phase AT |

**Exit gate:** repeat full ticket-to-review and owner-approved merge using disposable repository; failure/repair and conflict loop, isolated browser evidence, exact-head gate, safe recovery and source integration live tests pass. Trial mode before autonomous merge, remain manual by default.

### Phase 4 — engineering command centre

| Epic | Tasks | Requirements / acceptance |
|---|---|---|
| P4-01 Deployment adapters | Read-only initial Render/Vercel targets/history/commit/status/log/preview; webhook+reconcile; then approval-bound redeploy/promotion/rollback, capability checks | FG-DEP-02..08 |
| P4-02 Environments and IaC | Development/staging/prod/custom branch mappings, safe desired-vs-observed config/drift, release history, env secret scope; parse Dockerfile/Compose/Render Blueprint/Vercel config at commit | FG-DEP-09..16; FG-IAC-02..10; FG-SEC-05..08 |
| P4-03 Index/retrieval | Metadata and dependency inventory, safe file exclusions, commit-pinned repository scan/FTS, changed file incremental index and cross-repo search | FG-KNOW-01..09; FG-RUN-12 |
| P4-04 Planning and knowledge | Advisory AI plan with structured brief, risks, architecture, tasks/deps; reviewed conversion; knowledge centre, learning journal, ADR/runbooks linked to stable evidence | FG-EX-04,15; FG-KNOW-10..14 |
| P4-05 Engineering health | Provider/system health, structured trace/metrics, quality/coverage trends, evidence-backed scorecard, Needs Attention/Pipeline Doctor, uptime correlation and DORA windows | FG-OBS-01..18; FG-QA-11..12 |
| P4-06 Cost/retention/operations | Detailed hosting/storage/sandbox and model receipts; secrets rotation audit, stable evidence retention tested, restore/runbooks/observability; dashboard widgets/search | FG-COST-12, FG-SEC-05..13, FG-EX-08,12 |

**Exit gate:** connect test Render and Vercel applications where authorized, read history correlated with commits/environment, execute only approved nonproduction operation, demonstrate unknown data behavior, search repo/knowledge and generate grounded metrics from known fixtures. No production modification assumed.

### Phase 5 — advanced automation and local runner

| Epic | Tasks | Requirements / acceptance |
|---|---|---|
| P5-01 Delegation rules | Explicit owner rules per label/priority/repo, explain eligibility and decision, dry-run; autonomous backlog with dependency/capacity/budget guards, pause/kill switch | FG-EX-05; FG-ACP-11 (advanced),14 |
| P5-02 Planning/scaffolding | Advanced advisory and cross-repository planning, plan adjustment against actual progress, evidence-backed advanced repository intelligence; independent templates web/API/full-stack/infra, reviewable AI scaffolding and custom templates | FG-EX-04,06..07; FG-TASK-12; FG-KNOW-05..09 (advanced) |
| P5-03 Local runner | Outbound authenticated runner enrollment, leased/fenced execution, rootless isolated Docker, resource caps, no host socket/files/DB or server credentials; offline behavior, same adapter contract and evidence | FG-RUN-13, ADR-0012 |
| P5-04 Advanced ops | Policy-based nonproduction deployment/recovery and explicit production guard; advanced diagnostics, optional email alerts, observability | FG-EX-11,16; FG-SRC-09 |
| P5-05 Complete scoped parity | Run all 212 criteria, verify exclusions and provider capability statuses, full recovery and retention drill, docs/checklist review and owner sign-off | All families; no silent drop |

**Exit gate:** autonomy can explain every decision and obey approvals/cost/kill switch; local runner passes isolation and offline recovery tests; project creation/scaffolding and optional email are reviewable. The owner can operate and debug Forge independently.

## 12. Engineering intelligence and knowledge semantics

Repository index starts PostgreSQL full-text search over permitted code/docs metadata; skip ignored paths, binary, .env files, key material and secret patterns; bound content size and exclude unavailable repos. Index key (repo ID, commit SHA, path, hash); use GitHub webhooks for triggered incremental update plus reconciliation; never retrieve stale context without labelling SHA/date. Generated architecture/debt insights link evidence; agent hypotheses separate from verified findings. Keep original source access rights on retrieval. Knowledge entries link durable task/job/attempt/PR, checks and evidence summary; raw screenshot/log may expire with clear label, not broken factual claim.

Metrics definitions (ratify ADR-0013, no arbitrary scores): deployment frequency = successful production deployments per visible period; change lead time = identifiable change's commit timestamp to successful production deploy (report statistic/window and mapping coverage, avoid counting duplicate deployment); failed deployment recovery time = incident-causing deploy to verified restored service for resolved cases, unresolved shown separately; change failure rate = incident-causing eligible production deployments / eligible production deployments; deployment rework rate = unplanned remedial production deployments / eligible production deployments with documented attribution. Use provider event IDs and commit/environment/incident mapping. Missing or zero denominator = unknown, not 0%; display data coverage and last refresh. Label estimates; distinguish staging and production. Scorecard initially categorical signals (CI status, health and deploy outcomes, unresolved failures) with explicit unknown and evidence, not magical aggregate. Pipeline Doctor diagnoses actual failed CI, links excerpts, suggests bounded repair and owner opt-in to create repair task/job.

## 13. Verification strategy and release gates

| Layer | Original tools/approach | Must prove |
|---|---|---|
| Pure domain | Bun tests, property-based test library if justified | state machine legal/illegal transitions, dependency cycle, policy precedence, budgets, metric maths |
| Storage integration | Docker Postgres/real migrations, concurrent transactions | expected version, exactly-once logical append, projection replay, commit-order cursor, atomic reservation and outbox |
| Provider contract | Fake server/CLI, recorded sanitised fixtures, deterministic clock | capability negotiation, timeouts, cancel, repeat/idempotency, explicit unknown, adapter output shapes |
| UI/API | Playwright test login in disposable app, accessibility checks | complete routes/forms, owner-only access, stale/replay/CSRF, SSE reconnect, task vs job status |
| Security | Negative tests with harmless canary secrets and disposable repo/env | no secret/host leaks, blocked direct write/port/external hosts, invalid signatures, stale approval, unauthorized mutation |
| Fault injection | Kill web/workflow/driver/runner; lost response; duplicate/out-of-order webhook | no duplicated jobs/PRs/deploys/charges; known recovery or explicit blocked/unknown; orphan cleanup |
| Controlled live | Owner-approved test installations, sandbox/agent/deploy provider accounts | four agent task-to-PR, auth mode support, wait/resume, real CI+review/revert/screenshots, optional integrations |
| DR & cost | Fresh restore from encrypted backup+key, ledger reconciliation and load simulation | operational RPO/RTO measured, no over-reservation, cost uncertainty visible, emergency stop |

Core scenarios: duplicate command and webhook; replay from snapshot and interrupted SSE; request arrives during takeover; attempt crash before sandbox create result/after PR push; sandbox deleted vs suspended; provider returns 429/outage; malformed agent report; forbidden repo/secret; two dispatches race for last budget/concurrency; price changes midrun; owner cancels and old worker fenced; approval SHA changes before merge; required checks unknown; CI repair/retry exhausted; production auto-deploy risk; recovery fails -> Inbox; backup and decrypt canary. Define expected results and evidence before implementing.

CI pipeline: frozen dependency install, lint and boundary checks, strict typecheck, unit and DB integration tests, app build, local E2E smoke; secret scanning and migration lint. Real paid/live tests separate manual gated workflow with least privilege and separate credentials. No tests against owner's real production repo. Deployment only from reviewed commit, migrations backward compatible where possible; backup before risky migration, rollout health check, rollback plan with schema compatibility verified.

Acceptance tracking: 196 preserved reference capability rows + 16 additional rows = 212 planned criteria in parity matrix v1.0. Every test ID is AT- plus row ID (e.g. `AT-FG-JOB-04`); each issue links exact IDs. Evidence entry: requirement/test ID, authored test path, fixture/commit, mode (fake/local/live), time/date, actual result, logs/artifact refs, reviewer. Status: Planned → Implemented → Verified or Blocked. A mock pass does not verify a live-provider criterion. Exclusion verified by negative test. If a provider's currently supported auth/feature is incompatible, record capability and blocker, agree mitigation, never fabricate parity.

## 14. Operational runbooks and NFRs

Create and exercise runbooks: owner bootstrap/recovery; provider connect/revoke/rotate; migrate and restore; workflow lease stuck; orphan sandbox; workflow unknown external mutation; CI conflict/repair; safe merge/revert; budget threshold/emergency stop; unavailable Render or agent provider; local runner offline; dashboard last-known/unknown data; security incident with token revoke/rotate and audit; deployment rollback. Link exact runbook and owner action to failed/recovery Inbox item.

Observability requirements: structured JSON (request/project/repo/job/attempt/turn/effect IDs; redacted output), health/readiness app+DB, reconciliation heartbeat, queue age, lease expiry, failure/retry rates, orphan resources, provider health/usage and budget, route error and latency, trace links across web/workflow/adapters. OpenTelemetry-compatible traces Phase 4; initial correlation IDs Phase 1. Proposed targets for controlled local test: no duplicate logical effects, SSE reconnect catches all committed events, queue start under configured polling/backoff when capacity/available providers; define numerical latency after Phase 0 measurement. Avoid false SLA promises during hosted outages. Backup daily+separate key, test restore and record age/checksum/RPO/RTO, disable workflow execution until recovered state reconciled.

## 15. Prioritisation, learning cadence and open decisions

Work one vertical slice at a time. For solo engineering with deliberate learning, this is a multi-month project; do not treat an agent-generated dashboard as completion. Estimate per epic after prototypes from observed personal pace; phase gates are more useful than invented dates. Optional rough planning bands (not commitments): Phase 0 = 1–3 focused weeks including approvals/provider availability; Phase 1 = 3–6; Phase 2 = 6–12+; Phase 3 = 4–8+; Phase 4 = 6–12+; Phase 5 = 4–10+. These assume part-time learning and may change materially; live provider cost/access and reliability are critical path. No subscription or spend implied.

**Backlog order for first ten working sessions (each can take more than one session):**
1. Write problem statement, original repository README and ADR-0001; explain boundaries.
2. Install pinned Bun/TS and build a minimal web workspace; demonstrate fresh install.
3. Launch local PostgreSQL; inspect schemas, transactions with psql; write a schema migration.
4. Implement pure project/event types and validation; author deterministic unit tests.
5. Implement append to one stream, expected version, duplicate key test.
6. Build projection and rebuild experiment, race two appends, inspect SQL.
7. Add durable intent/outbox, fake effect, crash between intent and external receipt.
8. Build simple page displaying projects and creating one task through typed intent; verify a restart.
9. Build fake ACP agent/runner experiment in disposable environment; trace messages and cancellation.
10. Document security/cost and plan approved live Render/GitHub/provider experiments; review Phase 0 gate.

This specific sequence is a learning prototype, not evidence that Phase 1 is complete; consolidate only validated original components.

### 15.1 First executable local milestone (P0-01 to P0-03)

| Ticket ID | Deliverable | Acceptance before next ticket |
|---|---|---|
| F0-001 | Fresh local Git repository, original README, .gitignore, docs/adr and ADR-0001; no upstream history | Owner explains Forge goal, non-goals and boundaries; repository has original initial commit |
| F0-002 | Minimal pinned Bun/TypeScript workspace and web app skeleton | Clean checkout installs reproducibly, typechecks and runs; single smoke test passes |
| F0-003 | Local disposable PostgreSQL Compose config and first hand-authored Drizzle migration | Create/query a test table, apply migration twice safely via migration runner, restart without losing fixture |
| F0-004 | Pure project event schemas and reducer with fake clock | Valid create/update events pass; malformed event/invalid transition fails; deterministic replay |
| F0-005 | Append, expected stream version, idempotency and projection transaction | Real Postgres concurrent append test rejects stale version; repeat request returns the same logical ID; projection is reproducible |
| F0-006 | Outbox + fake effect and reconnect cursor | Inject crash before/after fake effect, reconcile outcome, prove no duplicate logical action; SSE cursor reconnect without missing committed event |
| F0-007 | Evidence and review | Commit authored tests, architecture diagram/ADR and learning notes; owner explains transaction, idempotency and replay trade-offs; document unanswered questions |

Each ticket starts Planned. Do not generate the entire monorepo in one step; create adjacent packages when the first contract needs them. F0-006 may continue during P0-04 if the outbox experiment needs a separate milestone.

**Owner review checklist before real service provisioning (decisions intentionally remain open; not provisional permission):**
- Confirm the strict KES 1,000/month budget treatment (cash vs gross, existing subscriptions and credit expiry, currency and fees). Until ratified, no paid action; show both gross and net costs, never assume credits or existing subscriptions permit new spend.
- Confirm approved Render profile and any provider auth account(s); no purchase or credentials assumption.
- Confirm owner GitHub identity and intended disposable repository; no real repo/production mutation in Phase 0.
- Ratify operational defaults (concurrency, time/retry/retention, backup, production approvals, safe recovery and local runner scope).
- Approve original product design and first vertical slice; agree phase gates and blocked-provider policy.

## 16. Reference and provider evidence

- Architectural comparison only: [marshal-factory-v2 comparison revision](https://github.com/ski043/marshal-factory-v2/commit/641b310ada40535c1968960d925a7ab44d2f217a). Inspect referenced paths at this revision in P0-10; upstream implementation/test evidence is not Forge evidence.
- [Agent Client Protocol](https://agentclientprotocol.com/get-started/introduction) — protocol standard, verify each provider bridge/CLI and auth independently.
- [Render Workflows](https://render.com/docs/workflows), [Sandboxes](https://render.com/docs/sandboxes), [sandbox limits/pricing](https://render.com/docs/sandboxes-limits), [free resource constraints](https://render.com/docs/free), [cron](https://render.com/docs/cronjobs), [pricing](https://render.com/pricing) — provider constraints and cost model; use current official docs/quote for implementation.
- [GitHub pull request REST API](https://docs.github.com/en/rest/pulls/pulls), [required checks guidance](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks) — pin merge to exact head and enforce current repository protection.
- Official Better Auth, Drizzle, Zod, Next.js, Bun, Vercel, Slack, Linear and agent provider docs must be verified during their respective spikes/implementation; exact package versions and integration capabilities not asserted here.

**Definition of completion:** A new, original Forge implementation with a complete validated acceptance matrix, explicit exclusions and blockers, safe operational and budget controls, reproducible test evidence and documentation, and an owner who understands how the system behaves and how to debug and change it.

**Immediate next step:** Phase 0, P0-01. Start a fresh repository and ADRs, then build the event-store prototype. Do not provision paid infrastructure or write production code before relevant gates and approvals.

## Appendix A — Exact requirement-to-epic crosswalk

This is the definitive implementation allocation for the **212** parity-matrix criteria. A primary epic owns the first substantive implementation; follow-up gates qualify or extend it. Every row is initially Planned. The acceptance criterion is the corresponding AT- prefixed ID in the parity matrix, not the delivery of a screen or a fake-only test. For multi-phase criteria, verification requires all applicable stages; a later specific live or safety gate takes precedence over an earlier prototype.

| Requirement / test | Capability | Matrix phase | Primary epic | Follow-up / verification gate |
|---|---|---|---|---|
| FG-PLT-01 / AT-FG-PLT-01 | TypeScript | 0–1 | P1-01 | P0-02 spike; recurring CI |
| FG-PLT-02 / AT-FG-PLT-02 | Bun runtime and workspaces | 0–1 | P1-01 | P0-02 spike; recurring CI |
| FG-PLT-03 / AT-FG-PLT-03 | Next.js App Router | 0–1 | P1-01 | P0-02 spike; recurring CI |
| FG-PLT-04 / AT-FG-PLT-04 | React and Tailwind CSS | 0–1 | P1-01 | P0-02 spike; recurring CI |
| FG-PLT-05 / AT-FG-PLT-05 | Base UI / coss component approach | 0–1 | P1-01 | P0-02 spike; recurring CI |
| FG-PLT-06 / AT-FG-PLT-06 | Zod validation | 0–1 | P1-01 | P0-02 spike; recurring CI |
| FG-PLT-07 / AT-FG-PLT-07 | Better Auth | 1 | P1-03 | — |
| FG-PLT-08 / AT-FG-PLT-08 | PostgreSQL | 0–1 | P1-01 | P0-02 spike; recurring CI |
| FG-PLT-09 / AT-FG-PLT-09 | Drizzle ORM and migrations | 0–1 | P1-01 | P0-02 spike; recurring CI |
| FG-PLT-10 / AT-FG-PLT-10 | PostgreSQL event notifications and SSE | 2 | P2-02 | P0-03/04 prototypes |
| FG-PLT-11 / AT-FG-PLT-11 | Render Blueprint | 0–1 | P1-08 | Live deployment gated |
| FG-PLT-12 / AT-FG-PLT-12 | Render Workflows | 2 | P2-02 | P0-03/04 prototypes |
| FG-PLT-13 / AT-FG-PLT-13 | Render Cron reconciliation | 2 | P2-02 | P0-03/04 prototypes |
| FG-PLT-14 / AT-FG-PLT-14 | Test infrastructure and fakes | All | P1-01 | P0-02 spike; recurring CI |
| FG-AUTH-01 / AT-FG-AUTH-01 | GitHub OAuth | 1 | P1-03 | P0-09 prototype; P3-06 regression |
| FG-AUTH-02 / AT-FG-AUTH-02 | Passkeys | 1 | P1-03 | P0-09 prototype; P3-06 regression |
| FG-AUTH-03 / AT-FG-AUTH-03 | Designated owner binding | 1 | P1-03 | P0-09 prototype; P3-06 regression |
| FG-AUTH-04 / AT-FG-AUTH-04 | Session management | 1 | P1-03 | P0-09 prototype; P3-06 regression |
| FG-AUTH-05 / AT-FG-AUTH-05 | Member invitations | 1 | P1-03 | P0-09 prototype; P3-06 regression |
| FG-AUTH-06 / AT-FG-AUTH-06 | Owner/member roles | 1 | P1-03 | P0-09 prototype; P3-06 regression |
| FG-AUTH-07 / AT-FG-AUTH-07 | Member activity attribution | 1 | P1-03 | P0-09 prototype; P3-06 regression |
| FG-AUTH-08 / AT-FG-AUTH-08 | Sensitive-action auditing | 1 onward | P1-03 | P0-09 prototype; P3-06 regression |
| FG-TASK-01 / AT-FG-TASK-01 | Job board | 2 (task board in 1) | P2-01 | P1 task board/intake base |
| FG-TASK-02 / AT-FG-TASK-02 | Project entity | 1 | P1-04 | — |
| FG-TASK-03 / AT-FG-TASK-03 | Repository-to-project association | 1 | P1-04 | — |
| FG-TASK-04 / AT-FG-TASK-04 | Task/backlog entity | 1 | P1-04 | — |
| FG-TASK-05 / AT-FG-TASK-05 | Kanban task board | 1 | P1-04 | — |
| FG-TASK-06 / AT-FG-TASK-06 | Task priorities and labels | 1 | P1-04 | — |
| FG-TASK-07 / AT-FG-TASK-07 | Task dependencies | 1 | P1-04 | — |
| FG-TASK-08 / AT-FG-TASK-08 | Milestones | 1 | P1-04 | — |
| FG-TASK-09 / AT-FG-TASK-09 | Personal human tasks | 1 | P1-04 | — |
| FG-TASK-10 / AT-FG-TASK-10 | Convert a task into an agent job | 1–2 | P2-01 | P1 task board/intake base |
| FG-TASK-11 / AT-FG-TASK-11 | Multiple attempts per task | 2 | P2-01 | P1 task board/intake base |
| FG-TASK-12 / AT-FG-TASK-12 | Cross-repository project planning | 1–5 | P1-04 | P2-01 cross-repo jobs; P4-03/P5-02 intelligence |
| FG-ACP-01 / AT-FG-ACP-01 | Agent Client Protocol | 2 | P2-04 | P0-06 prototype; P2-09 live |
| FG-ACP-02 / AT-FG-ACP-02 | Claude Code | 2 | P2-05 | P0-06 qualification; P2-09 live |
| FG-ACP-03 / AT-FG-ACP-03 | Codex | 2 | P2-05 | P0-06 qualification; P2-09 live |
| FG-ACP-04 / AT-FG-ACP-04 | Cursor | 2 | P2-05 | P0-06 qualification; P2-09 live |
| FG-ACP-05 / AT-FG-ACP-05 | Grok Build | 2 | P2-05 | P0-06 qualification; P2-09 live |
| FG-ACP-06 / AT-FG-ACP-06 | API-key authentication | 2 | P2-05 | P0-06 qualification; P2-09 live |
| FG-ACP-07 / AT-FG-ACP-07 | Subscription login | 2 | P2-05 | P0-06 qualification; P2-09 live |
| FG-ACP-08 / AT-FG-ACP-08 | Model selection | 2 | P2-05 | P0-06 qualification; P2-09 live |
| FG-ACP-09 / AT-FG-ACP-09 | Global/repository/job overrides | 2 | P2-05 | P0-06 qualification; P2-09 live |
| FG-ACP-10 / AT-FG-ACP-10 | Provider usage reporting | 2 | P2-05 | P0-06 qualification; P2-09 live |
| FG-ACP-11 / AT-FG-ACP-11 | Agent fallback recommendation | 2 (manual), 5 (advanced) | P2-05 | P5-01 advanced recommendation |
| FG-ACP-12 / AT-FG-ACP-12 | Same-session continuity | 2 | P2-04 | P0-06 prototype; P2-09 live |
| FG-ACP-13 / AT-FG-ACP-13 | Factory reporting interface | 2 | P2-04 | P0-06 prototype; P2-09 live |
| FG-ACP-14 / AT-FG-ACP-14 | Autonomous backlog selection | 5 | P5-01 | — |
| FG-JOB-01 / AT-FG-JOB-01 | Job state machine | 2 | P2-01 | — |
| FG-JOB-02 / AT-FG-JOB-02 | Attempts and retries | 2 | P2-01 | — |
| FG-JOB-03 / AT-FG-JOB-03 | Turn lifecycle | 2 | P2-01 | — |
| FG-JOB-04 / AT-FG-JOB-04 | Append-only event store | 0–1 | P1-02 | P0-03 prototype |
| FG-JOB-05 / AT-FG-JOB-05 | Rebuildable projections | 0–1 | P1-02 | P0-03 prototype |
| FG-JOB-06 / AT-FG-JOB-06 | Idempotent workflow tasks | 2 | P2-02 | P0-04 prototype; P3-06 fault qualification |
| FG-JOB-07 / AT-FG-JOB-07 | Crash recovery | 2 | P2-02 | P0-04 prototype; P3-06 fault qualification |
| FG-JOB-08 / AT-FG-JOB-08 | Webhook deduplication | 2–3 | P2-02 | P0-04 prototype; P3-06 fault qualification |
| FG-JOB-09 / AT-FG-JOB-09 | Reconciliation | 2 | P2-02 | P0-04 prototype; P3-06 fault qualification |
| FG-JOB-10 / AT-FG-JOB-10 | Sandbox cleanup | 2 | P2-02 | P0-04 prototype; P3-06 fault qualification |
| FG-JOB-11 / AT-FG-JOB-11 | Failed-job history | 2 | P2-02 | P0-04 prototype; P3-06 fault qualification |
| FG-JOB-12 / AT-FG-JOB-12 | Job activity timeline | 2 | P2-02 | P0-04 prototype; P3-06 fault qualification |
| FG-RUN-01 / AT-FG-RUN-01 | Render Sandboxes | 2 | P2-03 | P0-05 qualification; P2-09 live |
| FG-RUN-02 / AT-FG-RUN-02 | One sandbox per attempt | 2 | P2-03 | P0-05 qualification; P2-09 live |
| FG-RUN-03 / AT-FG-RUN-03 | Base snapshots | 2 | P2-03 | P0-05 qualification; P2-09 live |
| FG-RUN-04 / AT-FG-RUN-04 | Per-repository warm snapshots | 2 | P2-03 | P0-05 qualification; P2-09 live |
| FG-RUN-05 / AT-FG-RUN-05 | Network allowlists | 2 | P2-03 | P0-05 qualification; P2-09 live |
| FG-RUN-06 / AT-FG-RUN-06 | Suspend while waiting | 2 | P2-03 | P0-05 qualification; P2-09 live |
| FG-RUN-07 / AT-FG-RUN-07 | Failed sandbox retention | 2 | P2-03 | P0-05 qualification; P2-09 live |
| FG-RUN-08 / AT-FG-RUN-08 | `.factory/setup.json` | 2 | P2-03 | P0-05 qualification; P2-09 live |
| FG-RUN-09 / AT-FG-RUN-09 | Automated recipe creation | 2 | P2-03 | P0-05 qualification; P2-09 live |
| FG-RUN-10 / AT-FG-RUN-10 | Recipe-triggered snapshot refresh | 2 | P2-03 | P0-05 qualification; P2-09 live |
| FG-RUN-11 / AT-FG-RUN-11 | Existing GitHub repo import | 1 | P1-05 | P0-07 prototype |
| FG-RUN-12 / AT-FG-RUN-12 | Cross-repository project context | 4 | P4-03 | — |
| FG-RUN-13 / AT-FG-RUN-13 | Local Forge Runner | 5 | P5-03 | — |
| FG-CTRL-01 / AT-FG-CTRL-01 | Agent questions | 2 | P2-06 | P2-09 live |
| FG-CTRL-02 / AT-FG-CTRL-02 | Answer and resume | 2 | P2-06 | P2-09 live |
| FG-CTRL-03 / AT-FG-CTRL-03 | Steer an active turn | 2 | P2-06 | P2-09 live |
| FG-CTRL-04 / AT-FG-CTRL-04 | Interrupt | 2 | P2-06 | P2-09 live |
| FG-CTRL-05 / AT-FG-CTRL-05 | Take over | 2 | P2-06 | P2-09 live |
| FG-CTRL-06 / AT-FG-CTRL-06 | Hand back | 2 | P2-06 | P2-09 live |
| FG-CTRL-07 / AT-FG-CTRL-07 | Diff review | 2 | P2-06 | P2-09 live |
| FG-CTRL-08 / AT-FG-CTRL-08 | File browser | 2 | P2-06 | P2-09 live |
| FG-CTRL-09 / AT-FG-CTRL-09 | Restricted command box | 3 | P3-05 | — |
| FG-CTRL-10 / AT-FG-CTRL-10 | Request changes | 3 | P3-01 | — |
| FG-CTRL-11 / AT-FG-CTRL-11 | GitHub PR creation | 2 | P2-07 | P0-07 prototype; P2-09 live |
| FG-CTRL-12 / AT-FG-CTRL-12 | CI-fix loop | 3 | P3-01 | — |
| FG-CTRL-13 / AT-FG-CTRL-13 | Conflict loop | 3 | P3-01 | — |
| FG-CTRL-14 / AT-FG-CTRL-14 | Retry on new attempt branch | 2 | P2-06 | P2-09 live |
| FG-CTRL-15 / AT-FG-CTRL-15 | Merge confidence assessment | 3 | P3-03 | P2-07 draft safety; P3-06 regression |
| FG-CTRL-16 / AT-FG-CTRL-16 | Automatic merge | 3 | P3-03 | P2-07 draft safety; P3-06 regression |
| FG-CTRL-17 / AT-FG-CTRL-17 | Post-merge revert | 3 | P3-04 | — |
| FG-CTRL-18 / AT-FG-CTRL-18 | Human approval of high-risk changes | 2 (draft safety), 3 (merge) | P3-03 | P2-07 draft safety; P3-06 regression |
| FG-SRC-01 / AT-FG-SRC-01 | Dashboard intake | 2 | P2-07 | P1 intake base; P3-05 full Issues integration |
| FG-SRC-02 / AT-FG-SRC-02 | GitHub issue intake | 2–3 | P2-07 | P1 intake base; P3-05 full Issues integration |
| FG-SRC-03 / AT-FG-SRC-03 | Linear integration | 3 | P3-05 | — |
| FG-SRC-04 / AT-FG-SRC-04 | Slack commands and shortcuts | 3 | P3-05 | — |
| FG-SRC-05 / AT-FG-SRC-05 | Slack interactive controls | 3 | P3-05 | — |
| FG-SRC-06 / AT-FG-SRC-06 | In-app Inbox | 2 | P2-06 | — |
| FG-SRC-07 / AT-FG-SRC-07 | Activity history | 1–2 | P1-07 | P2 live history |
| FG-SRC-08 / AT-FG-SRC-08 | Browser notifications | 3 | P3-05 | — |
| FG-SRC-09 / AT-FG-SRC-09 | Email notifications | 5 (optional) | P5-04 | — |
| FG-SRC-10 / AT-FG-SRC-10 | Forge task intake | 1–2 | P2-07 | P1 intake base; P3-05 full Issues integration |
| FG-COST-01 / AT-FG-COST-01 | Per-job cost visibility | 2 | P2-08 | P2-09 live |
| FG-COST-02 / AT-FG-COST-02 | Provider usage capture | 2 | P2-08 | P2-09 live |
| FG-COST-03 / AT-FG-COST-03 | Spend history | 2 | P2-08 | P2-09 live |
| FG-COST-04 / AT-FG-COST-04 | Monthly budget | 1 | P1-06 | P2-08 enforce at dispatch |
| FG-COST-05 / AT-FG-COST-05 | Per-project budgets | 1 | P1-06 | P2-08 enforce at dispatch |
| FG-COST-06 / AT-FG-COST-06 | Per-repository budgets | 1 | P1-06 | P2-08 enforce at dispatch |
| FG-COST-07 / AT-FG-COST-07 | Per-job limits | 1–2 | P1-06 | P2-08 enforce at dispatch |
| FG-COST-08 / AT-FG-COST-08 | Budget threshold alerts | 1–2 | P1-06 | P2-08 enforce at dispatch |
| FG-COST-09 / AT-FG-COST-09 | Pause new dispatch at ceiling | 1–2 | P1-06 | P2-08 enforce at dispatch |
| FG-COST-10 / AT-FG-COST-10 | Safe handling of active work at ceiling | 1–2 | P2-08 | P2-09 live |
| FG-COST-11 / AT-FG-COST-11 | Provider-switch cost approval | 2 | P2-08 | P2-09 live |
| FG-COST-12 / AT-FG-COST-12 | Hosting-cost attribution | 0–1 (fixed), 4 (detailed) | P1-06 | P0-08a/b forecast; P4-06 detailed hosting ledger |
| FG-QA-01 / AT-FG-QA-01 | Repository install/check recipe | 2 | P2-03 | — |
| FG-QA-02 / AT-FG-QA-02 | Build and test execution | 2 (basic), 3 (full gate) | P3-01 | P2-07 baseline checks; P3 full gates |
| FG-QA-03 / AT-FG-QA-03 | CI failure feedback to agent | 3 | P3-01 | P2-07 baseline checks; P3 full gates |
| FG-QA-04 / AT-FG-QA-04 | Automated screenshots | 3 | P3-02 | P3-01 integration |
| FG-QA-05 / AT-FG-QA-05 | Headless Chrome | 3 | P3-02 | P3-01 integration |
| FG-QA-06 / AT-FG-QA-06 | `agent-browser` | 3 | P3-02 | P3-01 integration |
| FG-QA-07 / AT-FG-QA-07 | Configured user journeys | 3 | P3-01 | P2-07 baseline checks; P3 full gates |
| FG-QA-08 / AT-FG-QA-08 | Functional regression gates | 3 | P3-01 | P2-07 baseline checks; P3 full gates |
| FG-QA-09 / AT-FG-QA-09 | Visual regression comparison | 3 | P3-02 | P3-01 integration |
| FG-QA-10 / AT-FG-QA-10 | Screenshot evidence on PR | 3 | P3-02 | P3-01 integration |
| FG-QA-11 / AT-FG-QA-11 | Test coverage trends | 4 | P4-05 | — |
| FG-QA-12 / AT-FG-QA-12 | Quality trend reporting | 4 | P4-05 | — |
| FG-DEP-01 / AT-FG-DEP-01 | Render deployment of Forge itself | 0–1 | P1-08 | P0-08 preflight; gated live deploy |
| FG-DEP-02 / AT-FG-DEP-02 | Render project deployments | 4 | P4-01 | — |
| FG-DEP-03 / AT-FG-DEP-03 | Vercel project deployment integration | 4 | P4-01 | — |
| FG-DEP-04 / AT-FG-DEP-04 | Deployment history per application | 4 | P4-01 | — |
| FG-DEP-05 / AT-FG-DEP-05 | Commit-to-deployment correlation | 4 | P4-01 | — |
| FG-DEP-06 / AT-FG-DEP-06 | Deployment logs and status | 4 | P4-01 | — |
| FG-DEP-07 / AT-FG-DEP-07 | Redeploy and promotion controls | 4 | P4-01 | — |
| FG-DEP-08 / AT-FG-DEP-08 | Rollback controls | 4 | P4-01 | — |
| FG-DEP-09 / AT-FG-DEP-09 | Development environment | 4 | P4-02 | — |
| FG-DEP-10 / AT-FG-DEP-10 | Staging environment | 4 | P4-02 | — |
| FG-DEP-11 / AT-FG-DEP-11 | Production environment | 4 | P4-02 | — |
| FG-DEP-12 / AT-FG-DEP-12 | Custom environments | 4 | P4-02 | — |
| FG-DEP-13 / AT-FG-DEP-13 | Environment-specific configuration | 4 | P4-02 | — |
| FG-DEP-14 / AT-FG-DEP-14 | Environment-specific secrets | 4 | P4-02 | — |
| FG-DEP-15 / AT-FG-DEP-15 | Drift detection | 4 | P4-02 | — |
| FG-DEP-16 / AT-FG-DEP-16 | Release promotion history | 4 | P4-02 | — |
| FG-IAC-01 / AT-FG-IAC-01 | Render Blueprint for Forge | 0–1 | P1-08 | P0-08 preflight; gated live deploy |
| FG-IAC-02 / AT-FG-IAC-02 | Dockerfile inspection | 4 | P4-02 | — |
| FG-IAC-03 / AT-FG-IAC-03 | Docker Compose inspection | 4 | P4-02 | — |
| FG-IAC-04 / AT-FG-IAC-04 | Project-level `render.yaml` management | 4 | P4-02 | — |
| FG-IAC-05 / AT-FG-IAC-05 | Vercel project configuration | 4 | P4-02 | — |
| FG-IAC-06 / AT-FG-IAC-06 | Pre-deploy validation | 4 | P4-02 | — |
| FG-IAC-07 / AT-FG-IAC-07 | Infrastructure change review | 4 | P4-02 | — |
| FG-IAC-08 / AT-FG-IAC-08 | Drift detection | 4 | P4-02 | — |
| FG-IAC-09 / AT-FG-IAC-09 | Infrastructure history | 4 | P4-02 | — |
| FG-IAC-10 / AT-FG-IAC-10 | Approval of production infrastructure changes | 4 | P4-02 | — |
| FG-KNOW-01 / AT-FG-KNOW-01 | Repository metadata | 1 | P1-05 | — |
| FG-KNOW-02 / AT-FG-KNOW-02 | Setup recipe context | 2 | P2-03 | — |
| FG-KNOW-03 / AT-FG-KNOW-03 | Agent instructions | 2 | P2-04 | — |
| FG-KNOW-04 / AT-FG-KNOW-04 | General repository indexing | 4 | P4-03 | P5-02 advanced retrieval |
| FG-KNOW-05 / AT-FG-KNOW-05 | Dependency and framework inventory | 4 | P4-03 | P5-02 advanced retrieval |
| FG-KNOW-06 / AT-FG-KNOW-06 | Architecture mapping | 4 | P4-03 | P5-02 advanced retrieval |
| FG-KNOW-07 / AT-FG-KNOW-07 | Technical debt analysis | 4 | P4-03 | P5-02 advanced retrieval |
| FG-KNOW-08 / AT-FG-KNOW-08 | Cross-repository search | 4 | P4-03 | P5-02 advanced retrieval |
| FG-KNOW-09 / AT-FG-KNOW-09 | Incremental indexing | 4 | P4-03 | P5-02 advanced retrieval |
| FG-KNOW-10 / AT-FG-KNOW-10 | Searchable Knowledge Centre | 4 | P4-04 | P0 engineering ADRs/runbooks; P4-06 evidence retention |
| FG-KNOW-11 / AT-FG-KNOW-11 | Learning Journal | 4 | P4-04 | P0 engineering ADRs/runbooks; P4-06 evidence retention |
| FG-KNOW-12 / AT-FG-KNOW-12 | Architecture Decision Records | 0 (engineering ADRs), 4 (product records) | P4-04 | P0 engineering ADRs/runbooks; P4-06 evidence retention |
| FG-KNOW-13 / AT-FG-KNOW-13 | Operational runbooks | 0–1 (operational), 4 (product records) | P4-04 | P0 engineering ADRs/runbooks; P4-06 evidence retention |
| FG-KNOW-14 / AT-FG-KNOW-14 | Evidence-linked explanations | 4 | P4-04 | P0 engineering ADRs/runbooks; P4-06 evidence retention |
| FG-OBS-01 / AT-FG-OBS-01 | Job event log | 0–1 | P1-07 | P2-08 live qualification; P4-05 deepen |
| FG-OBS-02 / AT-FG-OBS-02 | Per-service Render health | 1 (local), 2 (live) | P1-07 | P2-08 live qualification; P4-05 deepen |
| FG-OBS-03 / AT-FG-OBS-03 | Source webhook health | 1 (intake), 2–3 (live) | P1-07 | P2-08 live qualification; P4-05 deepen |
| FG-OBS-04 / AT-FG-OBS-04 | Provider connection health | 1 (connection model), 2 (live) | P1-07 | P2-08 live qualification; P4-05 deepen |
| FG-OBS-05 / AT-FG-OBS-05 | Sandbox quota and sweeper status | 2 | P2-03 | P2-02 reconciliation |
| FG-OBS-06 / AT-FG-OBS-06 | Structured operational logging | 1–4 | P1-07 | P2-08 live qualification; P4-05 deepen |
| FG-OBS-07 / AT-FG-OBS-07 | OpenTelemetry-compatible tracing | 4 | P4-05 | — |
| FG-OBS-08 / AT-FG-OBS-08 | Project-level health scorecard | 4 | P4-05 | — |
| FG-OBS-09 / AT-FG-OBS-09 | Needs Attention queue | 4 | P4-05 | — |
| FG-OBS-10 / AT-FG-OBS-10 | Pipeline Doctor | 4 | P4-05 | — |
| FG-OBS-11 / AT-FG-OBS-11 | Uptime monitoring | 4 | P4-05 | — |
| FG-OBS-12 / AT-FG-OBS-12 | Deployment correlation | 4 | P4-05 | — |
| FG-OBS-13 / AT-FG-OBS-13 | Change lead time | 4 | P4-05 | — |
| FG-OBS-14 / AT-FG-OBS-14 | Deployment frequency | 4 | P4-05 | — |
| FG-OBS-15 / AT-FG-OBS-15 | Failed deployment recovery time | 4 | P4-05 | — |
| FG-OBS-16 / AT-FG-OBS-16 | Change failure rate | 4 | P4-05 | — |
| FG-OBS-17 / AT-FG-OBS-17 | Deployment rework rate | 4 | P4-05 | — |
| FG-OBS-18 / AT-FG-OBS-18 | Unknown-data handling | 4 | P4-05 | — |
| FG-SEC-01 / AT-FG-SEC-01 | Encrypted provider credentials | 1–2 | P1-06 | P0-09 prototype; P2-08 base enforcement; P4-06 extend |
| FG-SEC-02 / AT-FG-SEC-02 | Repository secrets | 2 | P2-08 | P1-05 isolation design; P3-06 adversarial tests |
| FG-SEC-03 / AT-FG-SEC-03 | GitHub App credential isolation | 1–2 | P2-08 | P1-05 isolation design; P3-06 adversarial tests |
| FG-SEC-04 / AT-FG-SEC-04 | Secret redaction | 2–3 | P2-08 | P1-05 isolation design; P3-06 adversarial tests |
| FG-SEC-05 / AT-FG-SEC-05 | Environment-scoped secrets | 4 | P4-02 | P4-06 rotation/revocation |
| FG-SEC-06 / AT-FG-SEC-06 | Render and Vercel credentials | 4 | P4-02 | P4-06 rotation/revocation |
| FG-SEC-07 / AT-FG-SEC-07 | Secret rotation and revocation | 1–2 (base), 4 (environment) | P1-06 | P0-09 prototype; P2-08 base enforcement; P4-06 extend |
| FG-SEC-08 / AT-FG-SEC-08 | Secret access auditing | 1–2 (base), 4 (environment) | P1-06 | P0-09 prototype; P2-08 base enforcement; P4-06 extend |
| FG-SEC-09 / AT-FG-SEC-09 | Encryption key backup | 0–1 | P1-06 | P0-09 prototype; P2-08 base enforcement; P4-06 extend |
| FG-SEC-10 / AT-FG-SEC-10 | Automated database backups | 0–1 | P1-06 | P0-09 prototype; P2-08 base enforcement; P4-06 extend |
| FG-SEC-11 / AT-FG-SEC-11 | Off-platform backup strategy | 0–1 | P1-06 | P0-09 prototype; P2-08 base enforcement; P4-06 extend |
| FG-SEC-12 / AT-FG-SEC-12 | Restore testing | 0–1 | P1-06 | P0-09 prototype; P2-08 base enforcement; P4-06 extend |
| FG-SEC-13 / AT-FG-SEC-13 | Disaster-recovery runbooks | 0–1 | P1-06 | P0-09 prototype; P2-08 base enforcement; P4-06 extend |
| FG-EX-01 / AT-FG-EX-01 | Fresh repository and learning workflow | 0 | P0-01 | — |
| FG-EX-02 / AT-FG-EX-02 | Provider capability and cost spikes | 0 | P0-08a | P0-04..07 live blocked/verified; P0-08b reconciliation |
| FG-EX-03 / AT-FG-EX-03 | Manual project plans and milestones | 1 | P1-04 | P4-04 advisory planning/knowledge |
| FG-EX-04 / AT-FG-EX-04 | AI planning | 4–5 | P4-04 | P5-02 advanced advisory |
| FG-EX-05 / AT-FG-EX-05 | Rule-based delegation | 5 | P5-01 | — |
| FG-EX-06 / AT-FG-EX-06 | Project templates | 5 | P5-02 | — |
| FG-EX-07 / AT-FG-EX-07 | AI-assisted scaffolding | 5 | P5-02 | — |
| FG-EX-08 / AT-FG-EX-08 | Dashboard widgets and search | 1–4 | P1-07 | P4-06 widgets/search; P5-05 final accessibility |
| FG-EX-09 / AT-FG-EX-09 | Accessible responsive design and shortcuts | 1–5 | P1-07 | P4-06 widgets/search; P5-05 final accessibility |
| FG-EX-10 / AT-FG-EX-10 | Deployment read-only metadata | 1 | P1-07 | P4-06 widgets/search; P5-05 final accessibility |
| FG-EX-11 / AT-FG-EX-11 | Advanced deployment automation and recovery | 5 | P5-04 | — |
| FG-EX-12 / AT-FG-EX-12 | Durable evidence and retention | 1–4 | P1-08 | P2 history; P4-06 final retention |
| FG-EX-13 / AT-FG-EX-13 | Owner account recovery | 0–1 | P1-03 | P0-09 recovery spike |
| FG-EX-14 / AT-FG-EX-14 | Safe default configuration | 1–3 | P1-06 | P2-08 dispatch safeguards; P3-03 merge approval |
| FG-EX-15 / AT-FG-EX-15 | Reviewable risks, blockers, next actions | 1–4 | P1-04 | P4-04 advisory planning/knowledge |
| FG-EX-16 / AT-FG-EX-16 | Advanced diagnostics | 5 | P5-04 | — |

All acceptance evidence is versioned against the Forge commit and recorded in the verification ledger. P5-05 reviews the complete set; no implicit waiver of blocked requirements.
