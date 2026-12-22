import { expect, test, type Page } from "@playwright/test";
import { unpack } from "msgpackr";
import type { View } from "../../packages/shared/room";

// Retain only public per-player views, not credential-bearing handshakes.
function capture(page: Page) {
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

test("room links and entered codes join automatically; everyone selects their own character", async ({
  page: host,
  browser,
}) => {
  const guest = await browser.newPage();
  const typed = await browser.newPage();
  const hostViews = capture(host),
    guestViews = capture(guest);
  try {
    await guest.addInitScript(() => {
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
    await host.goto("/?mode=rooms");
    await host.getByText("Create room").click();
    await expect(host.getByRole("status")).toHaveText("You are the host.");
    const invitation = host.url();
    const code = new URL(invitation).searchParams.get("room")!;

    await guest.goto(invitation);
    await expect(guest.getByRole("status")).toHaveText("Connected");
    await typed.goto("/?mode=rooms");
    await typed.getByLabel("Room code").fill(code.toLowerCase());
    await expect(typed.getByRole("status")).toHaveText("Connected");

    const hostId = hostViews.at(-1)!.self;
    const guestId = guestViews.at(-1)!.self;
    await host.getByLabel("Character").selectOption("sky");
    await guest.getByLabel("Character").selectOption("dino");
    await expect
      .poll(
        () =>
          hostViews.at(-1)?.players.find((p) => p.id === hostId)?.appearance,
      )
      .toBe("sky");
    await expect
      .poll(
        () =>
          hostViews.at(-1)?.players.find((p) => p.id === guestId)?.appearance,
      )
      .toBe("dino");
    await expect
      .poll(
        () =>
          guestViews.at(-1)?.players.find((p) => p.id === hostId)?.appearance,
      )
      .toBe("sky");
    await guest.getByLabel("Character").selectOption("sky");
    await expect(guest.getByRole("status")).toContainText(
      "Character unavailable",
    );
    await expect(guest.getByLabel("Character")).toHaveValue("dino");
    await host.getByText("Start fairy tag").click();
    await expect(host.locator("#tag-status")).toContainText(
      "You are the fairy",
    );
    await host.getByLabel("Character").selectOption("berry");
    await expect
      .poll(
        () =>
          hostViews.at(-1)?.players.find((p) => p.id === hostId)?.appearance,
      )
      .toBe("berry");

    await guest.evaluate(() => window.dispatchEvent(new Event("interrupt")));
    await expect(guest.getByRole("status")).toContainText("Trying");
    await expect(guest.getByRole("status")).toHaveText("Connected");
    await expect(guest.getByLabel("Character")).toHaveValue("dino");
    await guest.getByText("Leave room").click();
    await expect(guest).not.toHaveURL(/room=/);
  } finally {
    await guest.close();
    await typed.close();
  }
});

test("invalid and unavailable codes remain retryable", async ({ page }) => {
  await page.goto("/?mode=rooms&room=BAD!");
  await expect(page.getByRole("status")).toContainText("Invalid room code");
  await expect(page.getByRole("button", { name: "Join room" })).toBeVisible();
  await page.getByLabel("Room code").fill("AAAAAA");
  await expect(page.getByRole("status")).toContainText("Could not enter");
  await expect(page).not.toHaveURL(/room=/);
  await page.getByRole("button", { name: "Join room" }).click();
  await expect(page.getByRole("status")).toContainText("Could not enter");
});

test("a player can choose a bot's character when all eight seats are occupied", async ({
  page,
  browser,
}) => {
  const views = capture(page);
  await page.goto("/?mode=rooms");
  await page.getByText("Create room").click();
  await expect(page.getByRole("status")).toHaveText("You are the host.");
  await page.getByLabel("Bots").selectOption("7");
  await expect.poll(() => views.at(-1)?.bots).toBe(7);
  const self = views.at(-1)!.self;
  await page.getByLabel("Character").selectOption("berry");
  await expect
    .poll(() => views.at(-1)?.players.find((p) => p.id === self)?.appearance)
    .toBe("berry");
  const visible = views.at(-1)!.players.map((p) => p.appearance);
  expect(new Set(visible).size).toBe(visible.length);
  for (const id of ["sky", "dino", "berry"]) {
    const response = await page.request.get(`/art/${id}-new-sheet.png`);
    expect(response.ok()).toBe(true);
    expect(response.headers()["content-type"]).toContain("image/png");
  }
  const guest = await browser.newPage();
  try {
    await guest.goto(page.url());
    await expect(guest.getByRole("status")).toHaveText("Connected");
    await expect.poll(() => views.at(-1)?.bots).toBe(6);
    await expect(page.getByLabel("Bots")).toHaveValue("6");
  } finally {
    await guest.close();
  }
});
