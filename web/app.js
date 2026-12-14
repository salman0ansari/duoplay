import { additions, custom, esc, paint, progress } from "./games.js";
import { switcher, stats, social, event, randomGame } from "./social.js";
import { ludoUI } from "./ludo.js";
import { boards } from "./boards.js";
const $ = (s) => document.querySelector(s),
  main = $("main"),
  dialog = $("dialog");
const icons = {
  chat: "M21 11a9 9 0 0 1-12 8.5L3 21l1.5-5A9 9 0 1 1 21 11 M8 10h8m-8 4h5",
  random:
    "M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3",
  stats: "M4 20v-7h4v7zM10 20V4h4v16zM16 20V9h4v11z",
  games: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  sound: "M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14",
  mute: "M3 9h4l5-4v14l-5-4H3z M16 10l5 5m0-5-5 5",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 3q-1 .5-1 2m0 3v.1",
  arrow: "M4 12h16m-7-7 7 7-7 7",
  back: "M20 12H4m7-7-7 7 7 7",
  people:
    "M12 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M1 20v-1q0-5 7-5t7 5v1 M16 4q6 4 0 8m2 3q4 1 4 5",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2",
  join: "M12 4h8v16h-8 M2 12h12m-5-5 5 5-5 5",
  link: "M9 14l6-6m-5 0 3-3a4.5 4.5 0 1 1 6 6l-3 3m-2 1-3 3a4.5 4.5 0 1 1-6-6l3-3",
};
const icon = (k) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
const games = {
  ludo: {
    title: "Ludo",
    time: "15–30 min",
    rules:
      "Roll a six to bring a pawn out. Tap a glowing pawn to move. Land on rivals to send them back, except on stars and starts. Sixes, captures and reaching home give another roll. A third consecutive six ends your turn. Get all four home by exact rolls.",
  },
  snakes: {
    title: "Snakes & Ladders",
    time: "5–10 min",
    rules:
      "Start off the board. Roll to move automatically. Climb from the foot of a ladder or slide down from a snake’s head. Six earns another roll. Reach 100 exactly to win.",
  },
  ...additions,
};
let state,
  ws,
  retry,
  timer,
  ctx,
  muted = localStorage.mute === "1";
