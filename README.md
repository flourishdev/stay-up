# stay-up

Family-friendly multiplayer bedtime game

## Development prerequisites

Use Node.js **26.15.0** and npm **11.21.3**. Verify them with
`node --version` and `npm --version` (use `npm.cmd --version` in Windows
PowerShell if it blocks the npm script wrapper).

Install the workspace dependencies from the root with `npm ci`
(`npm.cmd ci` in Windows PowerShell if needed).

## Run the M0 startup scene

M0 verifies that the Phaser client starts locally in development and from a
production build. It does not include gameplay or a backend.

- Start development: `npm run dev --workspace @stay-up/game`.
- Build for production: `npm run build --workspace @stay-up/game`.
- Serve the build locally: `npm run preview --workspace @stay-up/game`.

Open the URL printed in the terminal. The page displays **Ready** when
the Phaser scene starts.

## Local checks

Run these commands from the repository root:

| Command                                   | Checks                                                          |
| ----------------------------------------- | --------------------------------------------------------------- |
| `npm run format:check`                    | App, tests, tool configuration, and README formatting           |
| `npm run lint`                            | JavaScript and TypeScript lint rules                            |
| `npm run typecheck`                       | Strict TypeScript for the browser app                           |
| `npm run test:unit`                       | Vitest unit tests (no unit cases yet; startup is covered below) |
| `npm run build --workspace @stay-up/game` | Typecheck and production build                                  |
| `npm run test:browser`                    | Chromium startup in development and production                  |

## Browser startup tests

From the repository root, run `npx playwright install chromium` after
installing dependencies, then run `npm run test:browser`. Playwright
starts its own dev server and builds and serves a production preview.
In Windows PowerShell, use `npx.cmd` and `npm.cmd` if script wrappers are blocked.

CI serves the output from its earlier Build step instead of rebuilding it.
To reproduce the dependency gate locally, run
`npm audit --audit-level=high --include=dev`.

## Contributing

See the [contributor guide](./CONTRIBUTING.md) for the OpenSpec workflow and
review requirements.

Report vulnerabilities privately using the [security policy](./SECURITY.md).
