import { boards } from "./boards.js";
const $ = (s) => document.querySelector(s);
const faces = ["", "🐯", "🐼", "🦊", "🐸", "🐱", "🐧", "🦁"];
const themes = ["Classic", "Midnight", "Pastel", "Wooden", "Neon"];
const toggles = {
  autoMove: "Auto move",
  autoRoll: "Auto roll",
  danger: "Danger hints",
};
function settings(r, send, modal, reschedule) {
  modal(
    `<h2>Ludo settings</h2><div class="options">${Object.entries(toggles)
      .map(
        ([key, title]) =>
          '<button data-toggle="' +
          key +
          '" aria-pressed="' +
          (localStorage[key] === "on") +
          '">' +
          title +
          "</button>",
      )
      .join(
        "",
      )}<button id="haptics" aria-pressed="${localStorage.haptics !== "off"}">Haptics</button></div><p>Turn timer · host sets before play</p><div class="options timer">${[15, 30, 60, -1].map((t) => '<button data-seconds="' + t + '" aria-pressed="' + ((r.TimerSeconds || 30) === t) + '" ' + (r.You || r.History?.length || r.Die ? "disabled" : "") + ">" + (t < 0 ? "Off" : t + "s") + "</button>").join("")}</div><p>Board theme</p><div class="options themes">${themes.map((t) => '<button aria-pressed="' + (t === (localStorage.boardTheme || "Classic")) + '">' + t + "</button>").join("")}</div><p>Your avatar</p><div class="options faces">${faces.map((f, i) => '<button aria-pressed="' + (r.Avatars[r.You] === i) + '">' + (f || "Aa") + "</button>").join("")}</div>`,
  );
  document.querySelectorAll(".timer button").forEach(
    (b) =>
      (b.onclick = () => {
        send("timer", Number(b.dataset.seconds));
        $("dialog").close();
      }),
  );
  document.querySelectorAll("[data-toggle]").forEach(
    (b) =>
      (b.onclick = () => {
        const k = b.dataset.toggle;
        localStorage[k] = localStorage[k] === "on" ? "off" : "on";
        b.setAttribute("aria-pressed", String(localStorage[k] === "on"));
        $("#board").classList.toggle("hints", localStorage.danger === "on");
        reschedule();
      }),
  );
  $("#haptics").onclick = (e) => {
    localStorage.haptics = localStorage.haptics === "off" ? "on" : "off";
    e.target.setAttribute(
      "aria-pressed",
      String(localStorage.haptics !== "off"),
    );
  };
  document.querySelectorAll(".themes button").forEach(
    (btn) =>
      (btn.onclick = () => {
        localStorage.boardTheme = btn.textContent;
        $("#board").dataset.theme = btn.textContent;
        document
          .querySelectorAll(".themes button")
          .forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      }),
  );
  document.querySelectorAll(".faces button").forEach(
    (btn, i) =>
      (btn.onclick = () => {
        send("avatar", i);
        $("dialog").close();
      }),
  );
}
export function ludoUI(r, prev, send, modal, chime) {
  for (const i of [0, 1]) {
    const face = $(".player.p" + i + " b");
    face.className = "avatar";
    face.textContent =
      faces[r.Avatars[i]] || Array.from(r.Names[i])[0]?.toUpperCase() || "?";
  }
  $("#board").dataset.theme = localStorage.boardTheme || "Classic";
  if (r.Winner < 0 && r.Online.every(Boolean)) {
    const paused = r.PauseVotes.every(Boolean);
    const pause = document.createElement("button");
    pause.id = "pause";
    pause.textContent = paused
      ? "Resume"
      : r.PauseVotes[r.You]
        ? "Cancel pause"
        : r.PauseVotes[1 - r.You]
          ? "Accept pause"
          : "Pause";
    pause.onclick = () => send("pause");
    if (paused) $(".panel").textContent = "Game paused";
    $("#board .corner.p" + (1 - r.Turn)).append(pause);
  }
  const board = $("#board");
  board.classList.toggle("hints", localStorage.danger === "on");
  let autoTimer;
  function reschedule() {
    clearTimeout(autoTimer);
    autoTimer = setTimeout(automatic, 1450);
  }
  function automatic() {
    if (
      !board.isConnected ||
      r.Turn !== r.You ||
      r.Winner >= 0 ||
      !r.Online.every(Boolean) ||
      r.PauseVotes.every(Boolean)
    )
      return;
    if (document.hidden || $("dialog[open]")) {
      autoTimer = setTimeout(automatic, 400);
      return;
    }
    if (r.Legal?.length) {
      if (
        localStorage.autoMove === "on" &&
        new Set(r.Legal.map((i) => r.Pieces[r.You][i])).size === 1
      )
        send("move", r.Legal[0]);
    } else if (localStorage.autoRoll === "on") send("roll");
  }
  reschedule();
  const quick = document.createElement("div");
  quick.className = "quick";
  for (const emoji of ["❤️", "😂", "🔥", "👏", "😮", "😘"]) {
    const btn = document.createElement("button");
    btn.textContent = emoji;
    btn.disabled = !r.Online[r.You];
    btn.onclick = () => send("react", 0, emoji);
    quick.append(btn);
  }
  $(".panel").after(quick);
  const latest = r.History?.at(-1);
  const fresh =
    latest &&
    prev?.Round === r.Round &&
    r.History.length !== (prev.History?.length || 0);
  if (fresh) {
    const tones =
      r.Winner >= 0
        ? [523, 659, 784, 1046]
        : latest.Note === "Captured!"
          ? [400, 210, 130]
          : latest.Note === "Home!"
            ? [660, 880, 1100]
            : latest.Pawn === -1
              ? [270, 340, 410]
              : [560];
    tones.forEach((hz, i) => setTimeout(() => chime(hz), i * 90));
  }
  if (fresh && navigator.vibrate && localStorage.haptics !== "off") {
    if (latest.Note === "Captured!") navigator.vibrate([40, 35, 60]);
    else if (latest.Pawn === -1) navigator.vibrate(25);
  }
  if (r.Winner >= 0) {
    const result = document.createElement("div");
    result.className = "victory";
    const log = r.History || [],
      mine = log.filter((h) => h.Player === r.Winner);
    result.innerHTML =
      "<strong>🏆 " +
      (r.Winner === r.You ? "You won!" : "Partner won!") +
      "</strong><span>" +
      mine.filter((h) => h.Pawn === -1).length +
      " rolls · " +
      mine.filter((h) => h.Note === "Captured!").length +
      " captures · " +
      mine.filter((h) => h.Pawn === -1 && h.Die === 6).length +
      " sixes</span>";
    $("#board").append(result);
  }
  const corner = $(".corner.p" + r.Turn);
  if (r.Deadline) {
    const time = document.createElement("strong");
    time.className = "clock";
    corner.append(time);
    const end = performance.now() + r.Deadline - r.ServerTime;
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((end - performance.now()) / 1000));
      time.textContent = seconds + "s";
      time.classList.toggle("urgent", seconds <= 5);
      if (time.isConnected && seconds) setTimeout(tick, 250);
    };
    tick();
  }
  const cube = document.createElement("div");
  cube.className = "cube";
  cube.setAttribute("aria-label", "Die " + (r.Die || "–"));
  const pips = ["", "4", "08", "048", "0268", "02468", "023568"];
  const value = r.Die || 1;
  const rest = [1, 2, 3, 4, 5, 6].filter((n) => n !== value && n !== 7 - value);
  for (const n of [value, 7 - value, ...rest]) {
    const side = document.createElement("div");
    side.className = "die";
    for (let i = 0; i < 9; i++) {
      const dot = document.createElement("i");
      dot.style.opacity = Number(pips[n].includes(i));
      side.append(dot);
    }
    cube.append(side);
  }
  corner.append(cube);
  if (
    prev?.Round === r.Round &&
    prev.Rev !== r.Rev &&
    !prev.Legal?.length &&
    r.Die &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    cube.animate(
      [
        {
          transform:
            "perspective(400px) rotateX(-540deg) rotateY(450deg) scale(.75)",
        },
        {
          transform: "perspective(400px) rotateX(0deg) rotateY(0deg) scale(1)",
        },
      ],
      { duration: 560, easing: "ease-out" },
    );
  const prefs = document.createElement("button");
  prefs.className = "back prefs";
  prefs.textContent = "⚙";
  prefs.setAttribute("aria-label", "Ludo settings");
  prefs.onclick = () => settings(r, send, modal, reschedule);
  $("#invite").before(prefs);
  const log = document.createElement("button");
  log.className = "back historyButton";
  log.textContent = "↺";
  log.setAttribute("aria-label", "Move history");
  log.onclick = () => history(r, modal);
  prefs.before(log);
}

