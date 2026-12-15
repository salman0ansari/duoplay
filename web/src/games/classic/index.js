export const moreGames = {
  ttt: {
    title: "Tic-Tac-Toe",
    time: "1–2 min",
    rules:
      "Take turns placing an X or an O. Make a line of three in any direction. If the board fills without a line, it’s a draw.",
    color: "#b689f5",
    art: "assets/covers/ttt.svg",
  },
  reversi: {
    title: "Reversi",
    time: "5–10 min",
    rules:
      "On the 6×6 board, place a disc to trap and flip a line of your partner’s discs. Highlighted cells are legal moves. A player with no move passes automatically. Most discs wins.",
    color: "#68dcb5",
    art: "assets/covers/reversi.svg",
  },
  rps: {
    title: "Rock Paper Scissors",
    time: "1–3 min",
    rules:
      "Both choose in secret. Rock beats Scissors, Scissors beats Paper, and Paper beats Rock. First to win three rounds wins the match. After five rounds, most wins takes it; tied rounds give no points.",
    color: "#fbab68",
    art: "assets/covers/rps.svg",
  },
};

const hands = [
  { name: "Rock", icon: "✊" },
  { name: "Paper", icon: "✋" },
  { name: "Scissors", icon: "✌️" },
];
const marks = ["", "×", "○"];
const names = ["X", "O"];
const discs = ["Dark", "Light"];

export function moreProgress(r, i) {
  if (r.Game === "ttt") return names[i];
  if (r.Game === "reversi") return discs[i] + " · " + r.Points[i] + " discs";
  if (r.Game === "rps")
    return r.Points[i] + " won" + (r.Locked[i] && !r.Reveal ? " · Locked" : "");
  return null;
}

function panelText(panel, title, note) {
  const copy = document.createElement("div");
  const heading = document.createElement("strong");
  heading.textContent = title;
  copy.append(heading);
  if (note) {
    const detail = document.createElement("small");
    detail.textContent = note;
    copy.append(detail);
  }
  panel.replaceChildren(copy);
}

function renderGrid(board, panel, r, send) {
  const ttt = r.Game === "ttt";
  const side = ttt ? 3 : 6;
  const canMove = r.Online.every(Boolean) && r.Winner < 0 && r.You === r.Turn;
  const legal = new Set(r.Legal || []);
  board.className = "duo-grid " + (ttt ? "duo-ttt" : "duo-reversi");
  board.setAttribute("role", "group");
  board.setAttribute("aria-label", ttt ? "Tic-Tac-Toe board" : "Reversi board");
  const frag = document.createDocumentFragment();
  for (let cell = 0; cell < side * side; cell++) {
    const value = r.Grid[cell];
    const canUse = canMove && (ttt ? value === 0 : legal.has(cell));
    const item = document.createElement("button");
    item.type = "button";
    item.className = "duo-cell";
    item.disabled = !canUse;
    const label = value
      ? (ttt ? names : discs)[value - 1]
      : canUse && !ttt
        ? "Legal move"
        : "Empty";
    item.ariaLabel =
      "Row " +
      (Math.floor(cell / side) + 1) +
      ", column " +
      ((cell % side) + 1) +
      ": " +
      label;
    if (value) {
      const piece = document.createElement("span");
      piece.className = "duo-piece duo-seat-" + value;
      piece.setAttribute("aria-hidden", "true");
      if (ttt) piece.textContent = marks[value];
      item.append(piece);
      if (ttt && r.Line?.includes(cell)) item.classList.add("duo-win");
    } else if (canUse && !ttt) {
      item.classList.add("duo-legal");
    }
    item.onclick = () => send(ttt ? "mark" : "flip", cell);
    frag.append(item);
  }
  board.append(frag);
  panelText(
    panel,
    r.You === r.Turn ? "Your turn" : "Partner’s turn",
    r.Note ||
      (ttt
        ? "Three in a row wins"
        : r.You === r.Turn
          ? "Tap a highlighted square"
          : "Most discs wins"),
  );
}

function addHandLabel(holder, choice) {
  const hand = hands.find((option) => option.name === choice);
  const glyph = document.createElement("span");
  glyph.className = "duo-hand-icon";
  glyph.setAttribute("aria-hidden", "true");
  glyph.textContent = hand?.icon ?? "—";
  const label = document.createElement("strong");
  label.textContent = hand?.name ?? "Hidden";
  holder.append(glyph, label);
}

function renderHands(board, panel, r, send) {
  const canPick =
    r.Online.every(Boolean) && !r.Locked[r.You] && r.Winner < 0 && !r.Reveal;
  board.className = "duo-rps";
  const caption = document.createElement("small");
  caption.className = "duo-round";
  caption.textContent = "Round " + (r.Step + 1) + " of 5";
  const title = document.createElement("h2");
  title.textContent = r.Reveal ? r.Note : "Pick a hand";
  board.append(caption, title);
  const tray = document.createElement("div");
  if (r.Reveal) {
    tray.className = "duo-hand-reveal";
    for (let seat = 0; seat < 2; seat++) {
      const card = document.createElement("div");
      card.className = "duo-hand-card";
      const player = document.createElement("small");
      player.textContent = seat === r.You ? "You" : "Partner";
      card.append(player);
      addHandLabel(card, r.Choices[seat]);
      tray.append(card);
    }
    panelText(panel, r.Note, "One point for the winning hand");
    if (r.Winner < 0 && r.Online.every(Boolean)) {
      const next = document.createElement("button");
      next.type = "button";
      next.className = "primary";
      next.textContent = "Next round";
      next.onclick = () => send("next");
      panel.append(next);
    }
  } else {
    tray.className = "duo-hand-choices";
    for (const hand of hands) {
      const pick = document.createElement("button");
      pick.type = "button";
      pick.disabled = !canPick;
      if (r.Choices[r.You] === hand.name) pick.classList.add("duo-selected");
      addHandLabel(pick, hand.name);
      pick.onclick = () => send("answer", 0, hand.name);
      tray.append(pick);
    }
    panelText(
      panel,
      r.Locked[r.You] ? "Hand locked" : "Choose Rock, Paper or Scissors",
      r.Locked[r.You]
        ? "Waiting for your partner"
        : r.Locked[1 - r.You]
          ? "Partner is ready"
          : "Your hand stays private until both players pick",
    );
  }
  board.append(tray);
}

export function renderMoreGame(board, panel, r, send) {
  if (!Object.hasOwn(moreGames, r.Game)) return false;
  if (r.Game === "rps") renderHands(board, panel, r, send);
  else renderGrid(board, panel, r, send);
  return true;
}
