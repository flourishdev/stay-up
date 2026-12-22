import { expect, test, type Page } from "@playwright/test";
import { unpack } from "msgpackr";
import type { View } from "../../packages/shared/room";

// Capture only replacement views, not reconnect credentials.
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

test("disconnected fairy retains role while host transfers and rejoins", async ({
  page,
  browser,
}) => {
  const guest = await browser.newPage();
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
  const hostViews = capture(page);
  const guestViews = capture(guest);
  try {
    await page.goto("/?mode=rooms");
    await page.getByRole("button", { name: "Create room" }).click();
    await expect(page.getByRole("status")).toHaveText("You are the host.");
    await guest.goto(page.url());
    await expect(guest.getByRole("status")).toHaveText("Connected");
    await page.getByRole("button", { name: "Start fairy tag" }).click();
    await expect(page.locator("#tag-status")).toContainText(
      "You are the fairy",
    );
    const fairyId = hostViews.at(-1)!.self;
    await expect
      .poll(
        () => guestViews.at(-1)?.players.find((p) => p.id === fairyId)?.fairy,
      )
      .toBe(true);

    await page.keyboard.down("ArrowRight");
    await expect
      .poll(
        () => guestViews.at(-1)?.players.find((p) => p.id === fairyId)?.moving,
      )
      .toBe(true);
    await page.evaluate(() => window.dispatchEvent(new Event("interrupt")));
    await page.keyboard.up("ArrowRight");
    await expect(guest.getByRole("status")).toHaveText("You are the host.");
    const frozen = guestViews.at(-1)!.players.find((p) => p.id === fairyId)!;
    expect(frozen.fairy).toBe(true);
    expect(frozen.moving).toBe(false);
    await expect(page.getByRole("status")).toHaveText("Connected", {
      timeout: 10000,
    });
    await expect(page.locator("#tag-status")).toContainText(
      "You are the fairy",
    );
    expect(hostViews.at(-1)?.self).toBe(fairyId);
    expect(
      hostViews.at(-1)?.players.find((p) => p.id === fairyId)?.position,
    ).toEqual(frozen.position);
    expect(
      guestViews.at(-1)?.players.find((p) => p.id === fairyId)?.fairy,
    ).toBe(true);
    await expect(
      guest.getByRole("button", { name: "Return to free play" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Return to free play" }),
    ).toBeHidden();
  } finally {
    await guest.close();
  }
});
