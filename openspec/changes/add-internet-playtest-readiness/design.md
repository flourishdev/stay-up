# Design

## Context

The M3/M4 service listens only on loopback or an assigned RFC1918 address, has strict Host and Origin checks, in-memory Colyseus rooms, a shared admission budget and an SDK-specific reconnect flow. The client derives port 2567 from the page hostname. The owner reports LAN play passed; internet hosting has not been approved for exposure.

## Goals / Non-Goals

**Goals:** Prepare locally testable Firebase Hosting and Cloud Run artifacts for project `stay-up-prod-518515`, frontend `https://stayup.flourishdev.com`, and a direct Cloud Run HTTPS/WSS room service. Preserve existing development and private LAN behavior.

**Non-Goals:** Deploying, cloud login, DNS/IAM/billing changes, real secrets, public exposure, accounts, Firestore, Redis, load balancers, distributed rooms, Firebase rewrites for multiplayer, gameplay changes or retired modes.

## Decisions

- **Runtime modes:** Introduce an explicit internet mode requiring validated `PORT`, exact frontend origin and assigned backend hostname; only that mode binds `0.0.0.0`. Validate direct managed-proxy Host behavior rather than trusting forwarded headers. Keep health probes separate. Local/LAN commands and ordinary builds remain unchanged.
- **Client:** Use an explicitly selected internet build with an HTTPS Cloud Run endpoint validated against the configured service host; browser-visible config contains no secrets and cannot be overridden via URL or storage. Direct WSS is required; no Firebase multiplayer rewrite. Firebase CSP must name the actual validated endpoint rather than silently allow arbitrary origins.
- **Admission:** The owner chose password-free access: anyone with the website link may create a room, and a room code selects a room to join. Do not add a separate host or playtest password. Enforce resource limits and room capacity server-side, including atomic room caps, bounded request rates and cleanup. Room codes are not identity credentials; reconnect ownership remains governed by the existing reservation credential.
- **Lifecycle:** Configure planned Cloud Run settings (1 vCPU, 512 MiB, 0–1 instances, 40 concurrency, 3600-second timeout, request-based billing) as proposals. Handle SIGTERM, backoff and jitter, absolute reservation expiry and restart loss. Single-process memory is intentionally non-durable; one maximum instance is not a guarantee of uninterrupted room continuity during restarts or revisions.
- **Build:** Verify Node 26.15.0 and npm 11.21.3 image compatibility and AMD64 before choosing an image; use lockfile installation, no secrets and a non-root runtime. Firebase configuration serves only built client files, with suitable caching, security headers and SPA fallback.
- **Limited-playtest risk acceptance:** The installed SDK uses reservation/session and reconnect values in WebSocket query strings. Application log redaction and WSS cannot by themselves establish what Cloud Run request logs retain. The owner accepts this potential exposure temporarily for the limited stakeholder playtest; investigate supported options and plan separately approved synthetic-only validation, and revisit before broader release. No deployment, real credentials or cloud-log inspection is authorized in this preparation.

  Evidence from installed packages: `@colyseus/sdk` 0.18.10 `src/Client.ts` sends the reconnect token in the matchmaking body and constructs WebSocket query parameters containing session and reconnection values; `@colyseus/ws-transport` 0.18.5 `src/WebSocketTransport.ts` parses them; `@colyseus/core` 0.18.30 `src/Room.ts` validates reservations and maps/rotates reconnect credentials. The initial session ID is a temporary seat-claim credential, not a public identifier. The existing client manually reconnects to avoid an SDK console log, but this cannot sanitize managed request logs. Google documents automatic Cloud Run request logs and the Cloud Logging request URL field; actual treatment of this upgrade's query remains unverified. See [Cloud Run logging](https://docs.cloud.google.com/run/docs/logging) and [LogEntry request schema](https://docs.cloud.google.com/logging/docs/reference/v2/rest/v2/LogEntry).

  The SDK also appends its configured HTTP auth token to the WebSocket URL as `_authToken` (`@colyseus/sdk/src/Client.ts`), so an SDK bearer token is not automatically a safe admission workaround. The SDK URL builder does not by itself provide a safe fix because the installed transport expects its existing values; browser WebSocket custom headers are unavailable in this transport. Experimental alternative transports and logging exclusions are not validated mitigations. The owner must approve any material change after supported options and their trade-offs are reviewed.

## Risks / Trade-offs

- [Credentials in infrastructure logs] → Owner accepts the potential risk for the limited stakeholder playtest. Assess with synthetic credentials and revisit before broader release; do not assume Cloud Logging exclusions erase collection or cover every sink.
- [Cloud Run suspension, restart, or different revision] → Enforce absolute expiry on requests, explicitly document room loss, and test reconnection; do not promise persistent rooms.
- [Shared rate limit] → A single caller may exhaust the current global budget; design bounded, fair controls without weakening existing checks and test multi-client bursts.
- [Public access] → Anyone who knows the site can create rooms or attempt to join; rate limits and the active-room cap bound resource use but do not provide private access or prevent denial of service.
- [Container/tooling availability] → If Docker or the pinned image cannot be verified locally, document exact commands and mark verification outstanding.
- [Idle rooms waste compute] → Close internet-playtest rooms after configurable human inactivity (default 15 minutes); warn one minute before closure. Bots, heartbeats and updates do not count as human activity. Use absolute elapsed time, separate from reconnect reservations.

## Migration Plan

Implement and review only repository-local changes on an approved branch. CI uses synthetic inputs and no cloud credentials. A separate owner-authorized step would provision, configure DNS and deploy after blockers and cost decisions are resolved. Rollback stops the Cloud Run service and restores previous Firebase Hosting release; rooms are lost on shutdown.
