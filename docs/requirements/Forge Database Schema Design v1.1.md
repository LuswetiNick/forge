# Forge — Database Schema Design v1.1

**Status:** Final reviewed schema design baseline — proposed physical details, not executed migrations  
**Date:** 23 December 2026  
**Companion documents:** Forge PRD v1.0; Reference Feature and Architecture Parity Matrix v1.0; Forge Engineering Implementation Plan v1.1; Forge Technical Requirements Document v1.1; Forge App Flow Document v1.1  
**Build strategy:** Greenfield, single owner, learning-first. No imported reference implementation, schema or migration history.

## 1. Purpose and design decisions

PRD v1.0 governs product scope and protections; the matrix governs acceptance, and the implementation plan v1.1 governs phase order. The following physical details are hypotheses to ratify in Phase 0; no complete schema is to be migrated up front. Forge uses PostgreSQL as its durable system of record, with Drizzle-managed application schema and reviewed SQL migrations. The database captures projects, native tasks, autonomous work, attempts, verification, deployment, cost, knowledge and learning. The job journal and effect records make asynchronous work inspectable and recoverable; credentials, coordination and financial obligations have separate authoritative records. This document does not require implementing all tables up front.

| Decision | Proposed design | Validation |
|---|---|---|
| DB and migrations | PostgreSQL + Drizzle; local real Postgres first | Phase 0 connection, migrations and restore |
| Domain state | Append-only typed journal plus transactionally updated current projections | Concurrent append, replay and restart tests |
| Identity | Opaque UUID application IDs; external stable IDs kept as text | ADR and provider contract tests |
| Time | UTC timestamptz; owner-local display; explicit budget period timezone | Boundary and rollover tests; Africa/Nairobi proposed |
| Money | Integer KES microshillings (1 KES = 1,000,000 units); exact decimal original amount and FX | Reconciliation and cap tests; no floating-point comparisons |
| Search | PostgreSQL full-text search first; repo indexes are rebuildable | Search correctness and secret exclusion |
| Artifacts | Metadata in DB; bounded content behind an authorized storage adapter | Phase 0 size, cost and lifecycle validation |
| Auth | Better Auth managed tables plus Forge singleton owner binding | Generated provider schema inspected in Phase 0 |
| Hosting | Local development; proposed hosted Postgres only after entitlement and cost validation | P0-08a before live trials, P0-08b reconciliation |
| Deletion | Archive domain records; explicit retention workflows for eligible content | Restore, redaction and history-preservation tests |

Exact PostgreSQL major version, hosting/extension availability, UUID generation strategy, retention durations and Better Auth-generated schema are selected by Phase 0 ADRs. No paid database, vector store, queue or storage dependency is authorized by this document. Target total operating cap remains KES 1,000/month, with unknown/unverified paid exposure blocked.

## 2. Architecture and ownership of stored data

| Class | Tables / examples | Write authority | Can rebuild from journal? |
|---|---|---|---|
| Journal | events, stream_heads, event_clock | Trusted service transaction | Journal no; heads verifiable from journal |
| Domain projections | projects, tasks, jobs, attempts, PR and deployment status | Command/reconciliation handlers via journal transaction | Yes, for event-covered fields |
| Auth & security | Auth tables, owner, secrets, key metadata | Auth/secret management boundary | No; never rebuild secrets from events |
| Coordination | command_receipts, outbox, effects, deliveries, leases, control_leases | Workflow and command services | No, not blindly; preserve dedup/fencing |
| Financial obligations | budget periods, reservations, ledger, commitments, allocations | Admission/settlement service | Primary and carefully reconciled; not replaced by event replay |
| Evidence | content metadata, references, trusted checks | Workflow/artifact verification service | Summary may replay; binary content cannot |
| Authored knowledge | durable notes, ADRs, runbooks | Owner-approved commands | Event-covered text may replay; source documents must survive backup |
| Derived views | indexed files, metric snapshots, summaries | Index/metric workers | Yes, from permitted source material |

Do not treat PostgreSQL as a message broker or a sandbox. Workflow engines own execution scheduling, repo and provider systems remain authoritative for their remote facts, and Forge retains observed state and a reconciliation trail. Browser UI and agents cannot directly connect to the database. A notification or driver report is an input to a trusted handler, not proof of authorization or successful completion.

## 3. Core entity relationships

```mermaid
erDiagram
  OWNER ||--o{ PROJECTS : owns
  OWNER ||--o{ PROVIDER_CONNECTIONS : configures
  PROJECTS ||--o{ PROJECT_REPOSITORIES : groups
  REPOSITORIES ||--o{ PROJECT_REPOSITORIES : belongs
  PROJECTS ||--o{ MILESTONES : plans
  PROJECTS ||--o{ TASKS : contains
  TASKS ||--o{ TASK_REPOSITORIES : targets
  REPOSITORIES ||--o{ TASK_REPOSITORIES : selected
  TASKS ||--o{ TASK_DEPENDENCIES : requires
  TASKS ||--o{ JOBS : delegates
  REPOSITORIES ||--o{ JOBS : targeted_by
  JOBS ||--|| EFFECTIVE_JOB_POLICY : snapshots
  JOBS ||--o{ ATTEMPTS : executes
  ATTEMPTS ||--o{ TURNS : contains
  ATTEMPTS ||--o{ EXECUTION_ENVIRONMENTS : provisions
  ATTEMPTS ||--o{ CHECKPOINTS : records
  ATTEMPTS ||--o{ VERIFICATION_RUNS : verifies
  VERIFICATION_RUNS ||--o{ VERIFICATION_CHECKS : contains
  JOBS ||--o{ APPROVALS : gates
  JOBS ||--o{ PR_LINKS : tracks
  JOBS ||--o{ RESERVATIONS : limits
  RESERVATIONS ||--o{ SPEND_ENTRIES : reconciles
  PROJECTS ||--o{ ENVIRONMENTS : operates
  ENVIRONMENTS ||--o{ DEPLOYMENT_TARGETS : maps
  DEPLOYMENT_TARGETS ||--o{ DEPLOYMENTS : receives
  PROJECTS ||--o{ KNOWLEDGE_ENTRIES : documents
```

