# stay-up

Family-friendly multiplayer bedtime game

## Development prerequisites

Use Node.js **26.15.0** and npm **11.21.3**. Verify them with
`node --version` and `npm --version` (use `npm.cmd --version` in Windows
PowerShell if it blocks the npm script wrapper).

Install the workspace dependencies from the root with `npm ci`
(`npm.cmd ci` in Windows PowerShell if needed).

## Local multiplayer

After installing dependencies, run `npm run rooms` and, in another terminal,
`npm run dev --workspace @stay-up/game -- --host 127.0.0.1 --port 5173 --strictPort`.
Open [Stay Up!](http://127.0.0.1:5173/), create a room,
then open the invitation in another tab on the same computer; it joins automatically.
A complete room code entered into the join form also joins automatically.
Each person can choose a character not held by another human. Choosing a bot's
character swaps the bot to the player's previous character. Disconnected
players keep their character during their reconnect window.
Rooms hold at most eight participants; when a human joins a full room with bots,
one bot leaves to make room. Reserved human seats are not displaced.
Use WASD/arrows and F. The host can adjust bots within eight total seats and
start Fairy Tag or return to free play. Press Space to tag while you are the
fairy. A tagged child rests for two seconds before becoming the fairy.
A dropped tab can reconnect for 60 seconds without reloading. A disconnected
fairy keeps the role during that window; if the seat leaves or expires, the
server assigns another participant. Leave room releases the seat immediately.

The service uses loopback port 2567. No secrets or configuration are needed.
Stop it to remove all in-memory rooms.
For an owner-approved trusted private-LAN playtest, first build the game with
`npm run build --workspace @stay-up/game`. In one PowerShell terminal set
`$env:STAYUP_LAN_IP = "<host-private-ip>"` and run `npm run rooms`. In another,
run `npm run preview --workspace @stay-up/game -- --host <host-private-ip> --port 5173 --strictPort`.
Open `http://<host-private-ip>:5173/` on the host, create a room and
share its invitation with devices on the same network. Stop both processes to
end the playtest. Windows firewall or Wi-Fi client isolation may prevent peers
from connecting. LAN traffic is unencrypted under the owner's playtest exception.
Do not expose this setup to the internet. See the
[room boundaries](docs/m3-room-boundaries.md) and [transport decision](docs/m3-transport-decision.md).
The browser suite starts the room service automatically. Stop LAN rooms, dev and
preview servers before running it so its LAN and Vite test ports are available.
LAN browser integration requires an assigned private IPv4 interface. With rooms and the game
running on ports 2567 and 5173, run `node scripts/room-load.mjs` to sample
eight Chromium contexts on one machine.

## Local checks

Run these commands from the repository root:

| Command                                   | Checks                                                      |
| ----------------------------------------- | ----------------------------------------------------------- |
| `npm run format:check`                    | App, tests, tool configuration, and README formatting       |
| `npm run lint`                            | JavaScript and TypeScript lint rules                        |
| `npm run typecheck`                       | Strict TypeScript for the browser app                       |
| `npm run test:unit`                       | Vitest movement, tag, bots, collision and visibility tests  |
| `npm run build --workspace @stay-up/game` | Typecheck and production build                              |
| `npm run test:browser`                    | Chromium startup and controls in development and production |

During iteration, run a relevant test file or browser project, for example:

```sh
npx vitest run tests/tag-world.test.ts
npx playwright test tests/browser/multiplayer-tag.spec.ts --project=development
```

These targeted checks do not replace the complete applicable checks before
handoff, including both development and production-preview browser coverage.

## Browser startup tests

From the repository root, run `npx playwright install chromium` after
installing dependencies, then run `npm run test:browser`. Playwright
starts its own dev server and builds and serves a production preview.
In Windows PowerShell, use `npx.cmd` and `npm.cmd` if script wrappers are blocked.

CI serves the output from its earlier Build step instead of rebuilding it.
To do the same locally, build after the last build-affecting change and run the
browser tests only if that build succeeds:

```sh
npm run build --workspace @stay-up/game && PLAYWRIGHT_USE_EXISTING_BUILD=1 npm run test:browser
```

In PowerShell, run the build first; only after it succeeds, use
`$env:PLAYWRIGHT_USE_EXISTING_BUILD = "1"` and run `npm run test:browser`.
Remove the setting afterward with
`Remove-Item Env:PLAYWRIGHT_USE_EXISTING_BUILD`. Rebuild before rerunning
production-preview tests whenever source or other build inputs change. The
build includes typechecking; report the build result as typecheck evidence
when it ran against the same final inputs. This does not change CI's checks.

To reproduce the dependency gate locally, run
`npm audit --audit-level=high --include=dev`.

## Contributing

See the [contributor guide](./CONTRIBUTING.md) for the OpenSpec workflow and
review requirements.

Report vulnerabilities privately using the [security policy](./SECURITY.md).

## House artwork

To regenerate house preview artwork on Windows, run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/build-house-preview.ps1` from the repository root. The script reads the supplied v3 source package and writes background tiles and sized prop images without running the source package's scripts.
