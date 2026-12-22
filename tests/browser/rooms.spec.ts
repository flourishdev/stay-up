import { unpack } from "msgpackr";
import { ErrorCode } from "@colyseus/core";
import type { Page } from "@playwright/test";
import { version, type View } from "../../packages/shared/room";

// Only decode application views. Never retain credential-bearing handshakes.
function capture(page: Page) {
  const views: View[] = [];
  page.on("websocket", (socket) =>
    socket.on("framereceived", ({ payload }) => {
      if (
        typeof payload === "string" ||
        payload[0] !== 13 ||
        payload[1] !== 164 ||
        payload.toString("ascii", 2, 6) !== "view"
      )
        return;
      views.push(unpack(payload.subarray(6)));
    }),
  );
  return views;
}
import { test, expect } from "@playwright/test";
async function enableInterruption(page: Page) {
  await page.addInitScript(() => {
    const Native = WebSocket;
    let interrupt: () => void;
    window.WebSocket = class extends Native {
      constructor(url: string | URL, protocols?: string | string[]) {
        super(url, protocols);
        if (new URL(url).port === "2567") interrupt = () => this.close();
      }
    };
    window.addEventListener("interrupt", () => interrupt());
  });
}
test("private invite, host-only bots, interrupted movement, succession and reclaim", async ({
  browser,
  page,
  baseURL,
}) => {
  const guest = await browser.newPage();
  const local = capture(page),
    remote = capture(guest);
  try {
    await enableInterruption(page);
    await page.goto("/?mode=rooms");
    await page.getByText("Create room").click();
    await expect(page.getByRole("status")).toHaveText("You are the host.");
    const link = page.url();
    expect(link).toMatch(/\?mode=rooms&room=[A-Z2-9]{6}$/);
    await guest.goto(link);
    await expect(guest.getByRole("status")).toHaveText("Connected");
    await expect(guest.getByLabel("Bots")).toBeHidden();
    await page.getByLabel("Bots").selectOption("6");
    await page.getByLabel("Bots").selectOption("7");
    await expect(page.getByRole("status")).toContainText("unavailable");
    await expect(page.getByLabel("Bots")).toHaveValue("6");
    const identity = local.at(-1)!.self;
    await page.keyboard.down("ArrowRight");
    await expect
      .poll(
        () => remote.at(-1)?.players.find((p) => p.id === identity)?.position.x,
        { intervals: [20] },
      )
      .toBeGreaterThan(1275);
    await page.evaluate(() => window.dispatchEvent(new Event("interrupt")));
    await page.keyboard.up("ArrowRight");
    await expect
      .poll(() => remote.at(-1)?.host, { intervals: [20] })
      .toBe(true);
    const frozen = remote.at(-1)!.players.find((p) => p.id === identity)!;
    expect(frozen.moving).toBe(false);
    await expect(guest.getByRole("status")).toHaveText("You are the host.");
    await expect(page.getByRole("status")).toHaveText("Connected", {
      timeout: 10000,
    });
    await expect(page.getByLabel("Bots")).toBeHidden();
    expect(local.at(-1)?.self).toBe(identity);
    expect(
      local.at(-1)?.players.find((p) => p.id === identity)?.position,
    ).toEqual(frozen.position);
    await guest.getByText("Leave room").click();
    await expect(page.getByRole("status")).toHaveText("You are the host.");
    await page.getByText("Leave room").click();
    await guest.goto(link);
    await expect(guest.getByRole("status")).toContainText("Could not enter");
    expect(link.startsWith(String(baseURL))).toBe(true);
  } finally {
    await guest.close();
  }
});