The execution-environment cardinality above allows records of provisioning outcomes; at most one bound, write-capable sandbox per attempt. An attempt never switches to a newly created sandbox after confirmed loss; recovery creates a new attempt. Every job targets exactly one selected repository of a task, in one project. Multi-repository tasks create independent jobs and optionally explicit acyclic job dependencies. Repository identity does not change on rename. Provider installation/access and project-repo membership are separate facts.

```mermaid
erDiagram
  STREAM_HEADS ||--o{ EVENTS : versions
  EVENT_CLOCK ||--o{ EVENTS : orders
  COMMAND_RECEIPTS }o--o{ EVENTS : correlates
  EVENTS ||--o{ OUTBOX : schedules
  OUTBOX }o--o{ EFFECTS : claims
  DELIVERIES }o--o{ EVENTS : ingests
  LEASES ||--o{ EFFECTS : fences
  BUDGET_POLICIES ||--o{ BUDGET_PERIODS : defines
  BUDGET_PERIODS ||--o{ RESERVATION_ALLOCATIONS : accounts
  RESERVATIONS ||--o{ RESERVATION_ALLOCATIONS : holds
  RESERVATIONS ||--o{ SPEND_ENTRIES : settles
  BUDGET_PERIODS ||--o{ SPEND_ALLOCATIONS : accounts
  SPEND_ENTRIES ||--o{ SPEND_ALLOCATIONS : attributes
  PROVIDER_CONNECTIONS ||--o{ SECRET_BINDINGS : refers
  SECRET_BINDINGS ||--o{ SECRET_VERSIONS : rotates
  KEY_METADATA ||--o{ SECRET_VERSIONS : wraps
```

Correlation and effect relationships may be implemented with explicit association records or deterministic keys rather than physical many-to-many joins: an effect is uniquely identified, an outbox row may retry it, and an event may refer to its originating accepted command or delivery. Phase 0 fixes exact association mechanics.

## 4. Data dictionary conventions

The following is a field-level schema specification, not a claim that a full DDL migration exists. Each row includes important domain columns; ordinary tables also have `id uuid PK`, `created_at timestamptz NOT NULL` and, where mutable, `updated_at timestamptz NOT NULL`, unless a different primary key is specified. UUID foreign keys are shown as `→ table`. `?` denotes nullable; other listed fields required unless state-dependent. All status names are typed by domain codecs with DB constraints; hashes are lowercase hex or documented canonical bytes; SHAs are opaque provider revision strings, not hardcoded 40-character fields. JSONB is limited to bounded structured versioned data, not unvalidated state blobs. External IDs are text (do not round them in JavaScript). API serializes bigint/decimal exactly as strings. Use immutable timestamps for accepted events and decisions. A unique reference to a scope type + ID needs either a typed referenced scope registry or table-specific foreign keys; validate that the scope exists and belongs to the owner.

### 4.1 Identity, projects, repositories and tasks (Phase 1)

| Table | Key fields besides conventions | Constraints / indexes |
|---|---|---|
| owner | auth_user_id text; github_subject text; display_name text; timezone text; state text | Singleton checked unique key; unique auth_user_id and immutable github_subject; no public registration |
| user/account/session/passkey/verification (auth-owned) | Provider-generated user identity, account subject, expiry, credential and verification metadata | Generated schema and supported constraints validated with Better Auth; do not manually invent provider columns |
| linked_identity | owner_id → owner; provider text; provider_subject text; verification_state text; verified_at? | Unique provider + subject; external actor mapping is not automatic login authorization |
| projects | owner_id → owner; slug text; name text; description text; state text; archived_at?; completion_policy text | Unique owner + slug; active projects index |
| repositories | owner_id → owner; provider text; provider_repo_id text; installation_id text?; full_name text; default_branch text; access_state text; observed_at?; archived_at? | Unique provider + repo ID (single owner); mutable name not identity; installation/access lookup |
| project_repositories | project_id → projects; repository_id → repositories; state text; linked_at; unlinked_at? | Composite PK (project_id, repository_id); reverse index; no removal of historical memberships |
| milestones | project_id → projects; name text; description text; due_at?; state text; archived_at? | Index project + state; unique (project_id, id) for composite FK |
| tasks | project_id → projects; milestone_id?; parent_task_id?; ownership_kind text (human or agent_eligible); title text; description text; acceptance_criteria jsonb; state text; priority text; rank text; risk_class text; completion_policy text; archived_at? | Composite milestone and parent FKs match project; hierarchy must be acyclic and nonself; unique (project_id, id); board index project + state + rank |
| task_repositories | project_id; task_id; repository_id; requirement text; role text?; active bool | PK (task_id, repository_id); composite FKs ensure task/project and repo membership match; keep historical links |
| task_dependencies | project_id; task_id; depends_on_task_id; relation text | PK (task_id, depends_on_task_id); both tasks same project; nonself check; transactional DAG check and reverse index |
| labels | project_id → projects; name text; color text? | Unique project + normalized name; unique (project_id, id) |
| task_labels | project_id; task_id; label_id | Composite PK task + label; project-matched FKs |
| policy_versions | scope type/ID; version bigint; rules jsonb; policy_hash text; created_by; activated_at?; supersedes_id? | Unique scope + version; immutable policy body; retain prior versions |
| repository_recipes | repository_id → repositories; version bigint; runtime and setup/build/lint/typecheck/test/custom checks jsonb; required_secret_names jsonb; egress profile; artifact restrictions; snapshot_input_hash text; recipe_hash text | Unique repo + version; immutable reviewed version; never store secrets in command text |
| planning_proposals | project_id → projects; input_ref?; proposal jsonb; state text; reviewed_by?; reviewed_at?; applied_request_id?; base_version bigint | Draft is not an actual task; apply approved diff atomically with dedup and stale-version guard |

Task status: backlog, ready, in_progress, in_review, done; blocked/hold/cancellation states and reasons handled under PRD domain rules. Task closure defaults to owner; a separately configured completion policy may require verified/merged jobs. Project and repo archives prevent new dispatch without destroying history.

