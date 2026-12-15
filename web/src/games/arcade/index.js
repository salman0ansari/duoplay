import { table } from "./table.js";
export const arcade = {};
const range = (n) => Array.from({ length: n }, (_, i) => i);
function register(id, title, symbol, color, time, rules, render) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180"><defs><linearGradient id="g" x2=".6" y2="1"><stop stop-color="${color}"/><stop offset="1" stop-color="#151031"/></linearGradient></defs><rect width="180" height="180" rx="32" fill="url(#g)"/><g fill="none" stroke="#fff" opacity=".18"><circle cx="90" cy="90" r="78"/><circle cx="90" cy="90" r="63"/><path d="M0 90H180M90 0V180"/></g><text x="90" y="122" text-anchor="middle" font-size="91">${symbol}</text></svg>`;
  arcade[id] = {
    title,
    time,
    rules,
    color,
    render,
    art: "data:image/svg+xml," + encodeURIComponent(svg),
  };
}
export function playArcade(board, panel, r, send) {
  const my = r.Turn === r.You,
    active = r.Online.every(Boolean) && r.Winner < 0;
  board.className = "arcade " + r.Game;
  const label = (heading, detail = "") => {
    const box = document.createElement("div"),
      h = document.createElement("strong"),
      p = document.createElement("small");
    h.textContent = heading;
    p.textContent = detail;
    box.append(h, p);
    panel.replaceChildren(box);
  };
  const button = (root, text, fn, enabled = true) => {
    const b = document.createElement("button");
    b.textContent = text;
    b.disabled = !enabled;
    b.onclick = fn;
    root.append(b);
    return b;
  };
  const turn = my ? "Your turn" : "Partner’s turn";
  label(turn, r.Note);
  arcade[r.Game].render({
    board,
    panel,
    r,
    send,
    my,
    active,
    turn,
    label,
    button,
  });
}
function memory({ board, panel, r, send, my, active, turn, label, button }) {
  const tiles = document.createElement("div");
  tiles.className = "tiles";
  board.append(tiles);
  const symbols = ["🍉", "🐳", "🍕", "🐯", "🦋", "🌙", "🥭", "🛵"];
  for (const i of range(16)) {
    const n = r.Grid[i];
    const b = button(
      tiles,
      n ? symbols[n - 1] : "✦",
      () => send("flip", i),
      active && my && !n && !r.Reveal,
    );
    b.className =
      r.Boxes[i] === 1 ? "red" : r.Boxes[i] === 2 ? "blue" : n ? "open" : "";
    b.ariaLabel = n ? symbols[n - 1] : "Flip card " + (i + 1);
  }
  label(turn, r.Note || "Find the matching pairs");
  if (r.Reveal && my && active) button(panel, "End turn", () => send("hide"));
}

register(
  "memory",
  "Memory Match",
  "🦋",
  "#9763ef",
  "5–10 min",
  "Flip two tiles. Matching pairs score a point and another turn. End your turn after a mismatch. Find the most pairs to win.",
  memory,
);
function fleet({ board, panel, r, send, my, active, turn, label, button }) {
  const tiles = document.createElement("div");
  tiles.className = "tiles";
  tiles.style.setProperty("--cols", 6);
  board.append(tiles);
  let own = false;
  label(turn, r.Note || "Find all 9 ship squares");
  const toggle = button(panel, "My fleet", () => {
    own = !own;
    draw();
  });
  function draw() {
    toggle.textContent = own ? "Back to sea" : "My fleet";
    tiles.replaceChildren();
    for (const i of range(36)) {
      const mark = r.Scans[own ? 1 - r.You : r.You][i];
      const ship = own && r.Fleet[i];
      const cell = button(
        tiles,
        mark > 0 ? "✹" : mark < 0 ? "·" : ship ? "◆" : "",
        () => send("scan", i),
        active && my && !own && !mark,
      );
      cell.className = mark > 0 ? "red" : ship ? "blue" : mark ? "water" : "";
      cell.ariaLabel =
        "ABCDEF"[i % 6] +
        (Math.floor(i / 6) + 1) +
        " " +
        (mark > 0 ? "hit" : mark ? "miss" : ship ? "ship" : "unexplored");
    }
  }
  draw();
}

