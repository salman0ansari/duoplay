let ctx: AudioContext | undefined,
  muted = localStorage.mute === "1";
function audio() {
  if (!muted && window.AudioContext) {
    ctx ??= new AudioContext();
    ctx.resume();
  }
}
document.addEventListener("pointerdown", audio);
function buzz(pattern: number | number[] = 12) {
  if (!document.hidden && localStorage.haptics !== "off")
    navigator.vibrate?.(pattern);
}
document.addEventListener("click", (e) => {
  if (
    (e.target as Element).closest("button:enabled") &&
    !(e.target as Element).closest(".panel .primary, .pawn, [data-move]")
  )
    buzz();
});
function chime(freq = 510) {
  if (muted || !ctx) return;
  const osc = ctx.createOscillator(),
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
export { chime, buzz };
export function mute(value: boolean) {
  muted = value;
  localStorage.mute = String(+value);
  audio();
  chime();
}