### 4.2 Delegation, job execution and control (Phase 2)

| Table | Key fields | Constraints / indexes |
|---|---|---|
| agent_profiles | owner_id → owner; name text; adapter text; model text?; connection_id?; configuration jsonb; enabled bool; capability_snapshot jsonb; observed_at? | Allowlisted settings, no tokens; scope-bound connection; unknown capabilities fail closed |
| effective_job_policy | job_id PK → jobs; policy_version_ids uuid[]; resolved_policy jsonb; policy_hash text; resolved_at; recipe_version_id → repository_recipes; approved_risk_scope jsonb | Immutable; provider and runtime ceilings; policy rechecked before sensitive effects |
| jobs | project_id; task_id; repository_id; dispatch_request_id uuid; stage text; waiting_reason?; resume_stage?; expected_base_sha?; current_head_sha?; immutable_input jsonb; input_hash text; agent_profile_id; resolved_adapter/model; resolved_auth_mode text; credential_binding_ref?; admission_state text; stop_requested_at?; terminal_reason?; due_at?; current_attempt_no int? | Unique task + dispatch request; FK to exact task-repository pair plus project; indexes repo + stage, project + stage, due; capacity-waiting may be unreserved but cannot allocate billable resources; no mutable task read substituted for input snapshot |
| job_dependencies | job_id; depends_on_job_id; required_outcome text | PK pair; nonself; scope-valid DAG under lock; only create intentional dependency |
| attempts | job_id → jobs; attempt_no int; state text; branch_name text; base_sha text; head_sha?; workflow_run_id?; sandbox_ref?; generation bigint; checkpoint_id?; retired_at?; failure_reason? | Unique job + attempt_no, deterministic branch namespace; partial unique active attempt per job when applicable; positive generation; prior attempt retained |
| turns | attempt_id → attempts; turn_no int; kind text; state text; agent_session_ref?; session_discontinuity bool; deadline_at; accepted_sequence bigint; prompt_ref?; result_ref?; stop_requested_at?; completed_at?; error_code? | Unique attempt + turn_no; only one running turn per attempt; enforce allowed state in service transaction |
| questions | attempt_id → attempts; turn_id → turns; question_key text; prompt text; state text; answer_ref?; answered_by?; answered_at?; expires_at? | Unique attempt + question_key, bounded text; one open blocking question where workflow requires |
| control_leases | attempt_id PK → attempts; holder_kind text; holder_id text?; state text; generation bigint; requested_at?; expires_at?; acknowledged_at? | Monotone fence, at most one holder; takeover pending is not granted |
| approvals | target_kind text; job_id?; deployment_target_id?; promotion_id?; action text; revision_sha text; policy_hash text; config_hash?; environment_id?; required_driver_generation bigint?; state text; approved_by?; approved_at?; expires_at; consumed_at?; grant_key text | Explicit valid target check/FKs; unique grant key; bind exact revision + environment/config + action + relevant driver fence; stale/expired not reusable; when execution retry is needed reconcile same effect, not a new approval consumption |
| pr_links | job_id → jobs; attempt_id → attempts; repository_id → repositories; provider_pr_id text; pr_number text; base_branch; head_branch; observed_head_sha text; state text; draft bool; observed_at; merged_sha?; merged_at? | Unique repo + provider PR ID; scopes and attempts must match; observed fact distinct from desired effect |
| execution_environments | attempt_id → attempts; provider text; external_sandbox_id text?; provision_key text; generation bigint; state text; created_at; expires_at?; terminated_at?; last_heartbeat_at? | Unique provision_key; unique provider + external ID when present; one bound live environment per attempt; unknown termination remains blocked |
| snapshots | repository_id → repositories; provider text; provider_snapshot_id text; revision_sha text; recipe_hash text; content_digest?; state text; expires_at? | Unique provider + snapshot ID; compatible repo/revision/recipe only |
| checkpoints | attempt_id → attempts; sequence int; head_sha text?; artifact_id?; content_digest text; state text; safe_to_resume bool; verified_at? | Unique attempt + sequence; trusted verified checkpoint required for recoverable claims |
| artifact_metadata | owner/project scope; attempt_id?; turn_id?; kind text; storage_key text; content_digest text; size_bytes bigint; media_type text; redaction_state text; access_class text; expires_at?; purged_at? | Unique storage key; nonnegative bounded size; safe opaque location not public URL; authorized read; no raw secret payload |

**State guards:** Jobs use the PRD lifecycle (queued, triage, investigating, implementing, verifying, pull_request, waiting, merged, failed; explicit cancellation outcome to be ratified). Attempt lifecycle is separate; turns are separately numbered. Store stop request distinct from confirmed terminal stop, and waiting reason separately from phase. A stale fence, revoked authorization or unconfirmed isolation forbids further writes. Session references are agent runtime references, not auth login sessions.

DB enforces row-level uniqueness, foreign keys and simple checks. State transitions, cross-table consistency, cycle tests, external evidence and policy validation require transactional domain commands. For cross-row active-state partial indexes, define the state list in a migration after state ADR; do not assume every nonterminal row has a live sandbox.

### 4.3 Event journal, coordination and integration delivery (Phase 0 onward)

