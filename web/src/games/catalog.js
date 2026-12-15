import { moreGames, renderMoreGame, moreProgress } from "./classic/index.js";
import { arcade, playArcade } from "./arcade/index.js";
export const additions = {
  ...arcade,
  draw: {
    title: "Draw & Guess",
    time: "5–10 min",
    rules:
      "Take turns sketching a secret word. Your partner can try as many guesses as they like. Each correct guess earns the guesser one point. Either player can skip. Six drawings per match.",
    color: "#e95977",
  },
  emoji: {
    title: "Emoji Guess",
    time: "3–5 min",
    rules:
      "Decode Indian films, dishes, festivals and places. Pick in secret. Each correct answer earns a point. Highest score after six clues wins.",
    color: "#ec8934",
  },
  connect: {
    title: "Connect Four",
    time: "5–10 min",
    rules:
      "Tap a column to drop your disc. Connect four horizontally, vertically or diagonally to win.",
    color: "#434ad6",
  },
  dots: {
    title: "Dots & Boxes",
    time: "5–10 min",
    rules:
      "Tap a gap between two dots to draw a line. Closing a box scores a point and gives you another move. Claim the most of the 16 boxes.",
    color: "#147fc5",
  },
  know: {
    title: "Know Me Better",
    time: "3–5 min",
    rules:
      "One player picks their preference, the other predicts it. The predictor gets one point for a match. Swap roles each round for six rounds.",
    color: "#bc458e",
  },
  mind: {
    title: "Same Mind",
    time: "3–5 min",
    rules:
      "Both type an answer in secret. Match as many of six prompts as you can together. Spaces, punctuation and capitalization don’t matter.",
    color: "#6e40bb",
  },
  ...moreGames,
};
export const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const range = (n) => Array.from({ length: n }, (_, i) => i);
export function progress(r, i) {
  if (r.Game === "hockey") return r.Points[i] + " goals";
  if (moreGames[r.Game]) return moreProgress(r, i);
  if (r.Game === "ludo")
    return r.Pieces[i].filter((v) => v === 56).length + "/4 home";
  if (r.Game === "snakes")
    return r.Pieces[i][0] ? "Square " + r.Pieces[i][0] : "Start";
  if (r.Game === "connect") return ["Coral", "Blue"][i];
  if (r.Game === "dots") return r.Points[i] + " boxes";
  return r.Points[i] + " pts" + (r.Locked[i] && !r.Reveal ? " · Locked" : "");
}
export function custom(board, panel, r, send) {
  if (arcade[r.Game]) return playArcade(board, panel, r, send);
  if (moreGames[r.Game]) return renderMoreGame(board, panel, r, send);
  const my = r.You === r.Turn,
    active = r.Online.every(Boolean) && r.Winner < 0;
  const turn = my ? "Your turn" : "Partner’s turn";
  if (r.Game === "connect") {
    board.className = "gravity";
    for (let col = 0; col < 7; col++) {
      const b = document.createElement("button");
      b.ariaLabel = "Drop in column " + (col + 1);
      b.disabled = !active || !my || !!r.Grid[col];
      b.onclick = () => send("drop", col);
      for (let y = 0; y < 6; y++) {
        const i = y * 7 + col;
        b.innerHTML += `<i class="disc side${r.Grid[i]} ${r.Line?.includes(i) ? "winner" : ""}"></i>`;
      }
      board.append(b);
    }
    panel.innerHTML = `<div><strong>${turn}</strong><small>Connect four in a row</small></div><span>${my ? "Tap a column" : "Waiting…"}</span>`;
    return;
  }
  if (r.Game === "dots") {
    board.className = "boxes";
    for (const i of range(16)) {
      const val = r.Boxes[i];
      board.innerHTML += `<span class="box side${val}" style="left:${6 + (i % 4) * 22}%;top:${6 + Math.floor(i / 4) * 22}%">${val ? esc(Array.from(r.Names[val - 1])[0]) : ""}</span>`;
    }
    for (const i of range(25))
      board.innerHTML += `<i style="left:${6 + (i % 5) * 22}%;top:${6 + Math.floor(i / 5) * 22}%"></i>`;
    for (const i of range(40)) {
      const vertical = i >= 20,
        n = i % 20,
        cols = vertical ? 5 : 4;
      const b = document.createElement("button");
      b.className = "edge side" + r.Grid[i] + (vertical ? " vertical" : "");
      b.style.left = 6 + (n % cols) * 22 + (vertical ? 0 : 11) + "%";
      b.style.top = 6 + Math.floor(n / cols) * 22 + (vertical ? 11 : 0) + "%";
      b.disabled = !my || !active || !!r.Grid[i];
      b.ariaLabel = (vertical ? "Vertical" : "Horizontal") + " edge " + (n + 1);
      b.onclick = () => send("edge", i);
      board.append(b);
    }
    panel.innerHTML = `<div><strong>${turn}</strong><small>Close a box to go again</small></div><b>${16 - r.Points[0] - r.Points[1]} left</b>`;
    return;
  }
  board.className = "prompt " + r.Game;
  const label = {
    emoji: "India edition",
    know: my ? "Your preference" : "Predict your partner",
    mind: "Think alike",
    draw: my ? "You draw" : "You guess",
  }[r.Game];
  board.innerHTML = `<small>${label} · ${r.Step + 1} / 6</small><h2>${esc(r.Word || r.Prompt)}</h2>`;
  if (r.Game === "draw") {
    board.insertAdjacentHTML(
      "beforeend",
      '<canvas width="1000" height="700"></canvas>',
    );
    const canvas = board.querySelector("canvas");
    for (const st of r.Ink || []) paint(st, canvas);
    if (my && active && !r.Reveal) tools(board, canvas, r, send);
  }
  if (!active && r.Winner < 0) return;
  if (r.Reveal) {
    if (r.Game !== "draw")
      board.insertAdjacentHTML(
        "beforeend",
        `<div class="reveals">${r.Choices.map((v, i) => `<div class="side${i + 1}"><small>${esc(r.Names[i])}</small><strong>${esc(v)}</strong></div>`).join("")}</div>`,
      );
    board.insertAdjacentHTML(
      "beforeend",
      `<b class="result">${esc(r.Note)}</b>`,
    );
    panel.innerHTML =
      '<strong>Both ready?</strong><button class="primary">Next round →</button>';
    panel.querySelector("button").onclick = () => send("next");
  } else if (r.Game === "draw") {
    panel.innerHTML =
      (my
        ? `<div><strong>Sketch the word</strong><small>${r.LastGuess ? "Last guess · " + esc(r.LastGuess) : "Your partner is guessing"}</small></div>`
        : field("Guess", r.LastGuess ? "Try again…" : "Your guess")) +
      '<button class="skip">Skip</button>';
    if (!my) submit(panel, send, "guess");
    panel.querySelector(".skip").onclick = () => send("skip");
  } else {
    const locked = r.Locked[r.You];
    if (r.Options?.length) {
      const opts = document.createElement("div");
      opts.className = "options";
      for (const option of r.Options) {
        const b = document.createElement("button");
        b.disabled = locked;
        b.textContent = option;
        if (r.Choices[r.You] === option) b.className = "picked";
        b.onclick = () => send("answer", 0, option);
        opts.append(b);
      }
      board.append(opts);
    } else if (!locked) {
      board.insertAdjacentHTML(
        "beforeend",
        field("Lock in", "First thing that comes to mind…"),
      );
      submit(board, send, "answer");
    } else
      board.insertAdjacentHTML(
        "beforeend",
        "<strong>" + esc(r.Choices[r.You]) + "</strong>",
      );
    panel.innerHTML = `<strong>${locked ? "Answer locked" : r.Options?.length ? "Choose one" : "Write your answer"}</strong><small>${locked ? "Waiting for your partner" : r.Locked[1 - r.You] ? "Partner is ready" : "Private until reveal"}</small>`;
  }
}
function field(label, placeholder) {
  return `<form class="answer"><input autocomplete="off" required maxlength="60" placeholder="${placeholder}" aria-label="${label}"><button class="primary">${label}</button></form>`;
}
function submit(el, send, action) {
  const f = el.querySelector("form");
  f.onsubmit = (e) => {
    e.preventDefault();
    const input = f.querySelector("input");
    if (/[\p{L}\p{N}\p{S}]/u.test(input.value)) {
      send(action, 0, input.value);
    }
  };
}
const colors = [
  "#27203b",
  "#fc4364",
  "#406cff",
  "#0ca879",
  "#ffa000",
  "#ae47ec",
  "#ffffff",
];
export function paint(s, canvas = document.querySelector("canvas")) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d"),
    [x, y, u, v] = s.XY;
  ctx.strokeStyle = colors[s.Color];
  ctx.lineCap = "round";
  ctx.lineWidth = s.Width;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(u + 0.01, v);
  ctx.stroke();
}
let pen = 0;
function tools(el, canvas, r, send) {
  canvas.className = "drawing";
  const bar = document.createElement("div");
  bar.className = "pens";
  colors.forEach((color, i) => {
    const b = document.createElement("button");
    b.ariaLabel = [
      "Black",
      "Red",
      "Blue",
      "Green",
      "Orange",
      "Purple",
      "Eraser",
    ][i];
    b.style.setProperty("--ink", color);
    b.setAttribute("aria-pressed", String(i === pen));
    if (i === 6) b.textContent = "⌫";
    if (i === pen) b.className = "chosen";
    b.onclick = () => {
      const previous = bar.querySelector(".chosen");
      previous.setAttribute("aria-pressed", "false");
      previous.className = "";
      b.setAttribute("aria-pressed", "true");
      pen = i;
      b.className = "chosen";
    };
    bar.append(b);
  });
  const clear = document.createElement("button");
  clear.textContent = "Clear";
  let confirmTimer;
  clear.onclick = () => {
    if (confirmTimer) {
      clearTimeout(confirmTimer);
      confirmTimer = null;
      clear.textContent = "Clear";
      send("clear");
    } else {
      clear.textContent = "Sure?";
      confirmTimer = setTimeout(() => {
        confirmTimer = null;
        clear.textContent = "Clear";
      }, 2500);
    }
  };
  bar.append(clear);
  el.append(bar);
  let prev, id;
  function line(e) {
    if (e.pointerId !== id) return;
    const rect = canvas.getBoundingClientRect();
    const p = [
      ((e.clientX - rect.left) / rect.width) * 1000,
      ((e.clientY - rect.top) / rect.height) * 700,
    ].map((x) => Math.max(0, Math.min(1000, Math.round(x))));
    if ((r.Ink?.length || 0) >= 6000) {
      if (!confirmTimer) clear.textContent = "Clear";
      return;
    }
    const st = {
      XY: [...(prev || p), ...p],
      Color: pen,
      Width: pen === 6 ? 45 : 11,
    };
    if (!send("stroke", 0, "", "", st)) return;
    paint(st, canvas);
    prev = p;
  }
  canvas.onpointerdown = (e) => {
    id = e.pointerId;
    canvas.setPointerCapture(id);
    prev = null;
    line(e);
  };
  canvas.onpointermove = line;
  canvas.onpointerup = canvas.onpointercancel = () => {
    id = null;
    send("flush");
  };
}
