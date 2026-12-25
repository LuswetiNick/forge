# Engineering agreement

Read the approved requirements in docs/requirements and the current Phase 0 verification report first.

- Original greenfield implementation only. Reference repository is study material, not source to copy, port or import.
- Single owner; no team tenancy. Separate task, repository-scoped job, attempt and turn.
- Build the smallest useful slice; owner should be able to explain it. Explain design, alternatives, tests, risks and next step. Avoid prebuilding all packages.
- Pure core has no DB, filesystem, network, runtime environment or uncontrolled clock. Inject values at boundaries.
- Database/event and side-effect boundaries require real tests; fake results cannot qualify live providers. Preserve all acceptance criteria.
- No external mutations, credentials, deployments, paid provisioning or remote push without specific owner approval. Default manual delegation/merge and concurrency one; cost cap KES 1,000/month.
- Never put secret values in events, logs, commits, test fixtures or sandbox artifacts. Use synthetic data only in prototypes.
- Record decisions in docs/adr, evidence in docs/verification and learning in docs/learning.
- Run typecheck and tests before proposing a commit. The owner reviews and makes the first commit.

## Engineering workflow

Work with the owner in Codex CLI. The approved requirements are the source of truth, and the owner approves decisions directly.

1. Select the next ticket from the approved Engineering Implementation Plan. Verify the current checkpoint from the repository and reuse sufficient context from unchanged documents.
2. Use `architect` to prepare the design and identify architectural decisions.
3. Present the design to the owner for approval before building.
4. Use `develop` to implement one small approved increment at a time. Preserve package boundaries and avoid premature abstractions and unnecessary dependencies.
5. Verify with actual tests and reproducible evidence. Use `check` in `verify` mode when available and real PostgreSQL integration tests for database behavior. Record only results actually observed.
6. Use `check` in `review` mode when available for a separate review of the actual code and test evidence.
7. Resolve blocking findings and rerun the affected checks before proceeding.
8. Explain what was built, why it was built that way, and what the owner should understand. Keep learning explanations practical and specific.
9. Update the affected specifications, ADRs, verification reports, and learning notes.
10. Stop at meaningful checkpoints for the owner's approval before continuing.
11. The owner reviews, commits, and merges completed milestones manually.

If a relevant skill is unavailable, carry out its engineering responsibility directly.