| Table | Key fields | Constraints / indexes |
|---|---|---|
| stream_heads | stream_id uuid PK; stream_kind text; version bigint; last_cursor bigint | Nonnegative version; compare expected version under row lock |
| event_clock | singleton bool PK; last_cursor bigint | CHECK singleton true; one row; increment in same transaction as event append |
| events | event_id uuid PK; cursor bigint; stream_id; stream_version bigint; type text; schema_version int; at timestamptz; actor_kind text; actor_id text; request_id uuid; causation_id?; correlation_id?; payload jsonb | Unique cursor and stream + version; positive versions; indexed stream, type and correlation; append-only role |
| command_receipts | actor_key text; scope_key text; idempotency_key text; fingerprint text; request_id uuid; outcome jsonb; committed_at? | Unique actor + scope + key; same fingerprint replays result, different fingerprint conflicts |
| outbox | event_id → events; effect_key text; effect_type text; payload jsonb; state text; available_at; attempts int; claimed_by?; lease_until?; fence bigint; completed_at?; last_error_code? | Unique effect_key for logical intent (additional records only for explicitly distinct intent); due partial index; claim in bounded batches |
| effects | effect_key text PK; effect_type text; request_fingerprint text; external_ref?; state text; lease_generation bigint; attempted_at?; observed_at?; result_summary jsonb?; retry_after? | Deterministic identity; check fingerprint; uncertain outcome included; never infer success from a timeout |
| deliveries | provider text; connection_id; provider_delivery_id text; body_digest text; event_kind text; signature_state text; state text; received_at; processed_at?; outcome_code? | Unique provider + connection + delivery ID; exact accepted payload dedup; differing digest rejected/quarantined |
| leases | resource_kind text; resource_id text; holder_id text; generation bigint; expires_at; renewed_at | PK resource_kind + resource_id; monotone fencing; claim/renew conditional on fence; TTL index |

For phase 0, start with a minimal stream (project or simple intent), command receipt, event clock, outbox and fake effect. A transaction records accepted command, event, projection update and outbox together. Never mark an effect successful purely because a workflow started; external effects need durable provider identifiers/verified observations.

### 4.4 Credentials and provider access (Phase 1–2; broader targets Phase 4)

| Table | Key fields | Constraints / indexes |
|---|---|---|
| provider_connections | owner_id → owner; provider text; purpose text; external_account_id?; permissions_snapshot jsonb; state text; verified_at?; last_error_code? | Unique logical connection scope; active state requires tested grant; metadata only |
| key_metadata | key_id text PK; algorithm text; created_at; state text; retired_at? | Key bytes never DB-resident; master key in trusted runtime; references retained for decryption rotation |
| secret_bindings | owner_id → owner; connection_id?; scope type/ID; name text; purpose text; state text; active_version_id? | Unique scope + name; active pointer scoped to same binding; key access checked by trusted runtime |
| secret_access_audit | binding_id → secret_bindings; secret_version_id?; actor_kind text; actor_id text; operation text; scope_key text; reason_code text; outcome text; request_id uuid; occurred_at | Append-only metadata-only audit; scoped read/unseal/rotate/revoke attempt; no ciphertext/plaintext values; index binding + time and request ID |
| secret_versions | binding_id → secret_bindings; version int; key_id → key_metadata; ciphertext bytea; nonce bytea; auth_tag bytea; aad_version int; created_at; revoked_at? | Unique binding + version; authenticated encryption with scope/binding/version AAD; nonce discipline per algorithm; never read by web/browser or generic SQL dump tooling |

Provider/agent access is least privilege; brokered credentials or narrowly scoped tokens only where supported and approved. Repository checkout must not expose long-lived owner secrets. Rotation creates a new immutable sealed version and atomically updates the pointer; revocation blocks future use, even if historic job references remain. GitHub, Render and model credentials are never serialized in events, artifact logs or prompts. Bootstrap/recovery pathways must preserve one-owner boundary and verified provider identity.

### 4.5 Budget, cost and resource accounting (Phase 0 validation; enforce before Phase 2 live execution)

| Table | Key fields | Constraints / indexes |
|---|---|---|
| budget_policies | scope type/ID; version int; currency char(3); monthly_cap_micro bigint; timezone text; alert_thresholds jsonb; active_from; inactive_at? | Nonnegative cap; owner global KES cap plus optional narrower limits; version changes not silently resetting established monthly usage |
| budget_periods | scope_key text; period_start; period_end; timezone text; policy_version_id; cap_micro bigint; reserved_micro bigint; accounted_micro bigint; commitment_micro bigint; status text | Unique scope + month interval; counters are audited projections of ledger/allocations; use rows as admission locks; nonnegative obligations |
| reservations | job_id?; attempt_id?; connection_id?; reservation_key text; state text; estimated_micro bigint; price_basis_version text; created_at; expires_at?; release_reason?; settled_at? | Unique key per logical admission; nonnegative estimate; verified zero or explicit bounded approved exception only; unknown estimate blocks absent conservative approved cap; do not release on timeout alone |
| reservation_allocations | reservation_id → reservations; budget_period_id → budget_periods; amount_micro bigint; remaining_micro bigint | PK pair; nonnegative remaining ≤ amount; same obligation attributed to multiple scopes without double-counting owner total |
| price_rates | provider text; service text; rate_version text; unit text; amount numeric; currency char(3); valid_from; valid_until?; provenance text; exchange_basis?; confidence_state text | Unique price version/unit; verified zero allowed only with documented entitlement; unknown not treated as zero |
| cost_commitments | scope_key text; provider_connection_id?; commitment_key text; period_start; period_end; max_micro bigint; state text; basis_ref text; invoice_link? | Unique commitment key; recurring/subscription commitments accounted first; avoid counting same settled commitment again |
| spend_entries | receipt_key text; reservation_id?; commitment_id?; provider_receipt_id?; kind text; original_amount numeric; currency char(3); fx_rate numeric?; fx_as_of?; fx_source?; kes_micro bigint; usage_quantity numeric?; unit?; price_rate_id?; incurred_at; received_at; confidence_state text; correction_of?; reconciliation_state text | Append-only; unique receipt key; corrections point to prior fact; retain actual vs estimated classification; no floating-point |
| spend_allocations | spend_entry_id → spend_entries; budget_period_id → budget_periods; allocated_micro bigint | PK pair; signed correction allowed; each scope has exactly one allocation for that attributable amount; owner totals do not sum project subtotals |

**Admission invariant:** a queue-only intent has no authority to launch external work. After materializing/locking the owner period and relevant narrower scopes in stable order, compute available headroom as cap minus accounted nonduplicated actual/estimated obligations, unconsumed reservations and unaccounted fixed commitments. Confirm policy/entitlement/cost basis, then insert reservations + allocations + intent/event and claim execution capacity in the same transaction when admitted to run. A queue-only intent may reserve conservatively or remain explicitly unreserved; the latter must pass admission before effects. If the cap, concurrency limit (default one active job) or verified free/paid grant blocks work, no external allocation is scheduled.