function describe(h) {
  const who = h.Player ? "Blue" : "Red";
  return (
    who +
    (h.Pawn === -1
      ? " rolled " + h.Die
      : h.Pawn === -2
        ? " timed out"
        : " moved pawn " + (h.Pawn + 1)) +
    (h.Note ? " · " + h.Note : "")
  );
}
function history(r, modal) {
  modal('<h2>Move history</h2><div class="history"></div>');
  if (r.History?.length) {
    const play = document.createElement("button");
    play.className = "primary";
    play.textContent = "Replay round";
    play.onclick = () => replay(r, modal);
    $(".history").before(play);
  }
  const box = $(".history");
  for (const [i, h] of (r.History || []).entries()) {
    const row = document.createElement("p");
    row.textContent = i + 1 + ". " + describe(h);
    box.prepend(row);
  }
  if (!box.children.length) box.textContent = "Roll to begin";
}

function replay(r, modal) {
  modal(
    '<h2>Round replay</h2><div class="playfield"><div id="replayBoard"></div></div><p id="caption"></p><input type="range" aria-label="Replay position" min="0" value="0" max="' +
      r.History.length +
      '"><button class="primary" id="playback">Pause</button>',
  );
  const el = $("#replayBoard"),
    slider = $("dialog input[type=range]"),
    btn = $("#playback");
  let timer, prev;
  function show(n) {
    const h = r.History[n - 1];
    const state = {
      ...r,
      Die: h?.Die || 0,
      Pieces: h?.Pieces || [
        [-1, -1, -1, -1],
        [-1, -1, -1, -1],
      ],
      Legal: [],
      History: r.History.slice(0, n),
    };
    el.dataset.theme = localStorage.boardTheme || "Classic";
    boards.ludo(el, state, null, prev);
    prev = state;
    slider.value = n;
    $("#caption").textContent = h ? describe(h) : "Start of round";
    if (n === r.History.length) stop();
  }
  function stop() {
    clearInterval(timer);
    timer = null;
    btn.textContent = "Play";
  }
  function play() {
    btn.textContent = "Pause";
    if (+slider.value === r.History.length) show(0);
    timer = setInterval(() => {
      if (!el.isConnected) return stop();
      show(+slider.value + 1);
    }, 1250);
  }
  slider.oninput = () => {
    stop();
    prev = null;
    show(+slider.value);
  };
  btn.onclick = () => (timer ? stop() : play());
  $("dialog").addEventListener("close", stop, { once: true });
  show(0);
  play();
}
