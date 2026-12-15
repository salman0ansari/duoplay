import { ludoUI } from "./index";
import { boards } from "../boards";
import { progress } from "../catalog";
const $ = (s) => document.querySelector(s);
function player(i, r) {
  return `<div class="player p${i} ${r.Turn === i && !["mind", "emoji", "rps", "escape", "hockey"].includes(r.Game) ? "active" : ""}"><b></b><div><strong id="name${i}"></strong><small>${!r.Names[i] ? "Open seat" : r.Online[i] ? progress(r, i) : "Offline"}</small></div></div>`;
}
export function renderLudo(
  main,
  r,
  prev,
  changed,
  { icon, games, send, attachChat, invite, chime, buzz },
) {
  const me = r.You,
    online = r.Online.every(Boolean),
    turn = r.Turn === me,
    won = r.Winner >= 0,
    choose = r.Legal?.length,
    can = online && turn && !won && !r.PauseVotes.every(Boolean);
  const dialog = $("dialog");
  if (prev && r.Round !== prev.Round) dialog.close();
  $(".stackTray")?.close();
  main.className = "room";
  main.classList.toggle("arrive", !prev || prev.Round !== r.Round);
  main.innerHTML = `<div class="roomtitle flex"><a class="back" href="/" aria-label="Lobby">${icon("back")}</a><h2>${games[r.Game].title}</h2></div><div class="players flex">${player(0, r)}<span>${r.Score.join(" : ")}</span>${player(1, r)}</div><div class="playfield"><div id="board"></div></div><div class="panel flex" aria-live="polite"></div><div id="proposal" aria-live="polite"></div> `;
  attachChat(r);
  const joined = r.Online[me];
  if (r.Proposal) {
    const mine = r.From === me;
    $("#proposal").innerHTML =
      `<span>${mine ? "Suggested" : "Switch to"} ${games[r.Proposal].title}?</span>${mine ? "" : '<button id="accept">Accept</button>'}<button id="decline">${mine ? "Cancel" : "Decline"}</button>`;
    if (!mine) {
      $("#accept").disabled = !online;
      $("#accept").onclick = () =>
        send("accept", 0, "", r.Proposal, undefined, r.ProposalID);
    }
    $("#decline").disabled = !joined;
    $("#decline").onclick = () =>
      send("decline", 0, "", r.Proposal, undefined, r.ProposalID);
  }

  r.Names.forEach(
    (n, i) =>
      ($("#name" + i).textContent = n
        ? n + (i === me ? " (you)" : "")
        : "Waiting…"),
  );

  const panel = $(".panel");
  boards[r.Game](
    $("#board"),
    r,
    can && choose ? (i) => send("move", i) : null,
    prev?.Game === r.Game ? prev : null,
  );
  if (!r.Online[me]) panel.textContent = "Reconnecting…";
  else if (!r.Names[1]) {
    panel.innerHTML = `<div><small>Room code</small><strong>${r.Code}</strong></div><button class="primary">${icon("link")}Copy invite</button>`;
    $(".panel .primary").onclick = invite;
  } else if (!online)
    panel.textContent = "Paused · Waiting for your partner to reconnect";
  else if (won) {
    panel.innerHTML = `<div><strong>${r.Game === "escape" ? "You both escaped!" : r.Game === "mind" ? r.Points[0] + " / 6 in sync" : r.Winner === 2 ? "It’s a draw!" : r.Winner === me ? "You won!" : "Your partner won!"}</strong><small>${r.Again[1 - me] ? "Rematch requested" : "Round " + (r.Round + 1)}</small></div><button class="primary" ${r.Again[me] ? "disabled" : ""}>${r.Again[me] ? "Waiting…" : "Rematch"}</button>`;
    $(".panel .primary").onclick = () => send("again");
  } else if (r.Game === "ludo" && can && choose) {
    panel.innerHTML = `<div><strong>Move ${r.Die}</strong><small>Numbers show targets</small></div><div class="moves p${me}">${r.Legal.map((i) => `<button data-move="${i}" aria-label="Move pawn ${i + 1} by ${r.Die}">${i + 1}</button>`).join("")}</div>`;
    panel
      .querySelectorAll("[data-move]")
      .forEach((b) => (b.onclick = () => send("move", Number(b.dataset.move))));
  } else if (boards[r.Game]) {
    panel.innerHTML = `<div><strong>${turn ? "Your turn" : "Partner’s turn"}</strong><small>${r.Note || (turn ? "Tap to roll" : "Waiting for a move")}</small></div><button class="primary" ${can && !choose ? "" : "disabled"}><span class="die ${changed ? "spin" : ""}">${Array.from({ length: 9 }, (_, i) => '<i style="opacity:' + Number(["", "4", "08", "048", "0268", "02468", "023568"][r.Die || 1].includes(i)) + '"></i>').join("")}</span>${choose || !turn ? "Rolled " + (r.Die || "–") : "Roll dice"}</button>`;
    $(".panel .primary").onclick = () => send("roll");
  }
  if (r.Game === "ludo") ludoUI(r, prev, send, chime, buzz);
}
