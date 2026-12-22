import { test, expect, type Page } from "@playwright/test";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { createReadStream, existsSync } from "node:fs";
import { networkInterfaces } from "node:os";
import { createConnection } from "node:net";
import { extname, resolve, sep } from "node:path";
import { unpack } from "msgpackr";
import type { View } from "../../packages/shared/room";

function privateLanAddress(): string {
  const addresses = Object.values(networkInterfaces()).flatMap(
    (list) => list ?? [],
  );
  const address = addresses.find((entry) => {
    if (entry.internal || entry.family !== "IPv4") return false;
    const parts = entry.address.split(".").map(Number);
    return (
      parts[0] === 10 ||
      (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
      (parts[0] === 192 && parts[1] === 168)
    );
  });
  if (!address)
    throw new Error(
      "LAN integration requires an assigned private IPv4 interface",
    );
  return address.address;
}

function capture(page: Page): View[] {
  const views: View[] = [];
  page.on("websocket", (socket) =>
    socket.on("framereceived", ({ payload }) => {
      if (
        typeof payload !== "string" &&
        payload[0] === 13 &&
        payload[1] === 164 &&
        payload.toString("ascii", 2, 6) === "view"
      )
        views.push(unpack(payload.subarray(6)));
    }),
  );
  return views;
}

function deniedUpgrade(
  ip: string,
  host: string,
  origin: string,
  path: string,
): Promise<boolean> {
  return new Promise((done, reject) => {
    const socket = createConnection({ host: ip, port: 2567 });
    let response = "";
    socket.setTimeout(3000, () => {
      socket.destroy();
      reject(new Error("WebSocket rejection timed out"));
    });
    socket.on("connect", () =>
      socket.write(
        `GET ${path}?dummy=1 HTTP/1.1\r\nHost: ${host}\r\nOrigin: ${origin}\r\nConnection: Upgrade\r\nUpgrade: websocket\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n\r\n`,
      ),
    );
    socket.on("data", (chunk) => {
      response += chunk.toString();
      if (response.startsWith("HTTP/1.1 101")) socket.destroy();
    });
    socket.on("close", () => done(!response.startsWith("HTTP/1.1 101")));
    socket.on("error", () => done(true));
  });
}

test("private LAN address supports rooms, filtered origins and reconnect", async ({
  page,
  browser,
  request,
}) => {
  test.setTimeout(45000);
  const ip = privateLanAddress();
  const dist = resolve("apps/game/dist");
  const web = createServer((req, res) => {
    const path = new URL(req.url ?? "/", "http://local.invalid").pathname;
    const file = resolve(dist, `.${path === "/" ? "/index.html" : path}`);
    if (!file.startsWith(`${dist}${sep}`) || !existsSync(file))
      return void res.writeHead(404).end();
    const mime: Record<string, string> = {
      ".html": "text/html",
      ".js": "text/javascript",
      ".css": "text/css",
      ".png": "image/png",
    };
    res.setHeader(
      "content-type",
      mime[extname(file)] ?? "application/octet-stream",
    );
    createReadStream(file).pipe(res);
  });
  await new Promise<void>((done, reject) =>
    web.once("error", reject).listen(0, ip, () => done()),
  );
  const address = web.address();
  if (!address || typeof address === "string")
    throw new Error("No LAN web port");
  const origin = `http://${ip}:${address.port}`;
  const child = spawn(process.execPath, ["apps/server/start.mjs"], {
    env: {
      ...process.env,
      STAYUP_LAN_IP: ip,
      STAYUP_WEB_PORT: String(address.port),
      STAYUP_ROOM_PORT: "2567",
    },
    stdio: "ignore",
  });
  const guest = await browser.newPage();
  try {
    await expect
      .poll(
        async () => {
          try {
            return (await request.get(`http://${ip}:2567/health`)).status();
          } catch {
            return 0;
          }
        },
        { timeout: 15000 },
      )
      .toBe(200);
    expect(
      (
        await request.get(`http://${ip}:2567/health`, {
          headers: { host: "attacker.invalid:2567" },
        })
      ).status(),
    ).toBe(403);
    expect(
      (
        await request.post(`http://${ip}:2567/matchmake/create/house`, {
          headers: { origin: "http://attacker.invalid" },
          data: {},
        })
      ).status(),
    ).toBe(403);
    await page.addInitScript(() => {
      const Native = WebSocket;
      let interrupt: (() => void) | undefined;
      window.WebSocket = class extends Native {
        constructor(url: string | URL, protocols?: string | string[]) {
          super(url, protocols);
          if (new URL(url).port === "2567") interrupt = () => this.close();
        }
      };
      window.addEventListener("interrupt-lan", () => interrupt?.());
    });
    let webSocketPath = "";
    page.on("websocket", (socket) => {
      webSocketPath = new URL(socket.url()).pathname;
    });
    const views = capture(page),
      other = capture(guest);
    await page.goto(`${origin}/?mode=rooms`);
    await page.getByText("Create room").click();
    await expect(page.getByRole("status")).toHaveText("You are the host.");
    expect(webSocketPath).not.toBe("");
    expect(await deniedUpgrade(ip, `${ip}:2567`, origin, webSocketPath)).toBe(
      false,
    );
    expect(
      await deniedUpgrade(
        ip,
        `${ip}:2567`,
        "http://attacker.invalid",
        webSocketPath,
      ),
    ).toBe(true);
    expect(
      await deniedUpgrade(ip, "attacker.invalid:2567", origin, webSocketPath),
    ).toBe(true);
    expect(new URL(page.url()).host).toBe(new URL(origin).host);
    expect(new URL(page.url()).searchParams.get("room")).toMatch(
      /^[A-HJ-NP-Z2-9]{6}$/,
    );
    await guest.goto(page.url());
    await expect(guest.getByRole("status")).toHaveText("Connected");
    const id = views.at(-1)!.self;
    await page.keyboard.down("ArrowRight");
    await expect
      .poll(() => other.at(-1)?.players.find((p) => p.id === id)?.position.x)
      .toBeGreaterThan(1275);
    await page.evaluate(() => window.dispatchEvent(new Event("interrupt-lan")));
    await page.keyboard.up("ArrowRight");
    await expect(guest.getByRole("status")).toHaveText("You are the host.");
    await expect(page.getByRole("status")).toHaveText("Connected", {
      timeout: 10000,
    });
    expect(views.at(-1)?.self).toBe(id);
  } finally {
    await guest.close();
    child.kill();
    await new Promise<void>((done) => web.close(() => done()));
  }
});
