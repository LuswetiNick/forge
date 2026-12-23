# Forge — Technical Requirements Document

**Version:** 1.1 · 23 December 2026  
**Status:** Final reviewed technical requirements baseline for Phase 0. Implementation, prototype and provider qualification remain pending.  
**Product:** Original, single-owner, self-hosted software factory.  
**Normative companions:** Forge PRD v1.0; Engineering Implementation Plan v1.1; Reference Feature and Architecture Parity Matrix v1.0.  
**Design companions:** App Flow Document v1.1; Database Schema Design v1.1.

## 1. Purpose and interpretation

The PRD establishes what Forge does. In case of conflict, PRD v1.0 governs scope and non-negotiable safeguards, the matrix v1.0 governs acceptance and the implementation plan v1.1 governs sequencing. Companion specifications refine these contracts; changes to scope, spending or trust boundaries require an explicit owner decision. This TRD specifies the technical contracts, quality attributes and constraints an original implementation must satisfy. The app flow specifies user-visible interactions; the schema design specifies persistent relationships, invariants and facts; the implementation plan governs delivery order and epic dependencies. These documents describe a design to build and verify, not working software.

- **MUST**: required behaviour or hard constraint.
- **SHOULD**: preferred design; deviation needs a documented ADR and evidence.
- **MAY**: optional supported extension; never assumed available.
- **Planned**: requirement not yet implemented/verified; the 212 FG-* acceptance criteria remain canonical.
- The pinned reference repository is an architectural study only. Forge MUST have its own repo, source, UI, schemas, migrations, tests, infrastructure and documentation. No fork, port, copied assets or upstream tests as Forge proof.
- No external writes, paid experiments, credentials, production resources or automatic actions are authorised by this document.

## 2. Technical goals and scope

Forge MUST make task-to-job-to-attempt-to-turn execution explicit, reliable and explainable, with evidence-backed project intelligence and human control across repositories. It MUST support Claude Code, OpenAI Codex, Cursor and Grok Build within currently supported ACP-compatible capability and permitted authentication methods. An unavailable integration remains **Blocked**, not silently removed. Forge MUST be useful locally with fake providers before any live connection.

Product scope includes planning, project/task/repository management, agent execution, live timelines, GitHub App integration, Inbox, CI/browser verification, optional GitHub Issues/Linear/Slack intake, secrets, budgets, deployment/environment/IaC, repository retrieval and knowledge, DORA and health, automation, templates and local runner. It is not a multi-tenant service, arbitrary remote shell, replacement code host, unrestricted agent or deployment platform.

## 3. Technology requirements

| ID | Layer | Decision | Technical constraint / qualification |
|---|---|---|---|
| TR-STACK-01 | Language/runtime | TypeScript (strict), Bun, Bun workspaces | Pin supported compatible versions and lockfile through P0-02; no implicit any at domain boundaries |
| TR-STACK-02 | Application | Next.js App Router, React | Server-authorised read/intent routes; generated metadata never treated as authority |
| TR-STACK-03 | UI | Tailwind CSS, Base UI/coss component approach | Original visual identity; accessible primitives, responsive/dark/light |
| TR-STACK-04 | Contracts | Zod, shared typed schemas | Validate all untrusted API, event, recipe, webhook and driver input at runtime |
| TR-STACK-05 | Auth | Better Auth with GitHub OAuth and passkeys | Owner binding, secure session and recovery; validate exact plugin versions and generated tables P0-09/P1-03 |
| TR-STACK-06 | Persistence | PostgreSQL, Drizzle ORM/migrations | Pinned PostgreSQL major selected from actual deployment compatibility; migrations authored by Forge; real DB integration tests |
| TR-STACK-07 | Execution | ACP, provider adapters, Render Sandboxes | Verify each provider bridge/auth/capabilities; adapters hide SDK details; deny-by-default policy |
| TR-STACK-08 | Workflow | Render Workflows, scheduled reconciliation | Local deterministic substitute only for testing; prove retries and recovery; no paid provisioning by plan alone |
| TR-STACK-09 | Source control | GitHub App | Selected repositories, minimal permissions, separate read and controlled write paths |
| TR-STACK-10 | Live UI | PostgreSQL durable events + LISTEN/NOTIFY wake hints + SSE | Replay by safe committed cursor; polling fallback; no Redis by default |
| TR-STACK-11 | Verification | Bun tests, Docker PostgreSQL, Playwright, isolated headless Chrome and compatible agent-browser tooling | Original fakes, contract, security/chaos, gated live tests |
| TR-STACK-12 | Operations | Original Docker Compose, Render Blueprint; Render and Vercel adapters; OpenTelemetry-compatible traces | Local-first; approval for hosting profile and integration scope; no new mandatory paid service |