**Settlement invariant:** idempotent usage receipts are applied once; consuming reservation allocation and adding accounted usage happen atomically. Replace estimates with linked correction entries when actual invoice or usage arrives; never simply add actual to the estimate. A credit is a signed ledger correction, not a new allowance bypass. An expired reservation does not itself prove a runner stopped or no invoice will arrive. Reconcile remote state and final usage; keep unresolved exposure blocked conservatively. Release unused reservation only after confirmed cessation and reconciliation or conservative accounting of outstanding liability; suspended resources may still cost. For cross-month jobs lock/allocate any affected budget period before expanding exposure; retain the original period and usage timestamps. Owner cap and narrower scopes are hierarchical constraints, not additive spending totals.

### 4.6 Verification and delivery evidence (Phase 3)

| Table | Key fields | Constraints / indexes |
|---|---|---|
| verification_runs | attempt_id → attempts; head_sha text; base_sha text; recipe_hash text; policy_hash text; run_key text; kind text; state text; started_at?; finished_at?; trust_source text; summary jsonb | Unique run_key; exact commit, policy and recipe required for normal draft PR/merge gate; stale runs cannot attest a changed head |
| verification_checks | run_id → verification_runs; check_key text; kind text; command_ref?; status text; exit_code int?; required bool; observed_at?; summary text; result_digest? | Unique run + check key; failed/skipped/unknown not passed; status must match trusted observation |
| evidence_refs | run_id?; check_id?; artifact_id?; job_id?; deployment_id?; kind text; digest text?; source_identity text; observed_at; retention_state text; summary text | Validate target and scope; preserve trustworthy summary/digest and unavailable indication after raw artifact expiry |
| review_observations | pr_link_id → pr_links; provider_review_id text; reviewer_subject text; review_kind text; head_sha text; outcome text; observed_at | Unique PR + review ID or version; verified actor and head; changes invalidate approvals as appropriate |
| ci_observations | pr_link_id → pr_links; external_check_id text; head_sha text; name text; state text; conclusion?; observed_at | Unique PR + provider check identity/version; exact current commit; unknown result cannot merge |

An agent assertion is not a trusted check. Browser screenshots and logs are bounded artifacts; status and digest remain after expiry. Baseline failure blocks normal PR publication; failed/pending/stale CI, conflict, unmet approvals or changed policy block merge. Default merge is owner-authorized; automation requires explicit bounded policy and all guards. Merge/revert uses an effect and observation rather than direct UI mutation. Revert is new reviewed work.

### 4.7 External intake and notifications (Phase 2–4)

| Table | Key fields | Constraints / indexes |
|---|---|---|
| external_sources | project_id → projects; provider_connection_id → provider_connections; source_type text; external_scope_id text; config jsonb; sync_state text; cursor_ref?; last_sync_at? | Unique project + provider + external scope; cursor only optimization; no external instruction trusted by default |
| source_links | source_id → external_sources; external_item_id text; item_kind text; task_id?; job_id?; actor_subject?; status text; last_revision? | Unique source + external item + kind; verified scoped link; avoid overwriting owner fields implicitly |
| inbox_items | owner_id → owner; project_id?; job_id?; condition_key text; kind text; severity text; state text; safe_summary text; first_seen_at; last_seen_at; read_at?; resolved_at? | Unique owner + condition identity; active/unread indexes; read is not resolved |
| notifications | inbox_item_id?; owner_id → owner; trigger_event_id → events; dedup_key text; channel text; state text; created_at | Unique channel + dedup key; safe bounded payload; channel config access verified |
| notification_deliveries | notification_id → notifications; attempt_no int; provider_delivery_ref?; state text; attempted_at?; next_retry_at?; error_code? | Unique notification + attempt; effect key prevents duplicate send; retry only eligible transient failures |

Intake uses verified webhooks and reconciliation polling, not chat text as authority. Forge's native task state is canonical; external links reflect source facts. Notifications point to an actionable object, never grant action themselves.

### 4.8 Deployments, environments, IaC and secrets (Phase 4)

| Table | Key fields | Constraints / indexes |
|---|---|---|
| deployment_connections | provider_connection_id → provider_connections; provider text; external_workspace_id text; capabilities jsonb; observed_at? | Unique provider + external workspace/connection; read or action capabilities explicit |
| environments | project_id → projects; name text; environment_class text; protected bool; desired_config_version_id?; state text | Unique project + name; production approval policy; no implicit mapping |
| deployment_targets | environment_id → environments; repository_id → repositories; connection_id → deployment_connections; external_resource_id text; mapping_state text; observed_revision?; observed_at? | Unique environment + repo + provider resource; project repo membership enforced; provider resource identity stable |
| config_versions | environment_id → environments; version int; desired_config jsonb; config_hash text; iac_revision?; plan_artifact_id?; state text; created_by | Unique environment + version; immutable reviewed desired config; secret references only |
| deployments | target_id → deployment_targets; job_id?; revision_sha text; config_version_id?; effect_key text; external_deploy_id?; desired_action text; state text; observed_revision?; started_at?; completed_at?; observed_at?; failure_reason? | Unique effect key and scoped external deploy ID if known; exact commit; desired vs observed frozen separately; unknown status explicit |
| promotions | from_deployment_id → deployments; to_target_id → deployment_targets; revision_sha text; config_hash text; policy_hash text; state text; approval_id?; effect_key text | Unique effect key; explicit verified source revision and target; production bound approval |
| incidents | project_id → projects; environment_id?; external_incident_id?; source text; severity text; started_at?; detected_at; resolved_at?; status text; summary text | Unique provider scope/incident ID where known; timestamps may be unknown; metric eligibility explained |

IaC plan is an artifact with revision and config hash; external apply is a gated effect, never a hidden command. Rollback requires supported capability, known target/revision, reconciliation and appropriate approval. No fabricated deployments on providers that report no data; store explicit unavailable reason.

### 4.9 Intelligence, knowledge, operations and advanced automation (Phases 4–5)

