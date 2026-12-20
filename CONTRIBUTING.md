# Contributing to Stay Up!

Start with the [README](./README.md) for setup and local checks. Read the
[product scope](./PRODUCT.md), [architecture](./ARCHITECTURE.md), and
[engineering instructions](./AGENTS.md) before changing behavior. Consult
the [art direction](./ART_DIRECTION.md) for visual or UX changes.

## Plan and implement a change

1. Check the current milestone, related issue, and existing OpenSpec change.
   Link the issue to the spec rather than copying the requirements into it.
2. For new behavior or material changes, draft an OpenSpec proposal, design,
   requirements with testable scenarios, and tasks. Get product-owner
   approval before implementation. For routine fixes within approved scope,
   state the plan and proceed when authorized.
3. Apply only the approved tasks. Add or update tests for behavior changes
   and regressions, update affected docs, and mark tasks complete only after
   verification.
4. After acceptance, archive the completed change using the installed
   OpenSpec workflow. Check the CLI help before archiving.

From the repository root, use the pinned OpenSpec CLI without a global install.
Replace `CHANGE_NAME` with the change ID:

```sh
npx --yes --package=@fission-ai/openspec@2.4.1 -- openspec list
npx --yes --package=@fission-ai/openspec@2.4.1 -- openspec status --change CHANGE_NAME
npx --yes --package=@fission-ai/openspec@2.4.1 -- openspec instructions apply --change CHANGE_NAME --json
npx --yes --package=@fission-ai/openspec@2.4.1 -- openspec validate CHANGE_NAME --strict
```

In Windows PowerShell, use `npx.cmd` if script wrappers are blocked.
For agent-assisted work, use `openspec-propose` to draft a change and
`openspec-apply-change` to work through the approved tasks.
Follow the installed workflow's refresh requirements: the current apply skill
requires rerunning apply instructions after each completed task. Reuse previously
retrieved context where still current and the workflow permits it; refresh it
when resuming, the relevant state changes, or the workflow requires it.

## Verify and request review

- Run the [local checks](./README.md#local-checks) relevant to the change.
  Report the exact commands, results, and anything that could not run. QA
  should check the acceptance criteria, including relevant failure paths.
- Request a fresh reviewer who did not implement the change. Give them the
  approved scope, actual diff or checkout (including any untracked files),
  and test results. Ask for findings with severity, file and line, impact,
  and a recommendation. If delegated access fails, use a separate local review
  session on the same checkout; don't substitute self-review.
- Request focused security review for dependency, security boundary,
  networking, identity, privacy, or deployment changes. Resolve critical
  and high findings before merge; resolve medium and low findings or record
  the owner's explicit acceptance. Reverify fixes and re-review material changes.
- In the pull request, link the issue and spec and summarize checks, review
  findings, and remaining risks. Required CI must pass and the product owner
  must authorize merge. A local pass or agent review alone is not approval.

## Optional efficiency evidence

For comparable tasks, record the following in the handoff when reliable data
is available. Omit unavailable values; do not estimate them as measurements.
Keep secrets and sensitive information out of the record.

- Scope and environment: task, revision, and relevant tool/model versions.
- Usage: total tokens across the workflow, elapsed time, and tool calls, if reported.
- Delegation and retries: review contexts used and material retries, with reasons.
- Validation: commands, results, and checks not run; note substantive changes
  made after a check. Link review findings and remaining risks.

Compare similar tasks and report measured results separately from estimates.
This record does not replace the review, security, testing, or approval gates.