No exact package/SDK version is asserted here: use official current docs, compatibility experiments, dependency review and reproducible build outputs. Avoid replacing core technologies without evidence, explicit ADR and owner sign-off.

## 4. Architecture and component responsibilities

```mermaid
flowchart TD
  O[Owner] --> W[apps/web - owner UI and intent API]
  X[Signed source deliveries] --> W
  W --> DB[(PostgreSQL)]
  DB --> R[apps/workflows - dispatch and reactor]
  C[apps/reconcile - due work and health] --> DB
  C --> R
  R --> SB[Execution provider adapter]
  SB --> UN[Isolated sandbox - ACP driver and repository]
  UN --> R
  R --> GH[GitHub App controlled port]
  R --> DP[Deployment adapters]
  R --> RPT[Verified evidence and artefacts]
  DB --> W
```

| Component | Owns | MUST NOT |
|---|---|---|
| apps/web | Auth, SSR/UI, authorisation, validated intents, projection reads, SSE, signed webhook intake | Make direct privileged provider writes or unseal provider credentials for browser |
| apps/workflows | Execution reactor, outbox consumption, policy gates, leases, adapter calls, durable external effects | Treat agent output as approval, rely on in-process state as durable truth |
| apps/reconcile | Lease expiry, due work, missing events, state drift, sandbox cleanup, cost/health reconciliation | Bypass approval, retry unknown non-idempotent effects blindly |
| packages/core | Pure domain types, state transitions, policy, dependency logic, budgets | Import DB, network, env, browser or uncontrolled clock |
| packages/events | Versioned schemas, codec and event types | Persist secrets or use side effects in reducers |
| packages/db | Drizzle schema, migration, transactional store, primary records, projections, outbox, coordination | Expose raw secret records or allow writes from agent |
| packages/driver | Sandbox-side agent session/report protocol, restricted command/output | Import server DB/GitHub mutation/credential-management packages |
| packages/sandbox | Trusted server adapter for provider lifecycle, artifacts and checkpoints | Leak vendor SDK into core or expose public sandbox ports |
| packages/github | Read port and separate workflow-only write port | Place GitHub App private/write credentials inside sandbox |
| packages/sources | Normalize signed GitHub Issues, Linear, Slack and dashboard intents; gated write-back adapter | Trust arbitrary issue/comment text or identity without verified link |
| packages/testing | Fakes, controllable clock, fixtures and original contract/fault tests | Depend on paid services in standard CI |

**TR-ARCH-01** Dependency checks MUST enforce pure core, side-effect seams, web/read/intent separation and sandbox/server separation. Initialize only modules needed for each vertical slice; add domains as required, avoiding fake abstractions.

**TR-ARCH-02** Event log and primary relational records MUST have explicit ownership. All critical domain changes append immutable validated facts with actor/correlation; projections rebuild deterministically. Auth records, secret ciphertext, verified external receipts, ledger entries, lease/queue coordination and artifact bytes MUST be backed up separately and not discarded during replay.

**TR-ARCH-03** Design environment boundaries: local disposable Postgres + fake providers; approved remote validation against isolated test accounts/repos; production only after cost, security, backup and live readiness. No private credentials in test fixtures.

## 5. Domain and durable execution requirements

