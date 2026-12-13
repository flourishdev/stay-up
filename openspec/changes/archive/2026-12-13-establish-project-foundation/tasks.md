# Tasks

## 1. Runtime and workspace

- [x] 1.1 Record the owner-approved Node/npm baseline in repository metadata and setup guidance; verify both reported versions match the decision.
- [x] 1.2 Create the root npm workspace and the single browser app package, pin direct dependencies, and commit the lockfile as part of the eventual change; verify a clean `npm ci` leaves it unchanged.

## 2. Browser startup and local checks

- [x] 2.1 Create a minimal Phaser scene and Vite entry point under strict TypeScript; verify the dev server and locally served production output show a ready state after scene startup.
- [x] 2.2 Add Playwright coverage for both startup paths and fail on uncaught runtime errors; verify both scenarios pass in headless Chromium.
- [x] 2.3 Wire format, lint, typecheck, and Vitest commands; execute each locally and add unit coverage for any non-rendering behavior introduced. Disclose if there are no applicable unit cases.
- [x] 2.4 Expand the README with M0 scope, prerequisites, install, launch, and check commands; verify the instructions from a fresh checkout.

## 3. Contributor workflow and CI

- [x] 3.1 Add contributor guidance for OpenSpec, QA, fresh review, and owner approval; verify it describes the installed workflow without assuming a global OpenSpec command.
- [x] 3.2 Add a security policy after the owner approves a monitored private reporting channel; verify the guidance directs sensitive reports away from public issues.
- [x] 3.3 Configure GitHub Actions for pull requests and main pushes using the approved runtime, lockfile install, and all required checks; verify trigger and permission settings and capture a real workflow result when authorized.
- [x] 3.4 Obtain fresh implementation review and focused dependency and CI-permission review; record findings, resolve blockers, and rerun affected checks before requesting owner acceptance.

## Review closeout

The independent M0 review found no critical or high-severity issues. It
identified a missing high/critical dependency audit gate and a production
smoke test that rebuilt instead of using CI's output. [PR #2](https://github.com/flourishdev/stay-up/pull/2)
resolved both findings, passed [GitHub Actions](https://github.com/flourishdev/stay-up/actions/runs/49152823640),
and was reviewed and merged.
