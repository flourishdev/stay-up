import { Client, type Room } from "@colyseus/sdk";
import { version, type View } from "../../../packages/shared/room";
import { renderer } from "./room-render";
import { characters } from "./characters";
import { roomEndpoint } from "./room-endpoint";
import { reconnectDelay } from "./reconnect-delay";

const main = document.querySelector("main")!;
main.innerHTML = `<header><h1>Stay Up<span>!</span> · Private rooms</h1><span id="meter"></span></header>
<form><button type="button" id="create">Create room</button>
<label>Room code <input maxlength="6" size="7" autocomplete="off" required></label>
<button>Join room</button></form>
<p role="status"></p>
<section hidden><a id="invite" target="_blank" rel="noopener"></a>
<button id="leave">Leave room</button>
<label hidden id="host">Bots <select></select></label>
<label>Character <select id="character" disabled></select></label>
<button type="button" id="mode" hidden>Start fairy tag</button>
<p id="tag-status" aria-live="polite"></p>
<p id="idle-status" aria-live="polite"></p>
<div id="game"><canvas style="width:100%;display:block" width="800" height="510" tabindex="0" aria-label="Shared house"></canvas></div>
<p>Move with WASD or arrows · F opens or closes a nearby door · Space tags when you are the fairy. After choosing a character, Tab to the shared house to move.</p></section>`;
const form = main.querySelector("form")!,
  code = form.querySelector("input")!,
  status = main.querySelector("p")!,
  section = main.querySelector("section")!,
  canvas = main.querySelector("canvas")!,
  bots = main.querySelector<HTMLSelectElement>("#host select")!,
  character = main.querySelector<HTMLSelectElement>("#character")!,
  host = main.querySelector<HTMLElement>("#host")!,
  modeButton = main.querySelector<HTMLButtonElement>("#mode")!,
  tagStatus = main.querySelector<HTMLElement>("#tag-status")!,
  idleStatus = main.querySelector<HTMLElement>("#idle-status")!,
  invite = main.querySelector<HTMLAnchorElement>("#invite")!;
for (let i = 0; i < 8; i++) bots.add(new Option(String(i), String(i)));
for (const choice of characters)
  character.add(
    new Option(
      choice.id === "teal" ? "Fuzzy (teal glasses)" : choice.label,
      choice.id,
    ),
  );
for (const [id, label] of [
  ["sky", "Sky"],
  ["dino", "Dino"],
  ["berry", "Berry"],
])
  character.add(new Option(label, id));
const url = new URL(location.href);
code.value = url.searchParams.get("room")?.toUpperCase() ?? "";
const render = renderer(canvas, main.querySelector<HTMLElement>("#meter")!);
const client = new Client(roomEndpoint(location.href));
let room: Room | undefined,
  seq = 0,
  online = false,
  mode: View["mode"] = "free",
  pendingAppearance: number | undefined;
const keys = new Set<string>();
function clear() {
  online = false;
  keys.clear();
  render();
  host.hidden = true;
  modeButton.hidden = true;
  character.disabled = true;
  pendingAppearance = undefined;
  tagStatus.textContent = "";
  idleStatus.textContent = "";
  mode = "free";
}
function end(message: string) {
  clear();
  room = undefined;
  section.hidden = true;
  form.hidden = false;
  status.textContent = message;
  url.searchParams.delete("room");
  history.replaceState(null, "", url);
}
async function enter(create: boolean) {
  if (form.hidden) return;
  form.hidden = true;
  status.textContent = "Connecting…";
  try {
    const r = create
      ? await client.create("house", { version })
      : await client.joinById(code.value.trim().toUpperCase(), { version });
    seq = 0;
    attach(r);
  } catch {
    end(
      "Could not enter the room. Check the code, capacity and server, then retry.",
    );
  }
}

