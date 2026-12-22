import { expect, test, type Page } from "@playwright/test";
import { unpack } from "msgpackr";
import type { View } from "../../packages/shared/room";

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

test("hidden witness receives no tag event or reconnect replay", async ({
  page: host,
  browser,
}) => {
  test.setTimeout(45000);
  const actor = await browser.newPage();
  const target = await browser.newPage();
  await host.addInitScript(() => {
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
  const hv = capture(host),
    av = capture(actor),
    tv = capture(target);
  try {
    await host.goto("/?mode=rooms");
    await host.getByText("Create room").click();
    await expect(host.getByRole("status")).toHaveText("You are the host.");
    for (const guest of [actor, target]) {
      await guest.goto(host.url());
      await expect(guest.getByRole("status")).toHaveText("Connected");
    }
    const hostId = hv.at(-1)!.self,
      actorId = av.at(-1)!.self,
      targetId = tv.at(-1)!.self;
    await host.getByText("Start fairy tag").click();
    await expect.poll(() => hv.at(-1)?.mode).toBe("tag");
    await actor.keyboard.down("ArrowLeft");
    await expect
      .poll(
        () => av.at(-1)?.players.find((p) => p.id === actorId)?.position.x,
        { intervals: [20] },
      )
      .toBeLessThan(1320);
    await actor.keyboard.up("ArrowLeft");
    await host.locator("canvas").focus();
    await host.keyboard.press("Space");
    await expect
      .poll(() => av.at(-1)?.players.find((p) => p.id === actorId)?.fairy)
      .toBe(true);
    await host.keyboard.down("ArrowDown");
    await expect
      .poll(() => hv.at(-1)?.players.find((p) => p.id === hostId)?.position.y)
      .toBeGreaterThan(2640);
    await host.keyboard.up("ArrowDown");
    await actor.keyboard.down("ArrowRight");
    await expect
      .poll(
        () => av.at(-1)?.players.find((p) => p.id === actorId)?.position.x,
        { intervals: [20] },
      )
      .toBeGreaterThan(1480);
    await actor.keyboard.up("ArrowRight");
    // Wait for a post-movement view and use its tick as the assertion boundary.
    const actorStopped = av.at(-1)!.tick;
    await expect.poll(() => hv.at(-1)?.tick).toBeGreaterThan(actorStopped + 3);
    const latestActor = av.at(-1)!.players.find((p) => p.id === actorId)!;
    const latestHost = hv.at(-1)!.players.find((p) => p.id === hostId)!;
    expect(
      hv.at(-1)?.players.some((p) => p.id === actorId),
      `witness ${JSON.stringify(latestHost.position)}, actor ${JSON.stringify(latestActor.position)}`,
    ).toBe(false);
    const firstTick = hv.at(-1)!.tick;
    const beforeTarget = tv.length;
    await actor.locator("canvas").focus();
    await actor.keyboard.press("Space");
    await expect
      .poll(() => tv.at(-1)?.players.find((p) => p.id === targetId)?.fairy)
      .toBe(true);
    await expect
      .poll(() =>
        tv.slice(beforeTarget).some((view) => (view.effects?.length ?? 0) > 0),
      )
      .toBe(true);
    await expect.poll(() => hv.at(-1)?.tick).toBeGreaterThan(firstTick + 3);
    for (const view of hv.filter((view) => view.tick > firstTick)) {
      expect(JSON.stringify(view)).not.toContain(actorId);
      expect(view.effects ?? []).toEqual([]);
    }
    const resumeTick = hv.at(-1)!.tick;
    await host.evaluate(() => window.dispatchEvent(new Event("interrupt")));
    await expect(host.getByRole("status")).toContainText("Trying");
    await expect(host.getByRole("status")).toHaveText("Connected");
    await expect.poll(() => hv.at(-1)?.tick).toBeGreaterThan(resumeTick + 3);
    for (const view of hv.filter((view) => view.tick > resumeTick)) {
      expect(JSON.stringify(view)).not.toContain(actorId);
      expect(view.effects ?? []).toEqual([]);
    }
  } finally {
    await actor.close();
    await target.close();
  }
});
