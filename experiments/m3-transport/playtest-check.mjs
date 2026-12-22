import { chromium } from "playwright";
import assert from "node:assert/strict";

(async () => {
  const browser = await chromium.launch();
  const pages = await Promise.all([browser.newPage(), browser.newPage()]);
  const messages = [[], []], errors = [];
  try {
    pages.forEach((page, i) => {
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("websocket", (socket) => socket.on("framereceived", (event) => {
        if (typeof event.payload === "string") messages[i].push(JSON.parse(event.payload));
      }));
    });
    const port = process.env.STAYUP_PLAYTEST_PORT || "5191";
    await Promise.all(pages.map((page) => page.goto(`http://127.0.0.1:${port}/`)));
    await pages[0].getByRole("button", { name: "Create room" }).click();
    await pages[0].waitForFunction(() => document.querySelector("#code").value.length === 6);
    const code = await pages[0].locator("#code").inputValue();
    await pages[1].goto(pages[0].url());
    assert.equal(await pages[1].locator("#code").inputValue(), code, "shared link should prefill the room code");
    await pages[1].getByRole("button", { name: "Join room" }).click();
    await pages[1].getByText(/share this code/).waitFor();
    await pages[0].waitForFunction(() => document.querySelector("#status").textContent.includes("Room"));
    await new Promise((resolve) => setTimeout(resolve, 300));
    const joined = messages[0].find((message) => message.type === "joined");
    const initial = messages[0].filter((message) => message.type === "state").at(-1);
    assert.ok(initial.players.length >= 2, "second browser should appear");
    const before = initial.players.find((player) => player.id === joined.id).position;
    await pages[0].locator("canvas").click();
    await pages[0].keyboard.down("ArrowDown");
    await new Promise((resolve) => setTimeout(resolve, 400));
    await pages[0].keyboard.up("ArrowDown");
    await new Promise((resolve) => setTimeout(resolve, 150));
    const later = messages[0].filter((message) => message.type === "state").at(-1);
    const remote = messages[1].filter((message) => message.type === "state").at(-1);
    const after = later.players.find((player) => player.id === joined.id).position;
    assert.ok(after.y > before.y + 10, "keyboard should move the local player");
    assert.ok(remote.players.some((player) => player.id === joined.id && player.position.y > before.y + 10), "second browser should receive the moved player");
    await pages[0].keyboard.down("ArrowLeft");
    await pages[1].waitForFunction(() => /FPS: \d+ · Updates\/s: \d+/.test(document.querySelector("#performance").textContent));
    const deadline = Date.now() + 2000;
    while (!messages[1].some((message) => message.type === "state" && message.players.some((player) => player.id === joined.id && player.facing === -1))) {
      if (Date.now() > deadline) throw new Error("Remote player never faced left");
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    await pages[0].keyboard.up("ArrowLeft");
    assert.deepEqual(errors, []);
    console.log("PASS: two browser clients create/join and observe authoritative movement");
  } finally { await Promise.all(pages.map((page) => page.close())); await browser.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
