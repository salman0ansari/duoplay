import { boards } from "./boards.js";
const $ = (s) => document.querySelector(s),
  main = $("main"),
  dialog = $("dialog");
const icons = {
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
        ? "<p>Pick a game and share the room link or code. Your partner joins from their own browser. The host rolls first.</p>"
        : "") +
      Object.entries(games)
        .filter(([k]) => !state || state.Game === k)
        .map(([, g]) => `<p><strong>${g.title}</strong><br>${g.rules}</p>`)
        .join(""),
  );
$("#close").onclick = () => dialog.close();
function modal(html) {
  $("section").innerHTML = html;
  dialog.showModal();
}
function toast(t) {
  clearTimeout(timer);
  $("#toast").textContent = t;
  timer = setTimeout(() => ($("#toast").textContent = ""), 2500);
}
function home() {
  main.className = "home";
  main.innerHTML = `<h1>Pick a game</h1><p>Choose a game and invite your player two.</p><div class="cards">${Object.entries(
    games,
  )
    .map(
      ([id, g]) =>
        `<button class="card ${id}" data-id="${id}"><div class="art"><i></i><img src="${id}.webp" alt=""></div><div class="info"><div><h2>${g.title}</h2><div class="meta"><span>${icon("people")}2 players</span><span>${icon("clock")}${g.time}</span></div></div><span class="arrow">${icon("arrow")}</span></div></button>`,
    )
    .join(
      "",
    )}</div><button class="join">${icon("join")}Join with code</button>`;
  document
    .querySelectorAll(".card")
    .forEach((b) => (b.onclick = () => entry(b.dataset.id)));
  $(".join").onclick = () => entry();
}
function entry(game, code = "") {
  modal(
    `<h2>${game ? games[game].title : "Join a room"}</h2><form><label>Your name<input name="nick" required maxlength="18" placeholder="Enter your name" autocomplete="nickname" pattern=".*[^ ].*"></label>${game ? "" : '<label>Room code<input name="code" required minlength="8" maxlength="8" placeholder="8 characters" autocapitalize="characters"></label>'}<button class="primary">${game ? "Create room" : "Join room"}${icon("arrow")}</button></form>`,
  );
  const form = $("form");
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
      Name,
      Code: game ? "" : form.code.value.trim().toUpperCase(),
    });
  };
}
localStorage.keyID ||= Array.from(
  crypto.getRandomValues(new Uint8Array(24)),
  (n) => n.toString(16).padStart(2, "0"),
).join("");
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
  const watch = () => {
    clearTimeout(watchdog);
    watchdog = setTimeout(() => {
      if (ws !== sock) return;
      sock.close();
      connect(hello);
    }, 35000);
  };
  watch();
  sock.onopen = () =>
    sock.send(JSON.stringify({ ...hello, Key: localStorage.keyID }));
  sock.onmessage = (e) => {
    if (ws !== sock) return;
    watch();
    if (e.data === "pong") return;
    const r = JSON.parse(e.data);
    if (r.Error) {
      ws = null;
      state = null;
      history.replaceState({}, "", "/");
      home();
      toast(r.Error);
      return;
    }
    hello.Code = r.Code;
    localStorage["seat" + r.Code] = r.Names[r.You];
    history.replaceState({}, "", "/#" + r.Code);
    const changed = state && r.Rev !== state.Rev;
    if (changed) chime(r.Winner >= 0 ? 920 : r.Turn === r.You ? 630 : 370);
    const prev = state;
    state = r;
    render(prev, changed);
  };
  sock.onclose = () => {
    clearTimeout(watchdog);
    if (ws !== sock) return;
    if (state) {
      state.Online[state.You] = false;
      render();
    }
    retry = setTimeout(() => connect(hello), 1200);
  };
}
setInterval(() => {
  if (ws?.readyState === 1) ws.send('{"Action":"ping"}');
}, 15000);
function send(Action, Piece = 0) {
  if (ws?.readyState === 1)
    ws.send(JSON.stringify({ Action, Piece, Rev: state.Rev }));
}
async function invite() {
  try {
    await navigator.clipboard.writeText(location.href);
    toast("Invite link copied");
  } catch {
    modal("<h2>Invite link</h2><p>Copy and send this link</p><input readonly>");
    $("input").value = location.href;
    $("input").select();
  }
}
function player(i) {
  const r = state,
    progress =
      r.Game === "ludo"
        ? r.Pieces[i].filter((v) => v === 56).length + "/4 home"
        : r.Pieces[i][0]
          ? "Square " + r.Pieces[i][0]
          : "Start";
  return `<div class="player p${i} ${r.Turn === i ? "active" : ""}"><b></b><div><strong id="name${i}"></strong><small>${!r.Names[i] ? "Open seat" : r.Online[i] ? progress : "Offline"}</small></div></div>`;
}
function render(prev, changed) {
  const r = state,
    me = r.You,
    online = r.Online.every(Boolean),
    turn = r.Turn === me,
    won = r.Winner >= 0,
    choose = r.Legal?.length,
    can = online && turn && !won;
  main.className = "room";
  main.innerHTML = `<div class="roomtitle flex"><a class="back" href="/" aria-label="Lobby">${icon("back")}</a><h2>${games[r.Game].title}</h2><button class="back" id="invite" aria-label="Copy invite">${icon("link")}</button></div><div class="players flex">${player(0)}<span>${r.Score.join(" : ")}</span>${player(1)}</div><div id="board"></div><div class="panel flex" aria-live="polite"></div>`;
  r.Names.forEach(
    (n, i) =>
      ($("#name" + i).textContent = n
        ? n + (i === me ? " (you)" : "")
        : "Waiting…"),
  );
  $("#invite").onclick = invite;
  boards[r.Game](
    $("#board"),
    r,
    can && choose ? (i) => send("move", i) : null,
    prev,
  );
  const panel = $(".panel");
  if (!r.Online[me]) panel.textContent = "Reconnecting…";
  else if (!r.Names[1]) {
    panel.innerHTML = `<div><small>Room code</small><strong>${r.Code}</strong></div><button class="primary">${icon("link")}Copy invite</button>`;
    $(".primary").onclick = invite;
  } else if (!online)
    panel.textContent = "Paused · Waiting for your partner to reconnect";
  else if (won) {
    panel.innerHTML = `<div><strong>${r.Winner === me ? "You won!" : "Your partner won!"}</strong><small>${r.Again[1 - me] ? "Rematch requested" : "Round " + (r.Round + 1)}</small></div><button class="primary" ${r.Again[me] ? "disabled" : ""}>${r.Again[me] ? "Waiting…" : "Rematch"}</button>`;
    $(".primary").onclick = () => send("again");
  } else {
    panel.innerHTML = `<div><strong>${turn ? (choose ? "Pick a pawn" : "Your turn") : "Partner’s turn"}</strong><small>${r.Note || (choose ? "Choose a glowing pawn" : turn ? "Tap to roll" : "Waiting for a move")}</small></div><button class="primary" ${can && !choose ? "" : "disabled"}><span class="die ${changed ? "spin" : ""}">${Array.from({ length: 9 }, (_, i) => '<i style="opacity:' + Number(["", "4", "08", "048", "0268", "02468", "023568"][r.Die || 1].includes(i)) + '"></i>').join("")}</span>${choose || !turn ? "Rolled " + (r.Die || "–") : "Roll dice"}</button>`;
    $(".primary").onclick = () => send("roll");
  }
}
home();
const code = location.hash.slice(1).toUpperCase();
if (code)
  localStorage["seat" + code]
    ? connect({ Code: code, Name: localStorage["seat" + code] })
    : entry(null, code);
window.addEventListener("hashchange", () => location.reload());