test("eight seats: bound admission and measure camera motion during play", async ({
  page,
  browser,
}) => {
  await page.addInitScript(() => {
    const proto = CanvasRenderingContext2D.prototype;
    const translate = proto.translate;
    let previous = 0,
      started = 0,
      direction = 0;
    const samples: number[] = [];
    window.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        started = performance.now();
        direction = e.key === "ArrowRight" ? 1 : -1;
      }
    });
    proto.translate = function (x, y) {
      if (x < 0 && y < 0 && this.canvas.isConnected) {
        if (started && (previous - x) * direction > 0.01) {
          samples.push(performance.now() - started);
          started = 0;
          this.canvas.dataset.samples = JSON.stringify(samples);
        }
        previous = x;
      }
      return translate.call(this, x, y);
    };
  });
  await page.goto("/?mode=rooms");
  await page.getByText("Create room").click();
  await expect(page.getByRole("status")).toHaveText("You are the host.");
  await page.getByLabel("Bots").selectOption("7");
  await expect(page.getByLabel("Bots")).toHaveValue("7");
  const guest = await browser.newPage();
  try {
    await guest.goto(page.url());
    await expect(guest.getByRole("status")).toHaveText("Connected");
    await expect(page.getByLabel("Bots")).toHaveValue("6");
    await guest.getByText("Leave room").click();
    await page.getByLabel("Bots").selectOption("7");
    await expect(page.getByLabel("Bots")).toHaveValue("7");
    await page.bringToFront();
    for (let i = 0; i < 20; i++) {
      const key = i % 2 ? "ArrowLeft" : "ArrowRight";
      await page.keyboard.down(key);
      await page.waitForFunction(
        (n) =>
          JSON.parse(document.querySelector("canvas")?.dataset.samples ?? "[]")
            .length > n,
        i,
        { timeout: 2000 },
      );
      await page.keyboard.up(key);
    }
    const samples: number[] = JSON.parse(
      (await page.locator("canvas").getAttribute("data-samples")) ?? "[]",
    );
    samples.sort((a, b) => a - b);
    console.log(
      "Eight seats, one browser + seven bots:",
      await page.locator("#meter").innerText(),
      "input-to-camera p50/p95 ms",
      samples[9],
      samples[18],
    );
    await page.getByText("Leave room").click();
  } finally {
    await guest.close();
  }
});

test("a ninth human cannot join a room with eight human seats", async ({
  page,
  browser,
}) => {
  const guests: Page[] = [];
  try {
    await page.goto("/?mode=rooms");
    await page.getByText("Create room").click();
    await expect(page.getByRole("status")).toHaveText("You are the host.");
    const invitation = page.url();
    for (let i = 0; i < 7; i++) {
      const guest = await browser.newPage();
      guests.push(guest);
      const admission = guest.waitForResponse((response) =>
        response.url().includes("/matchmake/joinById/"),
      );
      await guest.goto(invitation);
      const response = await admission;
      expect(response.status(), `Guest ${i + 1} admission HTTP status`).toBe(
        200,
      );
      await expect(
        guest.getByRole("status"),
        `Guest ${i + 1} should join an available human seat`,
      ).toHaveText("Connected");
    }
    const extra = await browser.newPage();
    guests.push(extra);
    await extra.goto(invitation);
    await expect(extra.getByRole("status")).toContainText("Could not enter");
  } finally {
    await Promise.all(guests.map((guest) => guest.close()));
  }
});
test("matchmaking rejects untrusted origins, stale versions and oversized requests", async ({
  request,
  baseURL,
}) => {
  const endpoint = "http://127.0.0.1:2567/matchmake/create/house";
  for (const [origin, data, status] of [
    ["https://invalid.example", { version }, 403],
    [baseURL, { version: "old" }, 400],
    [baseURL, { version: "x".repeat(1100) }, 429],
  ] as const) {
    const result = await request.post(endpoint, {
      headers: { origin: String(origin) },
      data,
    });
    expect(result.status()).toBe(status);
  }
});

test("concealed avatar is omitted when moving behind the refrigerator", async ({
  page,
  browser,
}) => {
  const other = await browser.newPage();
  await enableInterruption(other);
  const local = capture(page),
    remote = capture(other);
  try {
    await page.goto("/?mode=rooms");
    await page.getByText("Create room").click();
    await expect(page.getByRole("status")).toHaveText("You are the host.");
    await other.goto(page.url());
    await expect(other.getByRole("status")).toHaveText("Connected");
    const id = local.at(-1)!.self;
    expect(remote[0].players.map((p) => p.id)).toContain(id);
    await page.keyboard.down("ArrowDown");
    await expect
      .poll(() => local.at(-1)?.players.find((p) => p.id === id)?.position.y, {
        intervals: [30],
      })
      .toBeGreaterThan(2640);
    await page.keyboard.up("ArrowDown");
    const tick = local.at(-1)!.tick;
    await expect.poll(() => remote.at(-1)?.tick).toBeGreaterThan(tick + 3);
    for (const view of remote.filter((v) => v.tick >= tick))
      expect(JSON.stringify(view)).not.toContain(id);
    const beforeResume = remote.length;
    await other.evaluate(() => window.dispatchEvent(new Event("interrupt")));
    await expect(other.getByRole("status")).toContainText("Trying");
    await expect(other.getByRole("status")).toHaveText("Connected");
    await expect
      .poll(() => remote.at(-1)?.tick)
      .toBeGreaterThan(remote[beforeResume - 1].tick + 3);
    for (const view of remote.slice(beforeResume)) {
      expect(JSON.stringify(view)).not.toContain(id);
      expect(view.self).toBe(remote[0].self);
    }
    await page.keyboard.down("ArrowUp");
    await expect
      .poll(() => remote.at(-1)?.players.map((p) => p.id))
      .toContain(id);
    await page.keyboard.up("ArrowUp");
  } finally {
    await other.close();
  }
});