| Table | Key fields | Constraints / indexes |
|---|---|---|
| repository_index_snapshots | repository_id → repositories; revision_sha text; index_version text; scope_hash text; state text; generated_at; coverage jsonb | Unique repo + SHA + version + scope; exclusions for secrets, ignored/unreadable content; stale label |
| indexed_files | snapshot_id → repository_index_snapshots; path text; file_digest text; size_bytes bigint; safe_excerpt?; search_document tsvector?; exclusion_reason? | Unique snapshot + normalized safe path; GIN search on permitted text; rebuildable, bounded |
| knowledge_entries | project_id?; owner_id → owner; task_id?; entry_kind text; title text; body text; author_kind text; review_state text; version bigint; archived_at? | Authored knowledge durable; generated summary clearly marked; index reviewed content; no secrets |
| knowledge_evidence | knowledge_entry_id → knowledge_entries; evidence_ref_id?; artifact_id?; repository_id?; revision_sha?; path? | At least one valid scoped evidence reference; stable revision; preserve unavailable label |
| adr_records | knowledge_entry_id PK → knowledge_entries; adr_number text; status text; supersedes_id?; decided_at?; decision_summary text | Unique ADR number in scope; append/version decision history; explicit supersession |
| runbooks | knowledge_entry_id PK → knowledge_entries; trigger_description text; prerequisites jsonb; procedure_version int; last_reviewed_at? | Draft vs reviewed; not executable permission |
| health_observations | component text; scope_key text; observation_kind text; state text; details jsonb; observed_at; source text | Index scope + component + time; bounded safe data; unknown explicit |
| webhook_health | source_key text PK; last_received_at?; last_verified_at?; last_processed_at?; last_error_code?; observation_state text | Derived from receipts; no receipt treated as no known event, not healthy |
| heartbeats | resource_kind text; resource_id text; generation bigint; received_at; observed_state text | PK resource kind + ID; generation monotonic; never infer termination from heartbeat absence |
| metric_snapshots | scope_key text; metric_key text; window_start; window_end; calculation_version text; value numeric?; unit text; sample_count int; coverage jsonb; state text; computed_at | Unique scope + metric + window + version; unknown represented by NULL + reason, not zero; data provenance |
| automation_rules | scope_key text; version int; trigger jsonb; conditions jsonb; actions jsonb; cooldown_seconds int; max_actions int; state text; approved_by? | Immutable reviewed version; disabled until explicit opt-in; no arbitrary provider commands |
| automation_decisions | rule_id → automation_rules; trigger_event_id → events; decision_key text; outcome text; reason_code text; evaluated_policy_hash text; decided_at; effect_key? | Unique decision key; dry-run/rejected/approved recorded; loop limits, cooldown and cost enforced transactionally |
| project_templates | owner_id → owner; name text; version int; template_manifest jsonb; source_digest text; review_state text | Unique name + version; review template path/commands; no imported proprietary app assets |
| scaffold_runs | template_id → project_templates; project_id?; request_id uuid; manifest_digest text; state text; evidence_ref? | Unique request ID; reviewed creation intent; idempotent effect |
| runner_connections | owner_id → owner; installation_key text; capability_manifest jsonb; trust_state text; revoked_at?; last_seen_at? | Unique installation identity; authenticated enrollment; no host privileges assumed |
| runner_leases | runner_id → runner_connections; attempt_id → attempts; generation bigint; expires_at; state text | Unique runner + attempt + generation; one active driver; local outage cannot silently create paid cloud fallback |

DORA-style or operational metrics must show actual coverage, source timestamps and calculation version. A missing production deployment or recovery time is not a zero. Knowledge should be reviewable and source-linked; do not embed sensitive logs in generated summaries. Advanced tables are deferred, not Phase 0 prerequisites.

## 5. Event append and read model transactions

### 5.1 Atomic command

1. Verify owner/service identity and authorization, validate typed command and canonical fingerprint.
2. Start transaction; claim command receipt identity. A repeated accepted request returns the stored response; conflicting fingerprint is rejected without effect.
3. Lock scoped invariant rows (e.g., budget, repository dispatch admission, task dependency edits, attempt controls) in a stable order. Validate current state and expected stream version.
4. Lock existing stream heads in stable order; for a new stream establish its head with version zero. Check expected stream version.
5. Apply domain decision, including authoritative coordination and ledger records where required, and allocate global cursor(s) from the single event clock row in the same transaction. Write event(s), update head(s) and synchronous projections, enqueue outbox work and commit receipt result.
6. Commit or roll back everything. Notify listeners only as a wake hint; polling/replay remains correct if notification is missed.

A sole global clock row deliberately serializes event-bearing commits for the personal MVP. All journal writes must acquire it before assigning cursors and hold lock until commit. Consistent lock order and short transactions reduce contention; never do provider I/O while holding locks. A bare sequence does not establish commit order under overlapping transactions. Phase 0 proves correctness with interleaved sessions, rollback, crash/restart and reconnect tests before any optimization.

### 5.2 Illustration: minimum Phase 0 journal skeleton

This SQL illustrates critical keys and cursor mechanics. It is not a complete migration and has not been executed against a live database in this documentation task. Auth, projections, outbox and role grants will be added in small reviewed migrations.

```sql
CREATE TABLE event_clock (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  last_cursor bigint NOT NULL DEFAULT 0 CHECK (last_cursor >= 0)
);
INSERT INTO event_clock (singleton) VALUES (true);

CREATE TABLE stream_heads (
  stream_id uuid PRIMARY KEY,
  stream_kind text NOT NULL,
  version bigint NOT NULL DEFAULT 0 CHECK (version >= 0),
  last_cursor bigint NOT NULL DEFAULT 0 CHECK (last_cursor >= 0)
);

CREATE TABLE events (
  event_id uuid PRIMARY KEY,
  cursor bigint NOT NULL UNIQUE CHECK (cursor > 0),
  stream_id uuid NOT NULL REFERENCES stream_heads(stream_id),
  stream_version bigint NOT NULL CHECK (stream_version > 0),
  type text NOT NULL,
  schema_version integer NOT NULL CHECK (schema_version > 0),
  at timestamptz NOT NULL,
  actor_kind text NOT NULL,
  actor_id text NOT NULL,
  request_id uuid NOT NULL,
  causation_id uuid,
  correlation_id uuid,
  payload jsonb NOT NULL,
  UNIQUE (stream_id, stream_version)
);
CREATE INDEX events_correlation_idx ON events (correlation_id);
CREATE INDEX events_request_idx ON events (request_id);

-- Inside the same command transaction, after invariant/stream locks:
UPDATE event_clock
SET last_cursor = last_cursor + 1
WHERE singleton = true
RETURNING last_cursor;
-- Insert event using returned cursor; update stream head, projection,
-- command receipt and outbox before COMMIT. For a batch allocate a range.
```

