import layout from "./house-data/layout.json";
import type { View, Point } from "../../../packages/shared/room";
export function renderer(canvas: HTMLCanvasElement, metrics: HTMLElement) {
  const ctx = canvas.getContext("2d")!;
  const fog = document.createElement("canvas");
  fog.width = 800;
  fog.height = 510;
  const fogContext = fog.getContext("2d")!;
  const images = new Map<string, HTMLImageElement>();
  let frameCount = 0,
    updateCount = 0,
    lastMetrics = performance.now(),
    old = lastMetrics,
    clock = 0;
  let current: View | undefined,
    history: View[] = [],
    target = 0,
    lastSample = 0;
  let arrival = 0;
  let local: Point | undefined,
    camera: Point | undefined,
    fromLocal: Point | undefined,
    fromCamera: Point | undefined;
  function sample(view: View, now: number) {
    if (!lastSample || view.tick - target > 6) target = view.tick - 2;
    else
      target = Math.min(
        view.tick,
        target + Math.max(0, now - lastSample) * 0.03,
      );
    lastSample = now;
    const next = history.find((v) => v.tick >= target) ?? view;
    const previous = history
      .slice()
      .reverse()
      .find((v) => v.tick < target);
    const t = previous
      ? Math.min(1, (target - previous.tick) / (next.tick - previous.tick))
      : 1;
    const mix = (a: Point | undefined, b: Point, fraction = t) =>
      !a || Math.hypot(a.x - b.x, a.y - b.y) > 24
        ? b
        : { x: a.x + (b.x - a.x) * fraction, y: a.y + (b.y - a.y) * fraction };
    // Start showing local corrections on the first frame after delivery.
    const fraction = Math.min(1, Math.max(0, now - arrival) / 50);
    camera = mix(fromCamera, view.viewport, fraction);
    local = mix(
      fromLocal,
      view.players.find((p) => p.id === view.self)!.position,
      fraction,
    );
    const playerPosition = local;
    return {
      ...view,
      viewport: camera,
      players: view.players.map((p) => ({
        ...p,
        position:
          p.id === view.self
            ? playerPosition
            : mix(
                previous?.players.find((q) => q.id === p.id)?.position,
                next.players.find((q) => q.id === p.id)?.position ?? p.position,
              ),
      })),
    };
  }
  for (const object of layout.objects)
    load(object.id, "/art/house-preview/prop-" + object.id + ".png");
  function load(key: string, url: string) {
    const image = new Image();
    image.onload = () => {
      lastScene = "";
    };
    image.src = url;
    images.set(key, image);
  }
  for (let row = 0; row < 2; row++)
    for (let col = 0; col < 2; col++)
      load(`tile-${row}-${col}`, `/art/house-preview/tile-${row}-${col}.png`);
  for (const name of ["lavender", "rocket", "sunset", "flower", "teal"])
    load(name, `/art/${name}-new-sheet.png`);
  function drawImage(
    image: HTMLImageElement | undefined,
    x: number,
    y: number,
  ) {
    if (!image?.complete || !image.naturalWidth || !camera) return;
    const left = Math.max(0, Math.floor(camera.x - x)),
      top = Math.max(0, Math.floor(camera.y - y));
    const width =
      Math.min(image.naturalWidth, Math.ceil(camera.x + 800 - x)) - left;
    const height =
      Math.min(image.naturalHeight, Math.ceil(camera.y + 510 - y)) - top;
    if (width > 0 && height > 0)
      ctx.drawImage(
        image,
        left,
        top,
        width,
        height,
        x + left,
        y + top,
        width,
        height,
      );
  }
  const objects = layout.objects.map((object) => {
    const parent =
      object.parentId &&
      layout.objects.find((item) => item.id === object.parentId);
    const anchor = parent || object;
    return {
      depth: anchor.footprint
        ? anchor.footprint.y + anchor.footprint.height
        : anchor.y + anchor.height,
      object,
    };
  });

  let lastScene = "",
    lastFog = "";
  function draw(now: number) {
    frameCount++;
    if (now - lastMetrics >= 1000) {
      const seconds = (now - lastMetrics) / 1000;
      metrics.textContent = `FPS: ${Math.round(frameCount / seconds)} · Updates/s: ${Math.round(updateCount / seconds)}`;
      frameCount = 0;
      updateCount = 0;
      lastMetrics = now;
    }
    clock += Math.min(0.1, (now - old) / 1000);
    old = now;
    if (current) {
      const state = sample(current, now);
      const { x, y } = state.viewport;
      // A still viewer need not repaint the whole house between sprite frames.
      const fogKey = [x, y, ...state.polygon.flatMap((p) => [p.x, p.y])].join(
        ":",
      );
      const scene = [
        fogKey,
        ...state.players.flatMap((p) => [
          p.id,
          p.position.x,
          p.position.y,
          p.facing,
          p.moving,
          Math.floor(clock * (p.moving ? 12 : 6)),
        ]),
        ...state.doors.flatMap((d) => [d.id, d.fraction]),
      ].join(":");
      if (scene === lastScene) {
        requestAnimationFrame(draw);
        return;
      }
      lastScene = scene;
      ctx.clearRect(0, 0, 800, 510);
      ctx.save();
      ctx.translate(-x, -y);
      for (let row = 0; row < 2; row++)
        for (let col = 0; col < 2; col++)
          drawImage(images.get(`tile-${row}-${col}`), col * 1950, row * 2356);
      const items = [
        ...objects,
        ...state.players.map((player) => ({
          depth: player.position.y,
          player,
        })),
      ].sort((a, b) => a.depth - b.depth);
      for (const item of items) {
        if ("object" in item)
          drawImage(images.get(item.object.id), item.object.x, item.object.y);
        else {
          const player = item.player,
            image = images.get(player.appearance);
          if (!image?.complete || !image.naturalWidth) continue;
          const frame = player.moving
            ? 8 + (Math.floor(clock * 12) % 8)
            : Math.floor(clock * 6) % 8;
          ctx.save();
          ctx.translate(player.position.x, player.position.y);
          if (player.facing < 0) ctx.scale(-1, 1);
          ctx.drawImage(
            image,
            (frame % 8) * 128,
            Math.floor(frame / 8) * 128,
            128,
            128,
            (-50 * 128) / 113,
            (-120 * 100) / 113,
            12800 / 113,
            12800 / 113,
          );
          ctx.restore();
        }
      }
      for (const door of state.doors) {
        ctx.strokeStyle = "#593948";
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(door.start.x, door.start.y);
        ctx.lineTo(
          door.start.x + (door.end.x - door.start.x) * (1 - door.fraction),
          door.start.y + (door.end.y - door.start.y) * (1 - door.fraction),
        );
        ctx.stroke();
      }
      ctx.restore();
      if (fogKey !== lastFog) {
        lastFog = fogKey;
        fogContext.clearRect(0, 0, 800, 510);
        fogContext.fillStyle = "rgba(32,21,45,.64)";
        fogContext.fillRect(0, 0, 800, 510);
        if (state.polygon.length) {
          fogContext.save();
          fogContext.globalCompositeOperation = "destination-out";
          fogContext.beginPath();
          fogContext.moveTo(state.polygon[0].x - x, state.polygon[0].y - y);
          for (const point of state.polygon.slice(1))
            fogContext.lineTo(point.x - x, point.y - y);
          fogContext.closePath();
          fogContext.fill();
          fogContext.restore();
        }
      }
      ctx.drawImage(fog, 0, 0);
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);

  return (view?: View) => {
    if (!view) history = [];
    else {
      history = history
        .slice(-3)
        .filter((h) => h.tick < view.tick)
        .map((h) => ({
          ...h,
          players: h.players.filter((p) =>
            view.players.some((q) => q.id === p.id),
          ),
        }));
      history.push(view);
    }
    arrival = performance.now();
    if (!view) {
      lastScene = "";
      lastFog = "";
      fogContext.clearRect(0, 0, 800, 510);
      camera = undefined;
      local = undefined;
    }
    fromCamera = camera;
    fromLocal = local;
    current = view;
    if (!view) lastSample = 0;
    if (view) updateCount++;
    else ctx.clearRect(0, 0, 800, 510);
  };
}