register(
  "fleet",
  "Battleship",
  "⛵",
  "#1383a9",
  "5–10 min",
  "Your three ships occupy 4, 3 and 2 squares on a private grid. Scan the other sea. Hits give another scan. Find all nine squares to win.",
  fleet,
);

function chain({ board, r, send, my, active, turn, label, button }) {
  const tiles = document.createElement("div");
  tiles.className = "tiles";
  tiles.style.setProperty("--cols", 6);
  board.append(tiles);
  for (const i of range(36)) {
    const n = r.Grid[i],
      capacity = 4 - Number([0, 5].includes(i % 6)) - Number(i < 6 || i >= 30);
    const cell = button(
      tiles,
      "●".repeat(Math.abs(n)),
      () => send("charge", i),
      active && my && n * (1 - 2 * r.You) >= 0,
    );
    cell.ariaLabel = "Cell " + (i + 1) + ", " + Math.abs(n) + " of " + capacity;
    cell.className = n > 0 ? "red" : n < 0 ? "blue" : "";
    if (Math.abs(n) === capacity - 1) cell.classList.add("critical");
    if (
      r.Line?.includes(i) &&
      !matchMedia("(prefers-reduced-motion:reduce)").matches
    )
      cell.animate(
        [
          { scale: 0.65, filter: "brightness(2)" },
          { scale: 1, filter: "brightness(1)" },
        ],
        400,
      );
  }
  label(turn, "Burst at 2 in corners, 3 on edges, 4 inside");
}

register(
  "chain",
  "Chain Reaction",
  "⚡",
  "#cf507c",
  "5–10 min",
  "Add a dot to an empty square or your own. A full cell bursts into its neighbors and converts their dots. Eliminate the other color to win.",
  chain,
);
function form(root, placeholder, action, max = 90) {
  const f = document.createElement("form");
  f.className = "entry";
  const input = document.createElement("input");
  input.maxLength = max;
  input.required = true;
  input.placeholder = placeholder;
  input.ariaLabel = placeholder;
  input.autocomplete = "off";
  const submit = document.createElement("button");
  submit.textContent = "→";
  submit.ariaLabel = "Submit";
  f.append(input, submit);
  root.append(f);
  f.onsubmit = (e) => {
    e.preventDefault();
    if (input.value.trim()) action(input.value.trim());
  };
}
function line(root, tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  root.append(node);
  return node;
}
function song({ board, panel, r, send, my, active, label, button }) {
  const equalizer = line(board, "div", "");
  equalizer.className = "equalizer";
  equalizer.ariaHidden = "true";
  for (const n of [14, 30, 20, 45, 32, 55, 20, 37, 24, 42, 16, 29, 12]) {
    const bar = line(equalizer, "i", "");
    bar.style.height = n + "%";
  }
  line(board, "small", "ANTAKSHARI  /  " + Math.min(r.Step + 1, 10) + " OF 10");
  line(
    board,
    "h2",
    r.Reveal
      ? r.Prompt
      : r.LastGuess
        ? "Start with " + r.LastGuess.toUpperCase()
        : "Any song",
  );
  if (r.Options?.length) line(board, "p", r.Options.slice(-3).join("   ·   "));
  if (!active) return;
  if (r.Reveal) {
    label(my ? "Waiting for review" : "Real song?");
    if (!my) {
      button(panel, "Reject", () => send("reject"));
      button(panel, "Accept", () => send("approve")).className = "primary";
    }
  } else {
    label(
      my ? "Your song" : "Partner’s song",
      r.Note || "Use Roman letters for Hindi titles",
    );
    if (my) {
      form(board, "Type a song title", (t) => send("song", 0, t));
      button(panel, "Pass", () => send("pass"));
    }
  }
}

