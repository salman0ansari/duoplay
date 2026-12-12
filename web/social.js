import { esc } from "./games.js";
const $ = (s) => document.querySelector(s);
export const randomGame = (games, current) => {
  const ids = Object.keys(games).filter((k) => k !== current);
  return ids[Math.floor(Math.random() * ids.length)];
};
export function switcher(r, games, modal, send, random = false) {
  function pick(id) {
    modal(
      `<h2>${games[id].title}</h2><p>${r.Names[1] ? "Your partner can accept or decline." : "Your invite link stays the same."} Switching ends the current game without recording an unfinished result.</p><button class="primary" id="suggest">${r.Names[1] ? "Suggest game" : "Switch game"}</button>`,
    );
    $("#suggest").onclick = () => {
      $("dialog").close();
      send("switch", 0, "", id);
    };
  }
  if (random) return pick(randomGame(games, r.Game));
  modal(
    `<h2>Switch games</h2><p>Stay in this room</p><div class="selectgame">${Object.entries(
      games,
    )
      .filter(([id]) => id !== r.Game)
      .map(
        ([id, g]) =>
          `<button data-game="${id}"><img src="${g.art || id + ".webp"}" alt="">${g.title}</button>`,
      )
      .join("")}</div><button class="primary" id="lucky">Surprise me</button>`,
  );
  document
    .querySelectorAll("[data-game]")
    .forEach((b) => (b.onclick = () => pick(b.dataset.game)));
  $("#lucky").onclick = () => pick(randomGame(games, r.Game));
}
export function stats(r, games, modal) {
  const totals = Object.values(r.Totals);
  const wins = (i) => totals.reduce((n, v) => n + v.Wins[i], 0);
  const draws = totals.reduce((n, v) => n + v.Draws, 0);
  const together = r.Totals.mind;
  modal(
    `<h2>Head to head</h2><p>All time · ${wins(0) + wins(1) + draws} competitive games</p><div class="record"><div>${esc(r.Names[0])}<strong>${wins(0)}</strong></div><small>${draws} draws</small><div>${esc(r.Names[1] || "Partner")}<strong>${wins(1)}</strong></div></div><table><thead><tr><th>Game</th><th>Red</th><th>Draw</th><th>Blue</th></tr></thead><tbody>${Object.entries(
      games,
    )
      .filter(([id]) => id !== "mind")
      .map(([id, g]) => {
        const v = r.Totals[id];
        return `<tr><td>${g.title}</td><td>${v?.Wins[0] || 0}</td><td>${v?.Draws || 0}</td><td>${v?.Wins[1] || 0}</td></tr>`;
      })
      .join(
        "",
      )}</tbody></table><p>Same Mind · ${together?.Together || 0} / ${(together?.Matches || 0) * 6} in sync</p><small>Completed games on these two browser profiles.</small>`,
  );
}
function append(r, msg) {
  const item = document.createElement("div");
  item.className = msg.Player === r.You ? "mine" : "theirs";
  item.textContent = msg.Text;
  const log = $("#log");
  log.append(item);
  if (log.children.length > 80) log.firstChild.remove();
  log.scrollTop = log.scrollHeight;
}
export function event(r, data) {
  if (data.Message) {
    (r.Chat ??= []).push(data.Message);
    if (r.Chat.length > 80) r.Chat.shift();
    append(r, data.Message);
    if ($("#chat").hidden && data.Message.Player !== r.You)
      $("#bubble").classList.add("unread");
  } else if (data.Reaction) {
    const e = document.createElement("div");
    e.className = "reaction";
    e.textContent = data.Reaction.Text;
    e.style.left = data.Reaction.Player ? "68%" : "32%";
    document.body.append(e);
    setTimeout(() => e.remove(), 1900);
  }
}
export function social(r, send, icon) {
  if (!$("#bubble")) {
    document.body.insertAdjacentHTML(
      "beforeend",
      `<button id="bubble" aria-label="Chat" aria-controls="chat" aria-expanded="false">${icon("chat")}</button><aside id="chat" hidden aria-label="Room chat"><div class="flex"><strong>Room chat</strong><button id="expandChat" aria-controls="log" aria-expanded="false">History</button><button id="closeChat" aria-label="Close chat">×</button></div><div id="log" role="log"></div><div class="reactions">${["❤️", "😂", "🔥", "👏", "😮", "😘"].map((e) => "<button>" + e + "</button>").join("")}</div><form><input aria-label="Message" maxlength="300" placeholder="Message…" autocomplete="off"><button class="primary" aria-label="Send">${icon("arrow")}</button></form></aside>`,
    );
    const bubble = $("#bubble"),
      chat = $("#chat"),
      expand = $("#expandChat");
    function historyMode(on) {
      chat.classList.toggle("expanded", on);
      expand.textContent = on ? "Compact" : "History";
      expand.setAttribute("aria-expanded", String(on));
      $("#log").scrollTop = $("#log").scrollHeight;
    }
    function toggle(open) {
      chat.hidden = !open;
      bubble.setAttribute("aria-expanded", String(open));
      bubble.classList.remove("unread");
      historyMode(false);
      if (!open) bubble.focus({ preventScroll: true });
    }
    bubble.onclick = () => toggle(chat.hidden);
    expand.onclick = () => historyMode(!chat.classList.contains("expanded"));
    $("#closeChat").onclick = () => toggle(false);
    chat.onkeydown = (e) => {
      if (e.key === "Escape") toggle(false);
    };
    document.querySelectorAll(".reactions button").forEach(
      (b) =>
        (b.onclick = () => {
          if (send("react", 0, b.textContent)) toggle(false);
        }),
    );
    $("#chat form").onsubmit = (e) => {
      e.preventDefault();
      const input = $("#chat input");
      if (input.value.trim() && send("chat", 0, input.value)) input.value = "";
    };
  }
  document
    .querySelectorAll("#chat form button,.reactions button")
    .forEach((b) => (b.disabled = !r.Online[r.You]));
  $("#log").replaceChildren();
  for (const msg of r.Chat || []) append(r, msg);
}