function audio() {
  if (!muted && window.AudioContext) {
    ctx ??= new AudioContext();
    ctx.resume();
  }
}
document.addEventListener("pointerdown", audio);
function buzz(pattern = 12) {
  if (!document.hidden && localStorage.haptics !== "off")
    navigator.vibrate?.(pattern);
}
document.addEventListener("click", (e) => {
  if (
    e.target.closest("button:enabled") &&
    !e.target.closest(".panel .primary, .pawn, [data-move]")
  )
    buzz();
});
function chime(freq = 510) {
  if (muted || !ctx) return;
  let osc = ctx.createOscillator(),
    gain = ctx.createGain(),
    t = ctx.currentTime;
  osc.frequency.value = freq;
  osc.type = "sine";
  gain.gain.setValueAtTime(0.1, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(t + 0.21);
}
function volume() {
  $("#sound").innerHTML = icon(muted ? "mute" : "sound");
  $("#sound").title = muted ? "Turn sound on" : "Mute sound";
}
volume();
$("#sound").onclick = () => {
  muted = !muted;
  localStorage.mute = +muted;
  audio();
  volume();
  chime();
};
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
const cover = (id) => games[id].art || id + ".webp";
function card(id) {
  const g = games[id];
  return `<button class="card ${id}" style="--accent:${g.color || ""}" data-id="${id}"><div class="art"><i></i><img src="${cover(id)}" alt=""></div><div class="info"><div><h2>${g.title}</h2><div class="meta"><span>${icon("people")}2 players</span><span>${icon("clock")}${g.time}</span></div></div><span class="arrow">${icon("arrow")}</span></div></button>`;
}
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
  main.className = "home";
  $("#bubble")?.remove();
  $("#chatLayer")?.close();
  $("#chatLayer")?.remove();
  $("#chatPreview")?.remove();
  const saved = JSON.parse(localStorage.duoRooms || "[]").filter(
    (item) => games[item.game] && /^[A-Z2-7]{8}$/.test(item.code),
  );

  main.innerHTML = `<div class="intro"><div><h1>Pick a game</h1><p>${Object.keys(games).length} games. Just the two of you.</p></div><div class="actions"><button id="random">${icon("random")}Surprise me</button><button class="join">${icon("join")}Join with code</button></div></div>
 <div id="duos"></div>
 ${saved.length ? `<div class="resume"><a href="/#${saved[0].code}"><img src="${cover(saved[0].game)}" alt=""><div><strong>Resume · ${games[saved[0].game].title}</strong><small>${esc(saved[0].names)} · ${saved[0].code}</small></div>${icon("arrow")}</a>${saved.length > 1 ? '<button id="rooms">My rooms</button>' : ""}</div>` : ""}<div class="cards featured" role="group" aria-label="Featured games">${featured.map(card).join("")}</div>
 <h2 class="gallery-title" id="more">More games</h2>
 <div class="cards gallery" role="group" aria-labelledby="more">${Object.keys(
   games,
 )
   .filter((id) => !featured.includes(id))
   .map(card)
   .join("")}</div>`;
  loadDuos($("#duos"));
  $("#random").onclick = () => entry(randomGame(games));
  if ($("#rooms"))
    $("#rooms").onclick = () =>
      modal(
        '<h2>My rooms</h2><div class="selectgame">' +
          saved
            .map(
              (item) =>
                `<a href="/#${item.code}">${games[item.game].title} · ${item.code}</a>`,
            )
            .join("") +
          "</div>",
      );

  document
    .querySelectorAll(".card")
    .forEach((b) => (b.onclick = () => entry(b.dataset.id)));
  $(".join").onclick = () => entry();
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
  if (!state)
    main.innerHTML = '<p>Connecting…</p><a class="join" href="/">Cancel</a>';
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
function player(i) {
  const r = state;
  return `<div class="player p${i} ${r.Turn === i && !["mind", "emoji", "rps", "escape", "hockey"].includes(r.Game) ? "active" : ""}"><b></b><div><strong id="name${i}"></strong><small>${!r.Names[i] ? "Open seat" : r.Online[i] ? progress(r, i) : "Offline"}</small></div></div>`;
}
function render(prev, changed) {
  const r = state,
    me = r.You,
    online = r.Online.every(Boolean),
    turn = r.Turn === me,
    won = r.Winner >= 0,
    choose = r.Legal?.length,
    can = online && turn && !won && !r.PauseVotes.every(Boolean);
  const focused =
    document.activeElement.matches(".answer input") &&
    prev &&
    draftKey(prev) === draftKey(r);
  if (prev && r.Round !== prev.Round) dialog.close();
  $(".stackTray")?.close();
  const ludo = r.Game === "ludo";
  const actions = `<div class="roomactions"><button id="switch">${icon("games")}Switch</button><button id="shuffle">${icon("random")}Random</button><button id="stats">${icon("stats")}Stats</button></div>`;
  main.className = "room";
  main.classList.toggle("arrive", !prev || prev.Round !== r.Round);
  main.innerHTML = `<div class="roomtitle flex"><a class="back" href="/" aria-label="Lobby">${icon("back")}</a><h2>${games[r.Game].title}</h2>${ludo ? "" : `<button class="back" id="invite" aria-label="Copy invite">${icon("link")}</button>`}</div><div class="players flex">${player(0)}<span>${r.Score.join(" : ")}</span>${player(1)}</div><div class="playfield"><div id="board"></div></div><div class="panel flex" aria-live="polite"></div><div id="proposal" aria-live="polite"></div>${ludo ? "" : actions}`;
  social(r, send, icon);
  $("#chat .pair")?.remove();
  pairing(r);
  if (!ludo) {
    $("#switch").onclick = () => switcher(r, games, modal, send);
    $("#shuffle").onclick = () => switcher(r, games, modal, send, true);
    $("#stats").onclick = () => stats(r, games, modal);
    $("#switch").disabled = $("#shuffle").disabled = !joined || !!r.Proposal;
  }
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
  if (!ludo) $("#invite").onclick = invite;
  const panel = $(".panel");
  if (!boards[r.Game]) {
    custom($("#board"), panel, r, send);
    restoreDraft(r, focused);
  } else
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
home();
const code = location.hash.slice(1).toUpperCase();
if (code)
  localStorage["seat" + code]
    ? connect({ Code: code, Name: localStorage["seat" + code] })
    : entry(null, code);
window.addEventListener("hashchange", () => location.reload());
