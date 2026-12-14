const $ = (s) => document.querySelector(s);
const faces = ["", "🐯", "🐼", "🦊", "🐸", "🐱", "🐧", "🦁"];
const themes = ["Classic", "Midnight", "Pastel", "Wooden", "Neon"];
function settings(r, send, modal) {
  modal(
    `<h2>Ludo settings</h2><p>Board theme</p><div class="options themes">${themes.map((t) => '<button aria-pressed="' + (t === (localStorage.boardTheme || "Classic")) + '">' + t + "</button>").join("")}</div><p>Your avatar</p><div class="options faces">${faces.map((f, i) => '<button aria-pressed="' + (r.Avatars[r.You] === i) + '">' + (f || "Aa") + "</button>").join("")}</div>`,
  );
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
export function ludoUI(r, prev, send, modal) {
  for (const i of [0, 1]) {
    const face = $(".player.p" + i + " b");
    face.className = "avatar";
    face.textContent =
      faces[r.Avatars[i]] || Array.from(r.Names[i])[0]?.toUpperCase() || "?";
  }
  $("#board").dataset.theme = localStorage.boardTheme || "Classic";
  const prefs = document.createElement("button");
  prefs.className = "back prefs";
  prefs.textContent = "⚙";
  prefs.setAttribute("aria-label", "Ludo settings");
  prefs.onclick = () => settings(r, send, modal);
  $("#invite").before(prefs);
}