| ID | MUST | Acceptance evidence |
|---|---|---|
| TR-DOM-01 | Separate project/repository membership, task backlog, job execution, attempt and turn; preserve immutable dispatch input and actual resulting history | Multi-repo project; task has multiple repo-specific jobs; retry creates attempt instead of new task |
| TR-DOM-02 | Enforce task hierarchy and dependency DAG, human/agent intent, archive state, scoped repo membership and task completion policy; owner closure is default | Cyclic dependency or archived target rejects, failed job does not close human task |
| TR-DOM-03 | Resolve agent/model/auth and policy with job > repository > project > global precedence; immutable snapshot at dispatch; no silent provider switch | Table-driven precedence and stale policy tests |
| TR-DOM-04 | Explicit job stages, waiting reason, resumable stage, stop intent and terminal outcome; independent attempt/turn states | Invalid/stale transitions denied; users see distinct task and job states |
| TR-DOM-05 | One sandbox and deterministic branch per attempt; repeated workflow attaches same existing sandbox, destructive loss creates new attempt from safe checkpoint and discloses gaps | Lost create response and deleted sandbox scenarios |
| TR-DOM-06 | One current driver (agent or owner) with monotonically fenced lease; takeover waits for stop/fence/isolation confirmation, handback revalidates | Old process updates refused; automation paused while owner holds control |
| TR-DOM-07 | Answers, steering, interrupt, retry/repair and restricted commands bind current attempt/turn/question/lease and idempotency request | Answer twice or stale action returns prior result or 409; no uncontrolled shell |
| TR-DOM-08 | Record status/result/actual evidence; job PR handover and task completion distinct | Evidence tied to SHA and attempt; no fabricated pass |

### 5.1 Event protocol and transaction contract

**TR-EVT-01** An event envelope MUST have event ID, stream ID, per-stream version, commit-safe global cursor, event type and schema version, UTC timestamp, actor kind/stable ID, request ID, optional causation ID and bounded schema-validated payload. Never persist raw secrets. Actor may be owner, system, agent, verified external; only policy-approved actors may mutate.

**TR-EVT-02** Append transaction validates input and auth, checks unique idempotency receipt with payload fingerprint, locks required aggregate/scope rows in deterministic order, verifies stream version, writes facts + projections + outbox + budget reservation/receipt atomically, then commits. Same key/same fingerprint returns stored result; same key/different input rejects. Store one command receipt per intent, not a unique request ID across all facts of a multi-event command.

**TR-EVT-03** The cursor MUST be safe under concurrent transaction commit. Prototype transaction-held event clock row or equivalent ordered commit strategy; do not assume sequence allocation order equals commit order. Streams enforce unique stream version. Schema versioning MUST support additive evolution/upcasters and old driver compatibility. Reducers are pure and replay must not execute external side effects.

**TR-EVT-04** SSE obtains an authorised consistent snapshot and cursor barrier; live stream replays committed authorised display events strictly after the acknowledged cursor. Notifications are non-durable wake hints only; query committed events and poll fallback. Disconnect/restart/reconnect must recover every visible event without sensitive payload exposure. A new session may need fresh snapshot if old display event retention is exceeded.

### 5.2 Outbox/reconciliation contract

**TR-WF-01** Persist intent and deterministic external operation identity before provider call. Workflow start consumer claims due work with lease/generation, bounded attempts and next-run timestamp. Use transaction/fencing and a provider idempotency token when supported.

**TR-WF-02** Define outcome success (external ID + evidence), retryable, refused, unknown. Unknown after timeout or crash triggers observation by stable target/correlation; do not blindly repeat a provider mutation. Mark blocked and raise Inbox if identity/outcome cannot be reconciled. Database transactions cannot promise exactly-once calls at arbitrary external APIs; ensure logical idempotence or explicit uncertainty.

**TR-WF-03** Reconciliation recovers expired leases with a new fence, polls for missed deliveries, reconciles provider/PR/deploy state, checks waiting and due work, settles cost, safely sweeps orphaned sandboxes and expired artifacts; preserve active jobs. Bound batch size/interval/backoff and health heartbeats to avoid runaway cost.

**TR-WF-04** A stop request prevents all new turns/billable actions and fences writes. Confirm termination before claiming stopped; release unused reservation only after confirmed resource cessation and reconciliation or conservative retention of outstanding usage/invoice liability. Suspension alone is not termination; verify residual cost. If provider cannot confirm, quarantine and reconcile. Checkpoint-loss recovery must preserve truthful attempt history.

## 6. API, authentication and live UI

### 6.1 Command/read shape