test("reservations expire with and without remaining humans", async ({
  browser,
  page,
  baseURL,
}) => {
  test.setTimeout(90000);
  const hostViews = capture(page);
  const [first, second, visitor] = await Promise.all([
    browser.newPage(),
    browser.newPage(),
    browser.newPage(),
  ]);
  try {
    await page.goto("/?mode=rooms");
    await page.getByText("Create room").click();
    await expect(page.getByRole("status")).toHaveText("You are the host.");
    const link = page.url();
    await Promise.all(
      [first, second].map(async (p) => {
        await p.goto(link);
        await expect(p.getByRole("status")).toHaveText("Connected");
      }),
    );
    await page.getByLabel("Bots").selectOption("5");
    await expect.poll(() => page.getByLabel("Bots").inputValue()).toBe("5");
    const droppedAt = performance.now();
    await first.close();
    await second.getByText("Leave room").click();
    await page.getByLabel("Bots").selectOption("7");
    await expect(page.getByRole("status")).toContainText("unavailable");
    await expect(page.getByLabel("Bots")).toHaveValue("5");
    await second.goto(String(baseURL) + "/?mode=rooms");
    await second.getByText("Create room").click();
    await expect(second.getByRole("status")).toHaveText("You are the host.");
    const suspended = second.url();
    await second.close();
    // A live suspended room reserves the request, then denies it at onAuth.
    // An already disposed room would instead fail HTTP matchmaking.
    const admission = visitor.waitForResponse(
      (response) =>
        response.request().method() === "POST" &&
        response.url().includes("/matchmake/joinById/"),
    );
    await visitor.goto(suspended);
    expect((await admission).status()).toBe(200);
    await expect(visitor.getByRole("status")).toContainText("Could not enter");
    // While reserved, seven bots must be rejected. Poll the authoritative response.
    await expect
      .poll(
        async () => {
          await page.getByLabel("Bots").selectOption("7");
          if (hostViews.at(-1)?.bots === 7) return true;
          return false;
        },
        { timeout: 70000, intervals: [2000] },
      )
      .toBe(true);
    expect(performance.now() - droppedAt).toBeGreaterThanOrEqual(59000);
    const endpoint =
      "http://127.0.0.1:2567/matchmake/joinById/" +
      new URL(suspended).searchParams.get("room");
    await expect
      .poll(
        async () => {
          const res = await page.request.post(endpoint, {
            headers: { origin: String(baseURL) },
            data: { version },
          });
          return (await res.json()).code;
        },
        { timeout: 10000, intervals: [1000] },
      )
      .toBe(ErrorCode.MATCHMAKE_INVALID_ROOM_ID);
    await page.getByText("Leave room").click();
  } finally {
    await Promise.all([first, second, visitor].map((p) => p.close()));
  }
});

test("two players race the space door and cannot cross until reopening", async ({
  page,
  browser,
}) => {
  const guest = await browser.newPage();
  const clients = [page, guest].map((p) => ({ p, views: capture(p) }));
  try {
    await page.goto("/?mode=rooms");
    await page.getByText("Create room").click();
    await expect(page.getByRole("status")).toHaveText("You are the host.");
    await guest.goto(page.url());
    await expect(guest.getByRole("status")).toHaveText("Connected");
    await Promise.all(
      clients.map(async ({ p, views }) => {
        const position = () => {
          const v = views.at(-1)!;
          return v.players.find((a) => a.id === v.self)!.position;
        };
        for (const [key, goal] of [
          ["ArrowRight", 1900],
          ["ArrowUp", 1800],
          ["ArrowRight", 2418],
        ] as const) {
          await p.keyboard.down(key);
          await expect
            .poll(
              () =>
                key === "ArrowUp" ? position().y <= goal : position().x >= goal,
              { intervals: [15], timeout: 6000 },
            )
            .toBe(true);
          await p.keyboard.up(key);
        }
      }),
    );
    await Promise.all(clients.map(({ p }) => p.keyboard.press("f")));
    for (const { views } of clients)
      await expect
        .poll(() => views.at(-1)?.doors.find((d) => d.id === "space")?.fraction)
        .toBe(0);
    const views = clients[0].views;
    const start = views.at(-1)!.tick;
    await page.keyboard.down("ArrowRight");
    await expect.poll(() => views.at(-1)!.tick).toBeGreaterThan(start + 10);
    const me = () =>
      views.at(-1)!.players.find((a) => a.id === views.at(-1)!.self)!;
    expect(me().position.x).toBeLessThan(2464);
    await guest.keyboard.press("f");
    await expect
      .poll(() => me().position.x, { intervals: [20] })
      .toBeGreaterThan(2490);
    await page.keyboard.up("ArrowRight");
  } finally {
    await guest.close();
  }
});