register(
  "song",
  "Antakshari",
  "🎙️",
  "#ce4585",
  "5–10 min",
  "Type a song title. Your partner accepts or rejects it. The last letter of the last accepted title starts the next song. Use the same script. No repeats. Most accepted songs in ten turns wins.",
  song,
);
function escapeRoom({ board, r, active, send, label }) {
  const locks = line(board, "div", "");
  locks.className = "locks";
  for (const n of range(3))
    line(locks, "span", n < r.Step ? "✓" : "0" + (n + 1)).className =
      n <= r.Step ? "lit" : "";
  line(board, "small", "NIGHT EXPRESS  /  " + r.Step + " OF 3 OPEN");
  line(board, "h2", r.Prompt);
  line(board, "p", r.Choices[r.You]);
  label("Share clues in chat", r.Note || "Your partner holds the other half");
  if (active) {
    form(board, "3-digit code", (text) => send("unlock", 0, text), 3);
    board.querySelector("input").inputMode = "numeric";
  }
}

register(
  "escape",
  "Escape Room",
  "🔐",
  "#208a82",
  "5–10 min",
  "Escape the Night Express together. Each partner gets a different clue. Share clues in chat and enter the three codes together. Keep any leading zero.",
  escapeRoom,
);

register(
  "pool",
  "8 Ball Pool",
  "🎱",
  "#0b956f",
  "10–20 min",
  "Pull back anywhere and release to shoot. The first clean pocket assigns stripes or solids. Clear your group, then sink the eight. An early eight loses. Scratches and wrong first contact reset the cue and pass the turn.",
  table,
);

register(
  "carrom",
  "Carrom",
  "🪙",
  "#c87f36",
  "10–20 min",
  "Freestyle scoring. Slide your blue striker along the line. Pull back elsewhere to shoot. Each coin scores one, the red queen scores three. Pocketing the striker costs a point and ends your turn. Most points wins.",
  table,
);
function hockey({ board, panel, r, send, active, label, button }) {
  const canvas = document.createElement("canvas"),
    ctx = canvas.getContext("2d");
  canvas.width = 600;
  canvas.height = 840;
  board.append(canvas);
  if (r.You === 1) canvas.style.transform = "rotate(180deg)";
  function ring(x, y, r, color, width) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  board.paintRink = (h) => {
    ctx.fillStyle = "#10162c";
    ctx.fillRect(0, 0, 600, 840);
    ctx.fillStyle = "#94cfff42";
    ctx.fillRect(0, 418, 600, 4);
    ring(300, 420, 112, "#94cfff42", 5);
    for (const [i, [x, y]] of h.Pads.entries()) {
      const color = i ? "#458aff" : "#ff4875";
      ctx.fillStyle = color;
      ctx.fillRect(194, i ? 0 : 830, 212, 10);
      ring(x, y, 34, color, 18);
      ring(x, y, 21, "white", 3);
    }
    ctx.shadowColor = "#55ffdb";
    ctx.shadowBlur = 20;
    ring(h.X, h.Y, 16, "#87ffe8", 20);
    ctx.shadowBlur = 0;
  };
  board.paintRink(r.Rink);
  if (!r.Locked.every(Boolean)) {
    label(
      "First to five",
      r.Locked[r.You] ? "Waiting for partner" : "Defend the bottom goal",
    );
    if (active && !r.Locked[r.You])
      button(panel, "Ready", () => send("ready")).className = "primary";
  } else label("First to five", "Drag your paddle on the lower half");
  if (!active) return;
  let last = -Infinity;
  function move(e) {
    if (
      !e.isPrimary ||
      !canvas.hasPointerCapture(e.pointerId) ||
      e.timeStamp - last < 15
    )
      return;
    last = e.timeStamp;
    const rect = canvas.getBoundingClientRect();
    let x = (e.clientX - rect.left) / rect.width,
      y = (e.clientY - rect.top) / rect.height;
    x = Math.min(1, Math.max(0, x));
    y = Math.min(1, Math.max(0.5, y));
    if (r.You) {
      x = 1 - x;
      y = 1 - y;
    }
    send("skate", 0, "", "", {
      XY: [Math.round(x * 600), Math.round(y * 840), 0, 0],
    });
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    move(e);
  };
  canvas.onpointermove = move;
}

register(
  "hockey",
  "Air Hockey",
  "🏒",
  "#2389ab",
  "5–10 min",
  "Both players tap Ready. Drag on the lower half to deflect the puck into the opposite goal. First to five wins. Play stops when a player disconnects.",
  hockey,
);
