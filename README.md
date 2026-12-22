# stay-up

Family-friendly multiplayer bedtime game

## Development prerequisites

Use Node.js **26.15.0** and npm **11.21.3**. Verify them with
`node --version` and `npm --version` (use `npm.cmd --version` in Windows
PowerShell if it blocks the npm script wrapper).

Install the workspace dependencies from the root with `npm ci`
(`npm.cmd ci` in Windows PowerShell if needed).

## Local multiplayer (M3)

After installing dependencies, run `npm run rooms` and, in another terminal,
`npm run dev --workspace @stay-up/game -- --host 127.0.0.1 --port 5173 --strictPort`.
Open [Private rooms](http://127.0.0.1:5173/?mode=rooms), create a room,
then open the invitation in another tab on the same computer and choose Join.
Use WASD/arrows and F. The host can adjust bots within eight total seats.
This is shared free play, not networked fairy tag. A dropped tab can reconnect
for 60 seconds without reloading. Leave room releases the seat immediately.

The service uses loopback port 2567. No secrets or configuration are needed.
Stop it to remove all in-memory rooms; offline modes continue independently.
Do not expose this setup to a LAN or the internet. See the
[room boundaries](docs/m3-room-boundaries.md) and [transport decision](docs/m3-transport-decision.md).
The browser suite starts the room service automatically. Stop dev and preview servers
before running it so Vite can use its test ports. With rooms and the game
running on ports 2567 and 5173, run `node scripts/room-load.mjs` to sample
eight Chromium contexts on one machine.

## Run the bedroom playground

- Start development: `npm run dev --workspace @stay-up/game`.
- Build for production: `npm run build --workspace @stay-up/game`.
- Serve the build locally: `npm run preview --workspace @stay-up/game`.

Open the URL printed in the terminal. Use **WASD** or **arrow keys** to move,
and press **Space** to preview wand and dust. The room is single-player;
the preview does not tag or put anyone to sleep.

The moonlit room backdrop and solid furniture artwork are AI-generated.
The rug and effects are drawn in Phaser. The default character uses an
AI-generated Option B concept sprite and four-frame walk cycle; it is not
the final directional animation set. Append `?sprite=original` to view the
original Phaser-drawn character.

To try the local fairy-tag prototype, choose **Play fairy tag** below the
bedroom or append `?mode=tag`. Select a character and one to three computer
players, then use **Start / restart** to apply the selections. Move with WASD or arrow keys;
when you are the fairy, press Space near another participant to tag them. Press
F near the doorway to open or close it; bots can open it for a route or close
it when a visible fairy is on the other side.
After using the setup controls, click the game canvas or move focus away from
the controls to return keyboard input to the game.
After a tag, the tagged player rests for two seconds before becoming the
fairy; movement and tagging are paused during that rest. Tag is free play
with no timer or winner. This prototype is under active
development; the fairy artwork and bot navigation are not final.

The wardrobe blocks sight in fairy tag; the bed and chest do not. Areas behind
the wardrobe are dimmed, obstructed characters are hidden, and both players and
bots need a clear line of sight to tag. A fairy bot pursues the nearest visible
child and patrols when it sees no target. Hidden characters and their labels
are not drawn; hidden role and rest details are omitted from the player list.
This is a local prototype; it does not provide multiplayer information security.

Fairy tag uses a temporary two-room layout with a doorway that starts open.
Opening and closing take one second and cannot be reversed mid-transition.
The temporary door marker swings to show the transition.
The doorway allows movement, sight and wand actions until fully closed, and
becomes unobstructed as soon as it starts opening. The camera follows the human
player. This is not the final house, and multiplayer is not yet implemented.
The separate bedroom playground remains single-room.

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
npx playwright test tests/browser/two-room.spec.ts --project=development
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

# Korben house exploration preview

After starting the game, open `?mode=house` or use **Explore the house** from the playground. Move with WASD or arrow keys, press F near a doorway, and press Space to tag a visible child when you are the fairy. This early house tag preview supports one to four computer players, line-of-sight fog and layered furniture; child bots run away when they see the fairy. The established two-room game remains available separately.

To regenerate house preview artwork on Windows, run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/build-house-preview.ps1` from the repository root. The script reads the supplied v3 source package and writes background tiles and sized prop images without running the source package's scripts.
