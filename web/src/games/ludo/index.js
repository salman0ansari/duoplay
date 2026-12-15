const $ = (s) => document.querySelector(s);
const faces = ["", "🐯", "🐼", "🦊", "🐸", "🐱", "🐧", "🦁"];
export function ludoUI(r, prev, send, chime, buzz) {
  for (const i of [0, 1]) {
    const face = $(".player.p" + i + " b");
    face.className = "avatar";
    face.textContent =
      faces[r.Avatars[i]] || Array.from(r.Names[i])[0]?.toUpperCase() || "?";
  }
  $("#board").dataset.theme = localStorage.boardTheme || "Midnight";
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
    $(".roomtitle").append(pause);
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
  if (fresh && latest.Pawn !== -2) {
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
  if (fresh && latest.Pawn === -1 && r.Die === 6 && r.Sixes > 0) {
    const banner = document.createElement("strong");
    banner.className = "streak";
    banner.textContent = r.Sixes === 2 ? "Double six!" : "Lucky six!";
    board.after(banner);
    setTimeout(() => banner.remove(), 1450);
  }
  if (fresh)
    buzz(
      r.Winner >= 0
        ? [40, 40, 60, 40, 80]
        : latest.Note === "Captured!"
          ? [40, 35, 60]
          : latest.Note === "Home!"
            ? [25, 35, 45]
            : latest.Pawn === -1
              ? 25
              : 14,
    );
  if (r.Winner >= 0) {
    const result = document.createElement("div");
    result.className = "victory";
    const title = document.createElement("strong");
    title.textContent = "🏆 " + r.Names[r.Winner] + " wins!";
    const caption = document.createElement("span");
    caption.textContent =
      r.Winner === r.You
        ? "All four home. Beautiful finish!"
        : "All four home. Ready for a rematch?";
    result.append(title, caption);
    if (fresh && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      for (let i = 0; i < 75; i++) {
        const bit = document.createElement("i");
        bit.style.cssText =
          "position:fixed;pointer-events:none;top:-16px;width:8px;height:13px;z-index:8;left:" +
          Math.random() * 100 +
          "%;background:" +
          ["#ffcc57", "#ff527c", "#46dcca", "#bf98ff"][i % 4];
        document.body.append(bit);
        bit.animate(
          [
            { transform: "translate(0,0)" },
            {
              transform:
                "translate(" +
                (Math.random() - 0.5) * 38 +
                "vw,110dvh) rotate(800deg)",
            },
          ],
          {
            duration: 1900 + Math.random() * 1200,
            delay: Math.random() * 800,
            easing: "ease-in",
          },
        ).onfinish = () => bit.remove();
      }
    }
    $("#board").append(result);
  }

  if (r.Deadline) {
    const time = document.createElement("strong");
    time.className = "clock";
    $("#pause").before(time);
    const end =
      performance.now() +
      Math.min((r.TimerSeconds || 30) * 1000, r.Deadline - r.ServerTime);
    const tick = () => {
      const seconds = Math.max(
        0,
        Math.ceil(Math.floor(end - performance.now()) / 1000),
      );
      time.textContent = seconds + "s";
      time.classList.toggle("urgent", seconds <= 5);
      if (time.isConnected && seconds) setTimeout(tick, 250);
    };
    tick();
  }
  const die = $(".panel .die"),
    choice = $(".panel .moves");
  if (!die && !choice) return;
  const cube = document.createElement("span");
  cube.className = "cube";
  cube.setAttribute("aria-label", "Die " + (r.Die || "–"));
  const pips = ["", "4", "08", "048", "0268", "02468", "023568"];
  const value = r.Die || 1;
  const rest = [1, 2, 3, 4, 5, 6].filter((n) => n !== value && n !== 7 - value);
  for (const n of [value, 7 - value, ...rest]) {
    const side = document.createElement("span");
    side.className = "die";
    for (let i = 0; i < 9; i++) {
      const dot = document.createElement("i");
      dot.style.opacity = Number(pips[n].includes(i));
      side.append(dot);
    }
    cube.append(side);
  }
  if (die) die.replaceWith(cube);
  else $(".panel strong").replaceChildren(cube);
  if (
    fresh &&
    latest.Pawn === -1 &&
    r.Die &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    tumble(cube, board);
}

function tumble(cube, board) {
  const flying = cube.cloneNode(true),
    rect = board.getBoundingClientRect(),
    end = cube.getBoundingClientRect();
  flying.setAttribute("aria-hidden", "true");
  flying.style.cssText =
    "position:fixed;left:0;top:0;pointer-events:none;z-index:4";
  document.body.append(flying);
  const dx = end.left - rect.left - rect.width * 0.2,
    dy = end.top - rect.top - rect.height * 0.32;
  const keys = [];
  for (let j = 0; j <= 48; j++) {
    const t = j / 48,
      u = 1 - (1 - t) ** 2;
    const height = Math.abs(Math.sin(3 * Math.PI * t)) * (1 - t) ** 2;
    const x = end.left - dx * (1 - u),
      y = end.top - dy * (1 - u) - height * rect.width * 0.23;
    keys.push({
      transform:
        "translate3d(" +
        x +
        "px," +
        y +
        "px,0) perspective(440px) rotateX(" +
        720 * u +
        "deg) rotateY(" +
        360 * u +
        "deg) scale(" +
        (1 + height * 0.8) +
        ")",
    });
  }
  cube.style.visibility = "hidden";
  flying.animate(keys, 780).finished.finally(() => {
    flying.remove();
    cube.style.visibility = "";
  });
}
