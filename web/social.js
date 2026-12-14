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
let previewTimer, partnerTimer;
function typing(name) {
  clearTimeout(partnerTimer);
  $("#typing").textContent = name ? name + " is typing…" : "";
  $("#bubble").classList.toggle("typing", !!name);
  if (name)
    partnerTimer = setTimeout(() => {
      if ($("#typing")) typing("");
    }, 4000);
}
function preview(name, text) {
  clearTimeout(previewTimer);
  const box = $("#chatPreview");
  box.replaceChildren();
  if (!text) return;
  const title = document.createElement("strong"),
    body = document.createElement("span");
  title.textContent = name;
  body.textContent = text;
  box.append(title, body);
  previewTimer = setTimeout(() => box.replaceChildren(), 3400);
}
let room, transmit;
function receipts() {
  if (!room || !$("#log")) return;
  const { Chat = [], You, Seen, Delivered, Online } = room;
  const partner = 1 - You;
  for (const tick of document.querySelectorAll("#log .tick")) {
    const id = Number(tick.dataset.id);
    const status =
      Seen[partner] >= id
        ? "Seen"
        : Delivered[partner] >= id
          ? "Delivered"
          : "Sent";
    if (tick.title === status) continue;
    tick.title = status;
    tick.setAttribute("aria-label", status);
    tick.textContent = status === "Sent" ? " ✓" : " ✓✓";
  }
  const count =
    Chat?.filter((m) => m.Player !== You && m.ID > Seen[You]).length || 0;
  const bubble = $("#bubble");
  bubble.dataset.count = count;
  bubble.classList.toggle("unread", count > 0);
  bubble.setAttribute(
    "aria-label",
    count ? "Chat, " + count + " unread" : "Chat",
  );
  if (!Online[You]) return;
  const incoming = Chat?.findLast((m) => m.Player !== You);
  if (!incoming) return;
  const log = $("#log");
  const visible =
    $("#chatLayer").open &&
    !document.hidden &&
    log.scrollHeight - log.scrollTop - log.clientHeight < 3;
  if (visible && Seen[You] < incoming.ID) transmit("seen", incoming.ID);
  else if (Delivered[You] < incoming.ID) transmit("delivered", incoming.ID);
}
document.addEventListener("visibilitychange", receipts);
function heart(item, msg) {
  const btn = item.querySelector(".heart");
  btn.textContent = msg.Hearts.some(Boolean)
    ? "❤️" + (msg.Hearts.every(Boolean) ? " 2" : "")
    : "♡";
  btn.setAttribute("aria-pressed", String(msg.Hearts[room.You]));
}
function replyTo(msg) {
  const bar = $("#reply");
  bar.hidden = !msg;
  bar.dataset.id = msg?.ID || 0;
  bar.querySelector("strong").textContent = msg
    ? "↪ " +
      (msg.Player === room.You ? "You" : room.Names[msg.Player]) +
      " · " +
      msg.Text
    : "";
  $("#chat input").focus();
}
function append(r, msg) {
  const item = document.createElement("div"),
    log = $("#log");
  item.className = msg.Player === r.You ? "mine" : "theirs";
  item.dataset.id = msg.ID;
  const body = document.createElement("span");
  body.textContent = msg.Text;
  if (msg.Reply) {
    const quote = document.createElement("button");
    quote.className = "quote";
    quote.textContent =
      (msg.Reply.Player === r.You ? "You" : r.Names[msg.Reply.Player]) +
      " · " +
      msg.Reply.Text;
    quote.onclick = () =>
      $("#log > [data-id='" + msg.Reply.ID + "']")?.scrollIntoView({
        block: "center",
      });
    item.append(quote);
  }
  item.append(body);
  item.ondragstart = (e) => e.preventDefault();
  let start;
  item.onpointerdown = (e) => {
    if (!e.isPrimary || e.target.closest("button")) return;
    start = [e.clientX, e.clientY];
    item.setPointerCapture(e.pointerId);
  };
  item.onpointermove = (e) => {
    if (start)
      item.style.translate =
        Math.min(55, Math.max(0, e.clientX - start[0])) + "px";
  };
  item.onpointercancel = () => {
    start = null;
    item.style.translate = "";
  };
  item.onpointerup = (e) => {
    const swipe =
      start && e.clientX - start[0] > 45 && Math.abs(e.clientY - start[1]) < 35;
    item.onpointercancel();
    if (swipe) {
      lastTap = -Infinity;
      replyTo(msg);
    }
  };
  const meta = document.createElement("small");
  if (msg.SentAt) {
    const date = new Date(msg.SentAt);
    const stamp = document.createElement("time");
    stamp.dateTime = date.toISOString();
    stamp.title = date.toLocaleString();
    stamp.textContent = date.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
    meta.append(stamp);
  }
  if (msg.Player === r.You) {
    const tick = document.createElement("b");
    tick.dataset.id = msg.ID;
    tick.className = "tick";
    meta.append(tick);
  }
  const like = document.createElement("button");
  like.className = "heart";
  like.setAttribute("aria-label", "Love message");
  like.onclick = () => transmit("heart", msg.ID);
  const reply = document.createElement("button");
  reply.textContent = "↩";
  reply.setAttribute("aria-label", "Reply");
  reply.onclick = () => replyTo(msg);
  meta.prepend(like, reply);
  item.append(meta);
  heart(item, msg);
  let lastTap = -Infinity;
  item.onclick = (e) => {
    if (e.target.closest("button")) return;
    if (e.timeStamp - lastTap < 350) {
      like.click();
      lastTap = -Infinity;
    } else lastTap = e.timeStamp;
  };
  log.append(item);
  if (log.children.length > 80) log.firstChild.remove();
}
function bottom() {
  const log = $("#log");
  log.scrollTop = log.scrollHeight;
}
export function event(r, data) {
  const partner = r.Names[1 - r.You];
  if ("Typing" in data) return typing(data.Typing && partner);
  if (data.Receipt) {
    if (data.Update) {
      const msg = r.Chat?.find((m) => m.ID === data.Update.ID);
      if (msg) {
        Object.assign(msg, data.Update);
        heart($("#log > [data-id='" + msg.ID + "']"), msg);
      }
    }
    r.Seen = data.Seen;
    r.Delivered = data.Delivered;
    receipts();
    return;
  }
  if (data.Message) {
    const mine = data.Message.Player === r.You,
      log = $("#log");
    const follow =
      mine || log.scrollHeight - log.scrollTop - log.clientHeight < 48;
    (r.Chat ??= []).push(data.Message);
    if (r.Chat.length > 80) r.Chat.shift();
    append(r, data.Message);
    if (follow) bottom();
    receipts();
    if (!mine) {
      typing("");
      if (!$("#chatLayer").open) {
        preview(partner, data.Message.Text);
      }
    }
  } else if (data.Reaction) {
    const e = document.createElement("div");
    e.className = "reaction";
    e.textContent = data.Reaction.Text;
    e.style.left = data.Reaction.Player ? "68%" : "32%";
    ($("#chatLayer").open ? $("#chatLayer") : document.body).append(e);
    e.onanimationend = e.onanimationcancel = () => e.remove();
  }
}
export function social(r, send, icon) {
  room = r;
  transmit = send;
  if (!$("#bubble")) {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
      <button id="bubble" aria-label="Chat" aria-haspopup="dialog" aria-controls="chatLayer" aria-expanded="false">${icon("chat")}</button>
      <div id="chatPreview" role="status"></div>
      <dialog id="chatLayer" aria-label="Room chat">
        <div id="chat">
          <div class="flex"><strong>Room chat</strong><button id="closeChat" autofocus aria-label="Close chat">×</button></div>
          <div id="log" role="log" aria-label="Messages" tabindex="0"></div>
          <div id="typing" role="status"></div>
          <div class="reactions">${["❤️", "😂", "🔥", "👏", "😮", "😘"].map((e) => "<button>" + e + "</button>").join("")}</div>
          <div id="reply" hidden><strong></strong><button aria-label="Cancel reply">×</button></div>
          <form><input aria-label="Message" maxlength="300" placeholder="Message…" autocomplete="off"><button class="primary" aria-label="Send">${icon("arrow")}</button></form>
        </div>
      </dialog>`,
    );
    const layer = $("#chatLayer"),
      bubble = $("#bubble"),
      input = $("#chat input");
    let idle,
      last = 0;
    function stop() {
      clearTimeout(idle);
      if (last && !input.disabled) send("typing", false);
      last = 0;
    }
    input.oninput = () => {
      if (!input.value.trim()) return stop();
      const now = Date.now();
      if (now - last >= 1500 && send("typing", true)) last = now;
      clearTimeout(idle);
      idle = setTimeout(stop, 2400);
    };
    input.onblur = stop;
    function fit() {
      if (!layer.open) return;
      const view = window.visualViewport;
      layer.style.height = (view?.height ?? innerHeight) + "px";
      layer.style.top = (view?.offsetTop ?? 0) + "px";
    }
    $("#log").onscroll = receipts;
    bubble.onclick = () => {
      preview();

      bubble.setAttribute("aria-expanded", "true");
      layer.showModal();
      fit();
      window.visualViewport?.addEventListener("resize", fit);
      window.visualViewport?.addEventListener("scroll", fit);
      bottom();
      receipts();
    };
    // Keep the modal in place until the entire tap has finished.
    layer.onclick = (e) => {
      if (e.target === layer) layer.close();
    };
    $("#closeChat").onclick = () => layer.close();
    layer.onclose = () => {
      stop();
      bubble.setAttribute("aria-expanded", "false");
      window.visualViewport?.removeEventListener("resize", fit);
      window.visualViewport?.removeEventListener("scroll", fit);
    };
    document.querySelectorAll(".reactions button").forEach(
      (b) =>
        (b.onclick = () => {
          if (send("react", 0, b.textContent)) layer.close();
        }),
    );
    $("#reply button").onclick = () => replyTo(null);
    $("#chat form").onsubmit = (e) => {
      e.preventDefault();
      if (
        input.value.trim() &&
        send("chat", Number($("#reply").dataset.id || 0), input.value)
      ) {
        replyTo(null);
        input.value = "";
        stop();
        input.focus();
      }
    };
  }
  if (!r.Online.every(Boolean)) typing("");
  document
    .querySelectorAll("#chat form button,#chat input,.reactions button")
    .forEach((b) => (b.disabled = !r.Online[r.You]));
  // Game updates carry the same history. Leave scroll and screen readers alone.
  const log = $("#log"),
    messages = r.Chat || [];
  if (
    log.children.length !== messages.length ||
    messages.some(
      (m, i) =>
        Number(log.children[i].dataset.id) !== m.ID ||
        log.children[i].classList.contains("mine") !== (m.Player === r.You),
    )
  ) {
    log.replaceChildren();
    for (const msg of messages) append(r, msg);
    bottom();
  }
  for (const [i, msg] of messages.entries()) heart(log.children[i], msg);
  receipts();
}