The command service validates payload schema and enforces append-only access; schema migrations and protected operational recovery use different privileges. Event payloads have versioned codecs and deterministic upcasters. Do not rewrite old events in place, or use events as a generic dump of provider data.

### 5.3 Reconnect, projection rebuild and retention

- Read snapshot plus cursor from one consistent database snapshot (e.g. read-only REPEATABLE READ, not two unrelated READ COMMITTED statements). The read API returns the snapshot version and cursor as a string; use `cursor > last_cursor ORDER BY cursor LIMIT n` for catch-up with access filtering and stable stream semantics. Live delivery is at-least-once: deduplicate by event ID and advance the client cursor through ordered results. Never advance past unseen eligible committed events.
- LISTEN/NOTIFY or equivalent signaling wakes the service; missed signals and disconnects fall back to durable queries. Invalid/expired cursor or incompatible projection version triggers consistent full refresh. Sensitive events are excluded or represented by safe summaries.
- Keep append-only journal, receipts, ledger, approvals and durable evidence summary for audit/restore; raw log, transcript, screenshot and snapshot retention independent. Use bounded content and data minimization up front, not indefinite collection of secrets and arbitrary files.
- Replay domain projections into an isolated schema/database without external effects. Compare normalized state and stream versions against current expected values. Preserve primary auth, secrets, coordination, receipts, ledger and evidence metadata; restoring them uses protected backups and reconciliation, not journal-only reconstruction.
- Archival changes domain eligibility, not historical references. A purge worker removes only eligible artifact content and records a tombstone; retained evidence metadata explicitly marks content unavailable. Any exceptional data deletion has reviewed backup/retention consequences.

## 6. Durable effects, concurrency and recovery

| Operation | Transaction / constraint | Recovery |
|---|---|---|
| Duplicate dispatch | Receipt uniqueness, scoped admission locks, immutable job input | Return same accepted job without another spend reservation |
| Concurrent task edge edits | Serialize per project; recursive cycle test inside transaction | Reject cycle and leave graph unchanged |
| Job retry | Unique job/attempt number, bound environment and branch | Reattach same healthy sandbox on workflow retry, new attempt on loss |
| Takeover / stop | Lease generation compare-and-set, pending stop separate | Quarantine if isolation not confirmed; no new driver |
| Outbox claim | Select due rows under lock; bounded SKIP LOCKED claim and fenced lease | Expired claim triggers reconciliation first; retry safe effect only |
| Create PR or deploy | Unique effect identity + remote lookup/observed revision | If side effect uncertain query provider; no blind duplicate |
| Approve/merge | Lock relevant state; compare exact head/config, policy and approval expiry | Revalidate externally before mutation; invalidate stale authorization |
| Budget reserve/settle | Lock all affected periods in stable order; unique receipt; ledger and balances atomic | Uncertain obligation remains held, reconcile invoice/usage |
| External webhook | Unique delivery per provider connection, content digest and signature | Duplicate returns consistent response; conflicting delivery quarantined |

DB cannot make a remote API call atomic with commit. Crash between remote action and local observation is expected; deterministic intent keys, stable external identities, provider capability checks and reconciliation close the uncertainty window. Outbox replay never means arbitrary external replay. Provider-specific idempotency is validated rather than assumed.

## 7. Indexes, data validation and security

**Baseline indexes:** tasks(project_id, state, rank); jobs(project_id, stage), jobs(repository_id, stage), jobs(due_at); attempts(job_id, attempt_no); turns(attempt_id, turn_no); events unique(cursor), unique(stream_id, stream_version); outbox partial(state, available_at) for claimable rows; leases(expires_at); delivery and external ID unique keys; PR observations by head; budget period and receipt lookups; deployment target + observed time; artifact expiry; notification unread; searchable permitted knowledge/index files. Add FK indexes on referencing columns as needed. Use keyset pagination, not large offset scans, for events/activity. Use EXPLAIN and realistic bounded fixture before adding costly speculative indexes or partitioning.

**DB checks:** immutable IDs, version > 0 where applicable, nonnegative durations/size/reservations, interval order, explicit enum/status sets, consistent state-dependent nullability, unique provider scope, same-project composite FK and nonself dependency checks. Schema validation at boundaries (Zod) complements constraints, does not replace them. No unchecked polymorphic target IDs. No cascade from projects/tasks/jobs into journal, evidence, ledger, settled effects or approvals; scoped archiving is normal. Use restrictive FKs and explicit deletion for eligible derived or expired data only.

**Privilege model:** separate migration/admin, trusted domain writer, scoped read service and narrowly privileged credential unsealer/workflow identities. Journal roles cannot update/delete events. DB credentials never travel to browser/agent sandbox. Enforce owner and scope checks at service boundaries even for one owner; test cross-project access and untrusted provider inputs. Use parameterized queries, transaction timeouts and TLS as appropriate for hosted DB. Evaluate row-level security as defense in depth with pooled connections and service roles during Phase 0; do not claim RLS is implemented. Remove plaintext secrets from all evidence and backups; encrypt protected backups, restrict backup access, keep encryption key material separate and verify restoration of both authorized DB and authorized key access.

## 8. Migration and phase rollout

