import { chime, buzz } from "../app/feedback";
import { update } from "../stores/session";
import { icon } from "../app/icons";
import { games } from "../games/library";
import { esc, paint } from "../games/catalog.js";
import {
  switcher,
  stats,
  social,
  event,
  randomGame,
} from "../features/room/social.js";

const $ = (s) => document.querySelector(s),
  dialog = $("dialog");
let state, ws, retry, timer;
$("#help").innerHTML = icon("help");
$("#help").onclick = () =>
  modal(
    "<h2>How to play</h2>" +
      (!state
        ? "<p>Pick a game and share the room link or code. Your partner joins from their own browser. Return from the lobby to resume. Use Switch to propose another game in the same room.</p>"
        : "") +
      Object.entries(games)
        .filter(([k]) => !state || state.Game === k)
        .map(([, g]) => `<p><strong>${g.title}</strong><br>${g.rules}</p>`)
        .join(""),
  );
$("#close").onclick = () => dialog.close();
function modal(html) {
  $("section").innerHTML = html;
  if (navigator.vibrate && html.startsWith("<h2>How to play")) {
    const vibration = document.createElement("button");
    vibration.className = "primary";
    const update = () =>
      (vibration.textContent =
        "Haptics · " + (localStorage.haptics === "off" ? "Off" : "On"));
    update();
    vibration.onclick = () => {
      localStorage.haptics = localStorage.haptics === "off" ? "on" : "off";
      update();
    };
    $("section").prepend(vibration);
  }
  dialog.showModal();
}
function toast(t) {
  clearTimeout(timer);
  $("#toast").textContent = t;
  timer = setTimeout(() => ($("#toast").textContent = ""), 2500);
}
const featured = ["ludo", "snakes"];
const cover = (id) => games[id].art || "assets/covers/" + id + ".webp";
let requestedGame;
async function loadDuos(container) {
  try {
    const res = await fetch("/duos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ Key: localStorage.keyID }),
    });
    if (!res.ok) throw Error();
    for (const d of await res.json()) {
      if (!games[d.Game] || !container.isConnected) continue;
      const row = document.createElement("div");
      row.className = "duo";
      row.innerHTML =
        "<div><small>Paired with</small><strong>" +
        esc(d.Partner) +
        "</strong></div><button>Choose game</button><button>Play</button>";
      const open = (game) => {
        requestedGame = game;
        dialog.close();
        connect({ Code: d.Code, Name: d.Name });
      };
      row.lastChild.onclick = () => open(d.Game);
      row.querySelector("button").onclick = () => {
        modal(
          "<h2>Play with " +
            esc(d.Partner) +
            '</h2><p>Choosing a different game sends a suggestion to your partner.</p><div class="selectgame">' +
            Object.keys(games)
              .map(
                (id) =>
                  '<button data-choice="' +
                  id +
                  '"><img src="' +
                  cover(id) +
                  '" alt="">' +
                  games[id].title +
                  "</button>",
              )
              .join("") +
            "</div>",
        );
        dialog
          .querySelectorAll("[data-choice]")
          .forEach((b) => (b.onclick = () => open(b.dataset.choice)));
      };
      container.append(row);
    }
  } catch {
    if (container.isConnected)
      container.textContent =
        "Could not load paired rooms. Use Resume to rejoin.";
  }
}
function pairing(r) {
  if (!r.Names[1]) return;
  const votes = r.PairVotes,
    paired = votes.every(Boolean);
  const btn = document.createElement("button");
  btn.className = "pair";
  btn.textContent = paired
    ? "Paired · Manage"
    : votes[r.You]
      ? "Pairing requested"
      : votes[1 - r.You]
        ? "Accept pairing"
        : "Pair up";
  btn.disabled = !joined;
  btn.onclick = () => {
    const cancel = votes[r.You];
    modal(
      "<h2>" +
        (paired ? "Your duo" : cancel ? "Pending request" : "Pair up?") +
        "</h2><p>" +
        esc(r.Names[1 - r.You]) +
        " and you can reopen this room from the lobby on these browsers. Either player can unpair. Your room and chat stay available.</p><button class='primary' id='pairConfirm'>" +
        (paired
          ? "Unpair"
          : cancel
            ? "Cancel request"
            : votes[1 - r.You]
              ? "Accept pairing"
              : "Send request") +
        "</button>",
    );
    $("#pairConfirm").onclick = () => {
      send(cancel ? "unpair" : "pair");
      dialog.close();
    };
  };
  $("#chat .flex strong").after(btn);
}
function home() {
  $("#bubble")?.remove();
  $("#chatLayer")?.remove();
  $("#chatPreview")?.remove();
  update({});
}
function entry(game, code = "") {
  modal(
    `<h2>${game ? games[game].title : "Join a room"}</h2><form><label>Your name<input name="nick" required maxlength="18" placeholder="Enter your name" autocomplete="nickname" pattern=".*[^ ].*"></label>${game ? "" : '<label>Room code<input name="code" required minlength="8" maxlength="8" placeholder="8 characters" autocapitalize="characters"></label>'}<button class="primary">${game ? "Create room" : "Join room"}${icon("arrow")}</button></form>`,
  );
  const form = $("dialog form");
  form.nick.value = localStorage.nick || "";
  if (!game) form.code.value = code;
  form.onsubmit = (e) => {
    e.preventDefault();
    const Name = form.nick.value.trim();
    if (!Name) return;
    localStorage.nick = Name;
    dialog.close();
    connect({
      Game: game,
      CreateID: game ? nonce() : undefined,
      Name,
      Code: game ? "" : form.code.value.trim().toUpperCase(),
    });
  };
}
function nonce() {
  return Array.from(crypto.getRandomValues(new Uint8Array(24)), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
localStorage.keyID ||= nonce();

// Keep private drafts in this tab only. Disconnects unmount the answer form,
// so neither the DOM nor an open WebSocket proves a submission succeeded.
let draft,
  pending,
  joined = false,
  lastSeen = 0;
function draftKey(r) {
  return [r.Code, r.Game, r.Round, r.Step, r.You].join(":");
}
function restoreDraft(r, wasFocused) {
  const key = draftKey(r);
  if (draft?.key !== key || r.Locked?.[r.You] || r.Reveal || r.Winner >= 0)
    draft = { key, text: "" };
  const input = $(".answer input");
  if (!input) return;
  input.value = draft.text;
  input.oninput = () => {
    if (draft.key === key) draft.text = input.value;
  };
  if (wasFocused) input.focus({ preventScroll: true });
}
function acknowledge({ Ack, Accepted }) {
  if (pending?.id !== Ack) return;
  const request = pending;
  pending = null;
  if (request.key !== draft?.key) return;
  if (!Accepted) {
    toast("Not submitted. Please try again.");
  } else if (draft.text === request.text) {
    draft.text = "";
    const input = $(".answer input");
    if (input) input.value = "";
  }
}
function connect(hello) {
  clearTimeout(retry);
  if (!state) update({ connecting: true });
  const sock = (ws = new WebSocket(
    (location.protocol === "https:" ? "wss" : "ws") +
      "://" +
      location.host +
      "/live",
  ));
  let watchdog;
  function disconnect() {
    clearTimeout(watchdog);
    if (ws !== sock) return;
    ws = null;
    joined = false;
    pending = null;
    sock.close();
    if (state) {
      state.Online[state.You] = false;
      render();
    }
    retry = setTimeout(() => connect(hello), 1200);
  }
  const watch = () => {
    clearTimeout(watchdog);
    lastSeen = Date.now();
    watchdog = setTimeout(disconnect, 35000);
  };
  watch();
  sock.onopen = () => {
    if (ws === sock)
      sock.send(
        JSON.stringify({
          ...hello,
          SupportsTyping: true,
          ChatUpdates: true,
          Key: localStorage.keyID,
        }),
      );
  };
  sock.onmessage = (e) => {
    if (ws !== sock) return;
    watch();
    if (e.data === "pong") return;
    const r = JSON.parse(e.data);
    if (r.Frame || r.Signal) {
      if (state?.Round !== r.Round) return;
      if (r.Frame) {
        state.Live = r.Frame;
        state.Points = r.Points;
        update({ room: { ...state } });
      } else if (r.Step === state.Step)
        window.dispatchEvent(
          new CustomEvent("duo-signal", { detail: r.Signal }),
        );
      return;
    }
    if (r.Ice) {
      $("#board")?.paintRink?.(r.Ice);
      return;
    }
    if (r.SaveError) toast("Could not save this room to disk");
    if (r.Ack) return acknowledge(r);
    if (r.Receipt || r.Message || r.Reaction || "Typing" in r) {
      event(state, r);
      return;
    }
    if (r.Guess) {
      state.Rev = r.Rev;
      state.LastGuess = r.Guess;
      const caption = $(".panel small");
      if (caption) caption.textContent = "Last guess · " + r.Guess;
      if ($(".answer input")) $(".answer input").placeholder = "Try again…";
      return;
    }
    if (r.Stroke) {
      (state.Ink ??= []).push(r.Stroke);
      paint(r.Stroke);
      return;
    }
    if (r.Error) {
      requestedGame = null;
      if (r.Error.includes("expired"))
        localStorage.duoRooms = JSON.stringify(
          JSON.parse(localStorage.duoRooms || "[]").filter(
            (item) => item.code !== hello.Code,
          ),
        );
      clearTimeout(watchdog);
      ws = null;
      joined = false;
      pending = draft = state = null;
      sock.close();
      history.replaceState({}, "", "/");
      home();
      toast(r.Error);
      return;
    }
    joined = true;
    hello.Code = r.Code;
    delete hello.CreateID;
    localStorage.duoRooms = JSON.stringify(
      [
        {
          code: r.Code,
          game: r.Game,
          names: r.Names.filter(Boolean).join(" & "),
        },
        ...JSON.parse(localStorage.duoRooms || "[]").filter(
          (x) => x.code !== r.Code,
        ),
      ].slice(0, 24),
    );

    localStorage["seat" + r.Code] = r.Names[r.You];
    history.replaceState({}, "", "/#" + r.Code);
    const changed = state && r.Rev !== state.Rev;
    if (changed && r.Game !== "ludo")
      chime(r.Winner >= 0 ? 920 : r.Turn === r.You ? 630 : 370);
    if (changed && r.Game !== "ludo")
      buzz(
        r.Winner === r.You
          ? [35, 55, 65]
          : r.Turn === r.You
            ? [18, 35, 18]
            : 15,
      );
    const prev = state;
    if (prev && prev.Round !== r.Round) dialog.close();
    state = r;
    render(prev, changed);
    if (requestedGame) {
      const id = requestedGame;
      requestedGame = null;
      if (id !== r.Game && r.PairVotes.every(Boolean) && !r.Proposal)
        send("switch", 0, "", id);
    }
  };
  sock.onclose = disconnect;
}
setInterval(() => {
  if (joined && ws?.readyState === WebSocket.OPEN) ws.send('{"Action":"ping"}');
}, 15000);
function send(Action, Piece = 0, Text = "", Game = "", Stroke, ProposalID) {
  if (
    !joined ||
    ws?.readyState !== WebSocket.OPEN ||
    !state ||
    Date.now() - lastSeen >= 35000
  ) {
    if (joined && ws) ws.close();
    toast("Reconnecting…");
    return false;
  }
  if (["delivered", "seen"].includes(Action)) {
    ws.send(JSON.stringify({ Action, MessageID: Piece }));
    return true;
  }
  if (Action === "typing") {
    ws.send(JSON.stringify({ Action, Typing: Piece }));
    return true;
  }
  let RequestID;
  if (Action === "answer" || Action === "guess") {
    if (pending) return false;
    RequestID = nonce();
    pending = { id: RequestID, key: draftKey(state), text: Text };
  }
  ws.send(
    JSON.stringify({
      Action,

      MessageID: Action === "chat" ? Piece : undefined,
      RequestID,
      ProposalID,
      Piece,
      Text,
      Game,
      Stroke,
      Rev: state.Rev,
      Round: state.Round,
      Step: state.Step,
    }),
  );
  return true;
}
async function invite() {
  try {
    await navigator.clipboard.writeText(location.href);
    toast("Invite link copied");
  } catch {
    modal("<h2>Invite link</h2><p>Copy and send this link</p><input readonly>");
    $("dialog input").value = location.href;
    $("dialog input").select();
  }
}
function render(prev, changed) {
  update({ room: { ...state }, prev, changed });
}
function attachChat(r) {
  social(state, send, icon);
  $("#chat .pair")?.remove();
  pairing(r);
}
export function initialize() {
  const code = location.hash.slice(1).toUpperCase();
  if (code)
    localStorage["seat" + code]
      ? connect({ Code: code, Name: localStorage["seat" + code] })
      : entry(null, code);
  window.addEventListener("hashchange", () => location.reload());
}

export {
  entry,
  loadDuos,
  icon,
  cover,
  games,
  featured,
  randomGame,
  send,
  modal,
  switcher,
  stats,
  invite,
  attachChat,
  restoreDraft,
  chime,
  buzz,
};
