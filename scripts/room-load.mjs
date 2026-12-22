// Run against the local rooms preview with no competing browser tests.
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch();
try {
  const pages = await Promise.all(
    Array.from({ length: 8 }, () => browser.newPage()),
  );
  const [host, ...guests] = pages;
  await host.addInitScript(() => {
    const proto = CanvasRenderingContext2D.prototype,
      translate = proto.translate;
    let x = 0,
      start = 0,
      sign = 0;
    const samples = [];
    window.addEventListener("keydown", (e) => {
      start = performance.now();
      sign = e.key === "ArrowRight" ? 1 : -1;
    });
    proto.translate = function (a, b) {
      if (this.canvas.isConnected && a < 0 && b < 0) {
        if (start && (x - a) * sign > 0.01) {
          samples.push(performance.now() - start);
          start = 0;
          this.canvas.dataset.samples = JSON.stringify(samples);
        }
        x = a;
      }
      return translate.call(this, a, b);
    };
  });
  await host.goto("http://127.0.0.1:5173/?mode=rooms");
  await host.locator("#create").click();
  await host.getByText("You are the host.").waitFor();
  await Promise.all(
    guests.map(async (p) => {
      await p.goto(host.url());
      await p.getByText("Join room").click();
      await p
        .getByText("Connected", { exact: true })
        .waitFor({ timeout: 10000 });
    }),
  );
  await Promise.all(
    pages.map((p) =>
      p.waitForFunction(() =>
        /Updates\/s: [1-9]/.test(document.querySelector("#meter").textContent),
      ),
    ),
  );
  await host.bringToFront();
  for (let i = 0; i < 40; i++) {
    const key = i % 2 ? "ArrowLeft" : "ArrowRight";
    await host.keyboard.down(key);
    await host.waitForFunction(
      (n) =>
        JSON.parse(document.querySelector("canvas").dataset.samples ?? "[]")
          .length > n,
      i,
      { timeout: 3000 },
    );
    await host.keyboard.up(key);
  }
  const values = JSON.parse(
    await host.locator("canvas").getAttribute("data-samples"),
  ).sort((a, b) => a - b);
  assert.equal(values.length, 40);
  console.log(
    "Eight independent contexts:",
    await host.locator("#meter").innerText(),
    "p50/p95 ms",
    values[19],
    values[37],
  );
  for (const p of guests) await p.locator("#leave").click();
  await host.locator("#leave").click();
} finally {
  await browser.close();
}