Every protected route/server action verifies session + designated owner. Webhook intake verifies signed source and scoped installation. Owner-issued external commands additionally require a linked verified owner actor; machine-generated CI/deployment observations can be retained as provider facts without conferring command authority. Server constructs resource/identity and checks effective policy on each intent; no client-supplied policy claims, no hidden privileged direct provider method. Request DTOs use schemas and size/depth limits. Mutations return accepted intent and IDs; asynchronous provider effect remains Pending until verified.

| TR API group | Endpoint family (proposed) | Contract/guard |
|---|---|---|
| TR-API-01 | /api/auth/* | Better Auth OAuth/passkey; no registration/invites; origin/state/CSRF and session revocation |
| TR-API-02 | /api/projects, /repositories, /tasks, /milestones | Validated domain commands/read projections, archive/association/dependency checks |
| TR-API-03 | /api/tasks/:id/dispatch | Repo context + explicit execution config/policy + cost preflight + idempotency key; return accepted job or reason |
| TR-API-04 | /api/jobs/:id/{answer,steer,interrupt,takeover,handback,retry,stop} | Current exact target + driver/fence; durable control intent; stale conflict |
| TR-API-05 | /api/jobs/:id/{files,diff,artifacts,events,commands} | Authorised redacted read, safe paths, bounded SSE/output; command requires owner lease |
| TR-API-06 | /api/approvals/:id/{grant,deny} | Step-up as required; approval bound to repo/target/action/head/policy/fence/expiry; immutable receipt |
| TR-API-07 | /api/integrations/{github,linear,slack}/webhook | Verify raw body signature, replay timestamp where supported, unique delivery, owner/source routing; fast ACK after durable intake |
| TR-API-08 | /api/providers, /settings, /secrets | Metadata-only reads, credentials write-only, revoke/rotate/revalidate; no raw credential in GET/SSE |
| TR-API-09 | /api/deployments/:id/{redeploy,promote,rollback} | Intent only; target-specific approval, capability check, observe and reconcile |
| TR-API-10 | /api/search, /api/knowledge, /api/health | Auth scoped retrieval; minimal non-sensitive liveness for infrastructure; unknown metrics clearly marked |

Use shared typed response: request/correlation ID, status and data **or** typed error code/message/remediation; validation (400/422), unauthorised/forbidden (401/403), conflict or stale (409), rate/availability (429/503); HTTP detail chosen consistently in Phase 0. No raw stack trace, env, token or provider debug body. Retry only after explicit safe result, respecting idempotency. Pagination uses stable cursor/key order, not unbounded responses.

### 6.2 UI requirements

**TR-UI-01** Implement original responsive navigation, dark/light theme, keyboard/focus/labels/contrast, meaningful loading/empty/error/disabled/stale states. Dashboard must use actual data with last-observed freshness, not fake counters.

**TR-UI-02** Task board and job board MUST be separate. Job detail renders stage, wait reason, current driver, attempt/turn timeline, questions, diff/file/evidence, checks, PR, budget and available controls. Deep links and SSE restore state on refresh.

**TR-UI-03** Inbox dedupes questions, failures, stale approval, budget/secret/provider issues and recovery. Show proposed safe action, target, why blocked, cost and current status; no UI may imply execution success before observed result. The companion App Flow defines routes, action confirmations and exception handling.

## 7. Sandbox, ACP and verification requirements

| ID | MUST | Verification |
|---|---|---|
| TR-RUN-01 | Server-side execution adapter for provision, observe, bounded exec, safe artifact read/write, checkpoint, suspend/terminate, capability/limits | Fake contract then approved Render test |
| TR-RUN-02 | Isolated attempt with restricted user, no personal browser profile, host mount/socket, Forge DB, GitHub write token or Render administration credential | Secret canary, filesystem and network negatives |
| TR-RUN-03 | Outbound allowlist, no inbound/public port exposure; local-only browser test; no uncontrolled credential injection | Try blocked host/public exposure in synthetic fixture |
| TR-RUN-04 | Trusted setup clones exact base with temporary single-repo read token revoked before agent; approved versioned recipe, lockfiles and snapshot inputs | Change inputs invalidates key; cleaned snapshot has no tokens; deny unapproved secret/host |
| TR-RUN-05 | Bound CPU/memory/duration/output, retry and retention; clean and reconcile resources; checkpoint at durable boundaries | Timeout, suspension, loss, orphan tests and measured cost |
| TR-ACP-01 | ACP-compatible transport and version/capability negotiation; runtime-validate framed updates; sequenced attempt/turn/fence and report contract | Fake harness and each real provider qualification |
| TR-ACP-02 | Auth per provider supported API-key/permitted subscription modes; credential scope/revocation; report unsupported combination without workaround | Current documented/live capability grid with exact CLI version |
| TR-ACP-03 | Implement all four named providers with same baseline capability tests; expose differing model, usage, permission and session-resume support | Four independent approved isolated task-to-PR tests, or explicit Blocked |
| TR-ACP-04 | Agent requests stage/question/PR/check/evidence/usage only; workflow validates facts and policy. No agent authority to merge, allocate funds, grant secrets or perform remote write | Malformed, replayed, gapped, stale fence and injection scenarios |
| TR-QA-01 | Baseline checks before draft PR; Phase 3 independent clean exact-head build/test/lint/type/custom checks, required CI and review | Deliberate check failure blocks, repair at new SHA re-verifies |
| TR-QA-02 | Bounded CI/conflict/review feedback with sanitised logs and repair context; no force-push to main; retry exhausted waits or fails | Controlled test repo failure/conflict |
| TR-QA-03 | Headless browser/agent-browser in sandbox, loopback or approved test site with test accounts; deterministic journeys, screenshots and compare; no host profile | Browser journey failure/visual regression; retained evidence digest |
| TR-QA-04 | Evidence references include actual SHA, recipe, policy, command, exit code, assertion result, time and artifact hash. Redact before persist/upload; never claim pass from agent assertion alone | Redacted evidence and exact-head check provenance |

### 7.1 Adapter interface minimum

Use independent typed ports similar to the conceptual interfaces below; exact method names may be refined in an ADR, preserving semantics. Vendor types must not cross the core boundary.

```ts
type EffectResult<T> =
  | { kind: "succeeded"; value: T; observedAt: string }
  | { kind: "retryable"; reason: string; retryAfterMs?: number }
  | { kind: "refused"; reason: string }
  | { kind: "unknown"; operationId: string; reason: string };

interface ExecutionPort {
  capabilities(): Promise<ExecutionCapabilities>;
  create(spec: SandboxSpec, operationId: string): Promise<EffectResult<SandboxRef>>;
  observe(ref: SandboxRef): Promise<ExecutionState>;
  execute(ref: SandboxRef, command: RestrictedCommand): AsyncIterable<Output>;
  checkpoint(ref: SandboxRef, operationId: string): Promise<EffectResult<CheckpointRef>>;
  suspend(ref: SandboxRef, operationId: string): Promise<EffectResult<void>>;
  terminate(ref: SandboxRef, operationId: string): Promise<EffectResult<void>>;
}

interface HarnessPort {
  capabilities(): Promise<HarnessCapabilities>;
  validateConnection(ref: SecretRef, mode: AuthMode): Promise<ConnectionStatus>;
  start(input: TurnInput): AsyncIterable<AgentUpdate>;
  resume(input: ResumeInput): AsyncIterable<AgentUpdate>;
  cancel(turnId: string): Promise<CancelStatus>;
}
```

Trusted repository recipe contract covers runtime, setup/build/lint/typecheck/test, secret names, egress and warm-snapshot invalidation (recipe, base image/toolchain, lockfile, setup-input digests); onboarding recipe changes use reviewed PRs.

GitHub write port: ensure branch, ensure draft PR, merge exact approved head, revert owned merge, observe outcome. Source adapters: verify, normalise, dedupe, map identity, authorised write-back. Deployment port: capabilities, observe, redacted log handle, approved action and reconciliation. Credential ref is opaque; trusted workflow owns release policy. A local runner implements same execution contract only after Phase 5 host-isolation qualification.

## 8. Security and external mutation requirements

| ID | MUST | Negative acceptance |
|---|---|---|
| TR-SEC-01 | Bind one owner to immutable GitHub account ID; passkeys only safely enrolled after authentication; enforce recovery, rate and session revocation | Other user denied; no public registration or invites; lost factor does not expose bypass |
| TR-SEC-02 | Verify external signatures, timestamp/replay where supported and exact connected account/installation; map verified owner | False signature, replay, foreign actor and unconnected source fail |
| TR-SEC-03 | Separate DB identities for web/read-intent/workflow/migration/backup as feasible; secrets unsealed only in trusted service; isolate sandbox | Browser and sandbox attempt DB/write-token access denied |
| TR-SEC-04 | AEAD secret sealing with separate key, key ID/version, scoped associated data, rotation/revocation, metadata-only access audit (successful and denied) and redaction | Tampered ciphertext refused; log/PR/snapshot canary absent; revoked secret no new resolution |
| TR-SEC-05 | Treat agent output, repository code, issue content and dependency scripts as untrusted; policy not derived from instructions | Injection cannot grant authority/elevate/network bypass |
| TR-SEC-06 | Approvals bind exact action, repo/target, head/commit, environment, policy revision, expiry and where relevant driver fence. Re-observe all checks at execution; deny unknown | Head/policy/expiry change blocks stale approval |
| TR-SEC-07 | Manual merge/dispatch/deploy and concurrency one by default; branch protection never bypassed; trial mode records what would happen; production/sensitive actions need owner approval | Fresh install refuses autonomous/production changes |
| TR-SEC-08 | Detect production auto-deploy coupling before merge; exact-head required checks/reviews and conflict-free. Exact owned merge recovery only within approved scope; failure Inbox | Ambiguous external effect or prod risk without approval denied |
| TR-SEC-09 | No raw secret value in event, API, telemetry, artifact, screenshot, prompt or snapshot; narrow credentials when possible and document residual exposure of untrusted process | Inspect redacted logs/DB snapshots and rotate test secret |
| TR-SEC-10 | Backup DB journal/primary records and encrypted artifact dependencies; key protected separately, test restore before production; reconcile external state before enabling effects | Clean isolated restore, decrypt test record, replay equality, no duplicate effects |
| TR-SEC-11 | Later local runner uses authenticated outbound lease, rootless/least privilege isolated container, no privileged daemon socket/host mount, scoped creds and resource/time/egress controls | Offline/lease expiry, host escape and credential negative tests |

Threat model in P0-09 covers owner compromise/recovery, untrusted code and prompts, supply chain, replay, privilege escalation, remote mutation races, spend runaway, data loss and local host escape. Redaction alone is insufficient isolation.

## 9. Cost, resource and operational requirements

**TR-COST-01** Global ceiling KES 1,000/month. Start concurrency one active executing job (global and repo). All scopes (global/project/repository/job) must be checked atomically; no double counting one liability globally. Represent money without JavaScript floats, record original currency, exact rate source/as-of, price version and gross/credited/net values. Fixed commitments, settled charges and outstanding reservations are shown separately. Unknown exposure is never zero.

**TR-COST-02** Phase 0 preflight P0-08a obtains actual quoted topology, credit expiry, entitlements, FX/fees and upper estimate before any paid trial; explicit owner approval covers target, cap and expiration. P0-08b reconciles authorised trial usage. Until budget basis and remote access are ratified, paid dispatch remains disabled. Render managed default per PRD, local development and fake CI independent of any cloud plan.

**TR-COST-03** Atomic admitted intent + reservation + capacity claim (when starting execution) prevents concurrent overspending or over capacity. A capacity-waiting queued intent may hold a conservative reservation or remain explicitly unreserved and blocked from execution; the worker must reserve and claim capacity atomically before any billable effect. Enforce reservation at provider call boundaries; estimate stale/unknown blocks unless approved bounded exception within owner policy. Settlement receipt dedupe, historical rates preserved; reconcile delayed invoices and distinguish credit from subscription allowance. Reserve cross-month exposure or pause/reauthorise.

**TR-COST-04** Alert configurable threshold once per scope/period/band, pause new work at ceiling; checkpoint/pause at safe boundaries, explicit extension approval, emergency cancel for runaway expense. Never guarantee an external provider invoice cap from local admission alone; use provider-side caps where supported and actual receipts.

**TR-OPS-01** Base logs structured JSON with correlation/project/job/attempt/turn/effect IDs and redaction. Health/readiness includes PostgreSQL, queue lag, leases, webhook health, provider freshness, quota and orphan sweeps; unknown/disconnected explicitly labelled. Phase 4 trace propagation with OpenTelemetry-compatible spans; no secret tags or prompts by default.

**TR-OPS-02** Backups encrypted DB and durable artifact metadata/bytes, independent key custody, restore and verify projections/primary records; daily backup, monthly drill, RPO ≤24h and RTO ≤4h are proposed initial targets; point-in-time recovery is required where supported. Measure and ratify these targets in P0-09. Production release blocked if actual backup/recovery is not demonstrated.

**TR-OPS-03** Render Blueprint authored original; deployment from reviewed commit, least-privilege credentials, migrations tested, health/readiness, rollback compatibility, backups before risky migrations. No live deployment before owner-approved affordable topology.

## 10. Engineering command centre and automation

| ID | MUST | Evidence |
|---|---|---|
| TR-DEP-01 | Render + Vercel capability-aware connections; read history, logs, status, exact commit, preview/environment; poll reconcile | Approved test targets, provider receipts and dedupe |
| TR-DEP-02 | Development/staging/prod/custom environments, target mapping, desired/observed config, scope secrets, promotion history; supported redeploy/rollback only by pinned approval | Stale approval refuses; environment mismatch refused; verified target |
| TR-IAC-01 | Inspect versioned Dockerfile/Compose/Render Blueprint/Vercel config, report validation/drift/diff; no execution on control plane | Known invalid file, diff provenance and unknown read |
| TR-KNOW-01 | Commit/path/hash-pinned index with exclusions (sensitive, binary, oversized, ignored); full-text search initially; incremental event and schedule reconciliation | Missing/deleted files handled; no unrelated repo |
| TR-KNOW-02 | Advisory plans, brief/milestones/subtasks/deps, architecture/risk hypotheses, owner-reviewed conversion; no authority/spend | Invalid proposal refused, no auto-dispatch |
| TR-KNOW-03 | Searchable editable learning notes, knowledge, ADRs/runbooks and evidence refs; artifact TTL independent of durable evidence summary | Evidence survives prune, labels unavailable raw content |
| TR-OBS-01 | DORA five measures with window, version, exact deploy/commit/env attribution, incident/rework relation, unknown/coverage; no fabricated healthy scores | Known fixtures and absent/zero denominator |
| TR-OBS-02 | Project health evidence from CI/deploy/uptime, Needs Attention, Pipeline Doctor with actual failure excerpts and owner-reviewed repair action | Diagnosis evidence and missing data labelled |
| TR-AUTO-01 | Explicit delegation rules, manual and trial before autonomous, dependency/archival/permissions/budget/concurrency hard guard, pause/emergency stop and reasons | Dry-run and matching eligible task; blocked no dispatch |
| TR-AUTO-02 | Original reusable/custom web/API/full-stack/infra templates and advisory AI scaffold, preview/diff then owner review, verified build | No silent overwrite; intentional project content only |
| TR-AUTO-03 | Local runner Phase 5 same execution contract, authorised identity/lease, sandbox isolation, offline status, bounded fallback | Live negative and reconnect recovery |

DORA semantics follow Implementation Plan §12: change lead time (identifiable commit → successful production deployment); deployment frequency; failed deployment recovery time for resolved failures; change failure rate; deployment rework rate. Ratify attribution, eligibility and windows. Unknown/missing reported, not interpreted as zero.

## 11. Non-functional targets and testing

| Dimension | Baseline acceptance | Qualification |
|---|---|---|
| Reliability | No duplicate durable jobs/commands or logical remote effects; explicitly unknown when external outcome unverifiable | Race, crash, lost response and reconciler tests |
| Recoverability | Durable checkpoint bounds work loss; daily encrypted backup and measured RPO/RTO | P0-09 restore, repeat before production |
| Consistency | Expected-version atomic event/projection/outbox/reservation; replay matches canonical domain state | Real PostgreSQL integration and rebuild |
| Performance | Paginated/filterable lists; bounded log/API payload; background heavy scan; SSE reconnect without gaps | Benchmark local fixture, then agree measured latency/scale targets (no unsupported SLA) |
| Security | Least privilege, owner-only, stale approvals fail, no sandbox master credentials | Automated negatives and live isolation gate |
| Accessibility | Keyboard/focus/labels, contrast, reduced motion and responsive dark/light | Playwright functional + accessibility review |
| Maintainability | Pure domain, strict TS, tests and ADRs at each boundary; pinned compatible dependency | CI frozen install/typecheck/lint/build/test; original code explained |
| Cost | No unapproved paid commitment; exact/estimated/unknown clearly separated | Atomic reservation and actual approved receipts |

Test pyramid: pure domain unit/property tests; real PostgreSQL concurrency/migrations; adapter contract fixtures; UI integration/E2E; adversarial secret/permission tests; fault injection; owner-approved live provider acceptance; restore drill. The canonical acceptance IDs are AT-FG-* matrix rows; FG-* are requirement IDs. Record test implementation path, commit, environment mode (fake/local/live), timestamp, result/logs, reviewer and blocker. Do not count mock tests as live qualification. Phase 0A local readiness and Phase 0B remote qualification are separate; 1–5 gates remain in PRD and plan.

## 12. Traceability and change control

| FG family | Technical section | App flow area / database design area |
|---|---|---|
| FG-PLT, FG-AUTH | §§3–4, 6, 8 | Onboarding/settings; owner/identity |
| FG-TASK | §5 | Projects/board/dispatch; projects/tasks |
| FG-ACP, FG-JOB, FG-RUN | §§5, 7 | Job/attempt/turn; execution and journal |
| FG-CTRL, FG-SRC | §§5–8 | Control/Inbox/intake/PR; workflow/receipts |
| FG-COST | §9 | Budget/settings/dispatch; ledger |
| FG-QA | §7 | Verification/PR; evidence |
| FG-DEP, FG-IAC | §§8, 10 | Deployments/env/IaC; deployment data |
| FG-KNOW, FG-OBS | §§9–11 | Intelligence/knowledge/health; retrieval and metrics |
| FG-SEC | §8 | Auth/secrets/approvals; secret records/audit |
| FG-EX | §§1–4, 6, 9–11 | Learning/advanced flows; relevant domains |

Implementation Plan Appendix A is the exact 212-row requirement-to-epic allocation; this TRD adds engineering contract IDs but does not change product scope or acceptance count.

## 13. Phase 0 validation backlog and evidence

- P0-02 pin actual compatible tools; run clean reproducible workspaces.
- P0-03 prove append, replay, safe cursor, transactions and precedence.
- P0-04 local outbox/fake effect, then approved real workflow; reconcile ambiguous outcomes.
- P0-05 remote isolation, snapshots, egress/port controls and costs only authorised.
- P0-06 four-provider CLI/auth/model/usage/session capabilities; no unsupported workaround.
- P0-07 fake and authorised dedicated test GitHub App; no real repo writes.
- P0-08a cost preflight BEFORE paid trial; P0-08b settle/reforecast after.
- P0-09 threat model, recovery/backup/key, redaction and canaries.
- P0-10 local readiness review, record remote blockers and decisions. ADRs ratify defaults; incompatible/unsafe changes require approval.

Study official specifications, not upstream code to copy. Relevant documentation: [ACP](https://agentclientprotocol.com/get-started/introduction), [Render Workflows](https://render.com/docs/workflows), [Render Sandboxes](https://render.com/docs/sandboxes), [PostgreSQL LISTEN](https://www.postgresql.org/docs/current/sql-listen.html), [transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html), [locking](https://www.postgresql.org/docs/current/explicit-locking.html), [GitHub pull requests API](https://docs.github.com/en/rest/pulls/pulls). Verify against the actually selected versions and provider accounts in Phase 0. No live tests or measurements were performed in drafting this document.

**Definition of technical completion:** all approved contracts are independently authored, relevant matrix tests verified in the correct environment, cost and security gates satisfied, actual limitations recorded, architecture and recovery understood by the owner.

## 14. Review decision — 23 December 2026

The design is accepted as the requirements baseline for local Phase 0. Clarified document precedence, machine observations versus owner commands, queued/admitted work, settlement versus termination, recipe invalidation and recovery/auditing. Preserve all four ACP integrations, the sole-owner model, manual default, KES 1,000 monthly limit and the 212 matrix criteria. All technical validation is still Planned; version/hosting choices and actual provider capabilities remain Phase 0 ADRs. No cloud expenditure, external mutation, credentials or production deployment authorised by this review.
