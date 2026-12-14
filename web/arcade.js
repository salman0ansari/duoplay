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
  label(turn, r.Note || "Find all 9 ship squares");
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
