import { icon } from "./icons";
const $ = (s) => document.querySelector(s);
let ctx,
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

export { chime, buzz };
