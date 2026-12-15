import { boards } from "../../games/boards";
import { custom } from "../../games/catalog";
const $ = (s) => document.querySelector(s);
export function renderBoard(
  r,
  prev,
  changed,
  focused,
  { send, icon, invite, restoreDraft },
) {
  const me = r.You,
    online = r.Online.every(Boolean),
    turn = r.Turn === me,
    won = r.Winner >= 0,
    choose = false,
    can = online && turn && !won;
  const panel = $(".panel");
  if (!boards[r.Game]) {
    custom($("#board"), panel, r, send);
    restoreDraft(r, focused);
  } else
    boards[r.Game]($("#board"), r, null, prev?.Game === r.Game ? prev : null);
  if (!r.Online[me]) panel.textContent = "Reconnecting…";
  else if (!r.Names[1]) {
    panel.innerHTML = `<div><small>Room code</small><strong>${r.Code}</strong></div><button class="primary">${icon("link")}Copy invite</button>`;
    $(".panel .primary").onclick = invite;
  } else if (!online)
    panel.textContent = "Paused · Waiting for your partner to reconnect";
  else if (won) {
    panel.innerHTML = `<div><strong>${r.Game === "escape" ? "You both escaped!" : r.Game === "mind" ? r.Points[0] + " / 6 in sync" : r.Winner === 2 ? "It’s a draw!" : r.Winner === me ? "You won!" : "Your partner won!"}</strong><small>${r.Again[1 - me] ? "Rematch requested" : "Round " + (r.Round + 1)}</small></div><button class="primary" ${r.Again[me] ? "disabled" : ""}>${r.Again[me] ? "Waiting…" : "Rematch"}</button>`;
    $(".panel .primary").onclick = () => send("again");
  } else if (boards[r.Game]) {
    panel.innerHTML = `<div><strong>${turn ? "Your turn" : "Partner’s turn"}</strong><small>${r.Note || (turn ? "Tap to roll" : "Waiting for a move")}</small></div><button class="primary" ${can && !choose ? "" : "disabled"}><span class="die ${changed ? "spin" : ""}">${Array.from({ length: 9 }, (_, i) => '<i style="opacity:' + Number(["", "4", "08", "048", "0268", "02468", "023568"][r.Die || 1].includes(i)) + '"></i>').join("")}</span>${choose || !turn ? "Rolled " + (r.Die || "–") : "Roll dice"}</button>`;
    $(".panel .primary").onclick = () => send("roll");
  }
}