async function reclaim(old: Room) {
  const deadline = setTimeout(() => {
    if (room === old) end("Reconnect expired. Join again.");
  }, 60000);
  try {
    const until = Date.now() + 60000;
    let attempt = 0;
    while (room === old && Date.now() < until) {
      await new Promise((resolve) =>
        setTimeout(
          resolve,
          Math.min(reconnectDelay(attempt++), until - Date.now()),
        ),
      );
      if (room !== old) return;
      if (Date.now() >= until) break;
      try {
        const fresh = await client.reconnect(old.reconnectionToken);
        if (room !== old || Date.now() >= until) {
          void fresh.leave();
          if (room === old) end("Reconnect expired. Join again.");
          return;
        }
        attach(fresh);
        return;
      } catch {
        /* A transient network loss can outlast the first retry. */
      }
    }
    if (room === old) end("Reconnect expired. Join again.");
  } finally {
    clearTimeout(deadline);
  }
}
function attach(r: Room) {
  room = r;
  r.reconnection.enabled = false;
  let dropped = false;
  section.hidden = false;
  url.search = "?mode=rooms&room=" + r.roomId;
  url.hash = "";
  history.replaceState(null, "", url);
  invite.href = url.href;
  invite.textContent = "Room " + r.roomId + " · Open invitation";
  code.value = r.roomId;
  r.onMessage("view", (view: View) => {
    if (room !== r) return;
    if (!online || host.hidden === view.host)
      status.textContent = view.host ? "You are the host." : "Connected";
    online = true;
    host.hidden = !view.host;
    mode = view.mode;
    modeButton.hidden = !view.host;
    modeButton.textContent =
      mode === "tag" ? "Return to free play" : "Start fairy tag";
    const self = view.players.find((player) => player.id === view.self);
    if (self) {
      character.disabled = false;
      if (pendingAppearance === undefined || view.ack >= pendingAppearance) {
        if (
          pendingAppearance !== undefined &&
          self.appearance === character.value &&
          status.textContent === "Character unavailable. Please choose another."
        )
          status.textContent = view.host ? "You are the host." : "Connected";
        character.value = self.appearance;
        pendingAppearance = undefined;
      }
    }
    const nextTagStatus =
      mode !== "tag"
        ? "Free play."
        : self?.fairy
          ? (self.restUntil ?? 0) > view.tick
            ? "You are resting. You will become the fairy in a moment."
            : "You are the fairy. Press Space near a visible child."
          : "Stay up! Avoid the fairy.";
    if (tagStatus.textContent !== nextTagStatus)
      tagStatus.textContent = nextTagStatus;
    if (view.bots !== undefined) bots.value = String(view.bots);
    render(view);
  });
  r.onMessage("denied", () => {
    if (room === r)
      status.textContent =
        pendingAppearance !== undefined
          ? "Character unavailable. Please choose another."
          : "Action unavailable right now.";
  });
  r.onMessage("idle-warning", () => {
    if (room === r)
      idleStatus.textContent =
        "This room will close soon due to inactivity. Move or take an action to keep playing.";
  });
  r.onMessage("idle-active", () => {
    if (room === r) idleStatus.textContent = "";
  });
  r.onMessage("idle-expired", () => {
    if (room === r)
      end(
        "Room closed due to inactivity. Create or join a room to play again.",
      );
  });
  r.onDrop(() => {
    if (room === r) {
      dropped = true;
      clear();
      void reclaim(r);
      status.textContent = "Disconnected. Trying to reconnect…";
    }
  });
  r.onLeave(() => {
    if (room === r && !dropped)
      end("Room closed or reconnect expired. Try joining again.");
  });
  canvas.focus();
}
form.onsubmit = (e) => {
  e.preventDefault();
  void enter(false);
};
code.oninput = () => {
  code.value = code.value.toUpperCase();
  if (/^[A-HJ-NP-Z2-9]{6}$/.test(code.value)) void enter(false);
};
main.querySelector<HTMLButtonElement>("#create")!.onclick = () =>
  void enter(true);
main.querySelector<HTMLButtonElement>("#leave")!.onclick = () => {
  const old = room;
  end("You left the room.");
  void old?.leave();
};
bots.onchange = () => {
  if (online)
    room?.send("intent", {
      type: "bots",
      seq: ++seq,
      count: Number(bots.value),
    });
  canvas.focus();
};
character.onchange = () => {
  if (!online) return;
  pendingAppearance = ++seq;
  room?.send("intent", {
    type: "appearance",
    seq: pendingAppearance,
    appearance: character.value,
  });
};
modeButton.onclick = () => {
  if (online)
    room?.send("intent", {
      type: "mode",
      seq: ++seq,
      mode: mode === "tag" ? "free" : "tag",
    });
  canvas.focus();
};
function move() {
  const held = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
  if (online)
    room?.send("intent", {
      type: "move",
      seq: ++seq,
      x: held("d", "arrowright") - held("a", "arrowleft"),
      y: held("s", "arrowdown") - held("w", "arrowup"),
    });
}
window.onkeydown = (e) => {
  if (
    !online ||
    e.target instanceof HTMLSelectElement ||
    e.target instanceof HTMLInputElement ||
    e.target instanceof HTMLTextAreaElement ||
    e.target instanceof HTMLButtonElement ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey
  )
    return;
  const k = e.key.toLowerCase();
  if (k === "f" && !e.repeat)
    room?.send("intent", { type: "door", seq: ++seq });
  if (k === " " && mode === "tag") {
    e.preventDefault();
    if (!e.repeat) room?.send("intent", { type: "tag", seq: ++seq });
    return;
  }
  if (
    ![
      "arrowleft",
      "arrowright",
      "arrowup",
      "arrowdown",
      "w",
      "a",
      "s",
      "d",
    ].includes(k)
  )
    return;
  e.preventDefault();
  if (!e.repeat) {
    keys.add(k);
    move();
  }
};
window.onkeyup = (e) => {
  if (keys.delete(e.key.toLowerCase())) move();
};
window.onblur = () => {
  keys.clear();
  move();
};
setInterval(() => {
  if (keys.size) move();
}, 150);

if (url.searchParams.has("room")) {
  if (/^[A-HJ-NP-Z2-9]{6}$/.test(code.value)) void enter(false);
  else {
    status.textContent = "Invalid room code. Check it and try again.";
    url.searchParams.delete("room");
    history.replaceState(null, "", url);
  }
}
