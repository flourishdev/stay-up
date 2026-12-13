# Design

## Context

The repository has an initialized OpenSpec project and product documentation, but no app, manifests, tests, or CI. See [proposal.md](./proposal.md) for scope.

## Goals / Non-Goals

**Goals:** Prove repository setup, TypeScript, engine startup, and quality gates in one thin browser app.

**Non-Goals:** No gameplay or art pipeline, shared simulation package, backend, networking, or deployment.

## Decisions

- **Workspace layout:** Use a single npm workspace app at `apps/game` and one root lockfile. A root-only app is slightly simpler today, but the workspace follows the agreed direction without requiring empty packages.
- **Browser stack:** Start with Phaser 3.90.0, Vite 8.4.2, and strict TypeScript 6.0.3. Compare Phaser 4 before M1 if compatibility or maintenance makes Phaser 3 unsuitable; don't silently switch engine majors. TypeScript 7 is outside the published TypeScript ESLint peer range for the proposed toolchain.
- **Verification:** Use Vitest 5.1.2, Playwright 1.66.0 with Chromium, ESLint 10.17.0, TypeScript ESLint 8.75.0, and Prettier 3.10.2. Exercise the actual Phaser startup via a visible ready state, not just an HTTP response or a static heading. Test real non-rendering app behavior with Vitest where present; if the app has no such logic, keep the command wired, disclose zero cases, and rely on the browser test for startup rather than add a vacuous unit test.
- **CI and review:** GitHub Actions runs the same checks as contributors, on pull requests and main pushes, with minimal permissions and no deploy credentials. Use the existing OpenSpec 2.4.1 workflow, an independent review of the implementation diff, and focused dependency and CI-permission review.
- **Runtime:** The owner approved Node 26.15.0 with npm 11.21.3, matching the local installation. Node 24.24.0 was the alternative. Use the approved versions locally and in CI; verify clean install, build, and Chromium startup on that baseline.

## Risks / Trade-offs

- Published version ranges do not establish end-to-end compatibility → prove it on the approved Node pin and review dependency provenance, licenses, and known vulnerabilities before accepting the lockfile.
- A browser smoke test is not broad desktop compatibility coverage → document Chromium as the initial automated target; leave the full browser matrix for later.
- A published security route may not actually be monitored → obtain the owner's approval for the private channel before documenting it as active.

## Migration Plan

There is no deployed client or persisted data to migrate. Land the foundation through normal review and CI; revert the foundation change if necessary without affecting any live service.