| Phase / dependency | Scope of incremental migration | Required evidence before expanding |
|---|---|---|
| Phase 0 — discovery | Minimal owner-free local prototype stream/clock, command receipt, simple projection, outbox/effect, leases; migrations/restore rehearsal; budget arithmetic fixture | Atomic append, race/cursor/dedup, crash recovery, schema version, replay; local cost validation |
| Phase 1 — foundations | Auth schema from actual Better Auth config, singleton owner, project/repository/task/milestone/label/dependency, policy basics, metadata and sealed providers with access audit, initial budget/ledger/reservation and concurrency foundation | Owner/auth isolation, composite membership, DAG race, old-version upgrade, empty DB bootstrap |
| Phase 2 — agent factory | Runtime policy/recipes, jobs/attempts/turns/questions/control, sandbox/checkpoint/artifact, enforce and reconcile Phase 1 budget ledger/reservations and provider receipts; external sources as applicable | Before live calls: approved budget and entitlement preflight, spending race/reconcile, lease fencing, recovery, one owner concurrency; provider gates |
| Phase 3 — quality | Verification runs/checks, evidence, PR links/CI/review, approvals; target-specific indexes and retention | Stale head denial, trusted result, duplicate PR reconciliation, restore after failure, evidence after log expiry |
| Phase 4 — command centre | Deployments, environments/config/incident, search/knowledge, metrics/health, notifications/secrets extensions; usage and backup validation | Exact SHA/prod approval, unavailable data, secret exclusion, retained learning records |
| Phase 5 — advanced | Reviewed automation, local runner leases, templates/scaffolds, advanced planning and governance | Rule dedup/loop guards, local isolation, approval and rollback paths, dry-run and cost cap |

Where a feature requires a table sooner (e.g. PR links for early safe handover in Phase 2, approvals for a risky action, or inbox for agent questions), migrate the minimal required slice before it is used. This dependency rule overrides the grouped rollout; it does not relax the implementation plan gates. Never add an entire Phase 4 schema as part of the Phase 0 learning prototype.

Migration workflow: write ADR and data invariant → Drizzle schema/hand-reviewed SQL diff → commit immutable migration and test fixture → migrate empty database and previous representative backup → check schema constraints, projections, replay and backup/restore → apply in authorized environment. Use additive expand/backfill/validate/contract stages for breaking changes; avoid risky destructive down migrations and require tested restore. CI verifies model/migration consistency and fails on unreviewed schema drift. Backfill in bounded batches with documented repeatability. Verify migration lock/runtime and rollback/recovery before a live rollout.

## 9. Acceptance and traceability

| ID | Verification requirement | Gate |
|---|---|---|
| DB-01 | Empty bootstrap and upgrade migration; FK/unique/check constraints; rollback leaves no partial command | 0–1 |
| DB-02 | Competing stream appends conflict safely; commit-ordered cursors survive out-of-order sessions and rollback; replay projects identical state | 0 |
| DB-03 | Same command key/fingerprint returns same response, conflicting payload rejected; duplicate delivery/effect not executed twice | 0–2 |
| DB-04 | One owner immutable provider subject; cross-project membership and secret scope denied; secret plaintext absent from log/events | 1–2 |
| DB-05 | Dependency cycle race, multi-repo task single-repo job constraint, archive blocks dispatch | 1–2 |
| DB-06 | Lease takeover, fencing, stop ambiguity, retry and sandbox loss preserve attempts and turn numbering | 2 |
| DB-07 | Concurrent budget reservations, period rollover, unknown price, duplicate invoice receipt, correction, fixed commitment and termination uncertainty preserve cap | 0 arithmetic / 2 mandatory live gate |
| DB-08 | Failed/stale verification, changed revision/policy, expired approval block merge; checkpoint/evidence references survive artifact TTL | 3 |
| DB-09 | Unknown remote status, deployment replay, protected promotion, unsupported rollback and exact commit recorded | 4 |
| DB-10 | Indexed content excludes secrets; metric source coverage and unavailable states; authored notes/ADRs restored | 4 |
| DB-11 | Automation dry-run, duplicate trigger, local runner expiry and reviewed scaffold preserve safety and budget | 5 |
| DB-12 | Restore drill covers journal, projections, ledger, receipts, credential metadata and authorized key mechanism; no effects blindly rerun | 0 local / phased operational |

Map DB acceptance to PRD sections 4.1–4.26, 5.3–5.6 and 6; Technical Requirements sections 5–11; App Flow AF-01 through AF-14; Implementation Plan Appendix A and the 212 named parity acceptance tests. DB checks are additional technical evidence, not replacements. Track actual result, test command, environment, migration version and evidence separately; all statuses are **Planned**.

## 10. Decisions to ratify before physical implementation

- Validate PostgreSQL/Drizzle and Better Auth schema, privilege separation, provider IDs, UUID/clock conventions and event-order transaction behavior with the Phase 0 local spike.
- Confirm runtime/provider capabilities, actual storage and DB entitlements, acceptable artifact limits, retention and restore objectives; validate costs before hosted trials.
- Ratify exact workflow and cancellation state enums, optional session resume, event schema evolution and approval target representation.
- Confirm budget timezone, scope registration, price/FX source and reserve/settlement rounding; preserve conservative exposure rule regardless.
- Choose first local migration scope and test dataset. Learn each boundary before building the next. Create actual Drizzle definitions and executable SQL only as implementation work, not by importing the reference project's schema.

**Exit status:** Final reviewed schema design for the six-document planning baseline. No database was provisioned, no live migration was run, and no table, provider or test is claimed verified. Phase 0 ratifies the implementation details through executable evidence and updates this specification via ADR/change control.

## 11. Review decision — 23 December 2026

Added task hierarchy and ownership, recipe inputs, immutable effective authentication mode, queue/admission distinction, approval fence and environment binding, metadata-only secret access audit, reservation settlement nuance and consistent snapshot isolation. Phase 1 includes the budget and credential foundation per P1-06; Phase 2 enforces it at runtime. Schema table descriptions remain a design (not executable DDL), including provisional UUIDs, timezone, money representation, enum and privilege choices. Tested migrations, race tests, recovery evidence and owner explanation are required before physical ratification. No live database or provider was provisioned.
