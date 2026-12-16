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
// Each game has a repeatable phrase, tempo and bass line.
export function soundtrack(game: string) {
  const seed = Array.from(game).reduce(
    (n, v) => (31 * n + v.charCodeAt(0)) >>> 0,
    7,
  );
  const scale = [0, 3, 5, 7, 10, 12, 15, 17],
    beat = 270 + (seed % 190);
  let step = 0;
  const timer = window.setInterval(() => {
    if (!ctx || muted || document.hidden) return;
    const degree = (seed >>> ((step % 8) * 3)) & 7;
    const note = ctx.createOscillator(),
      volume = ctx.createGain(),
      time = ctx.currentTime;
    note.type = step % 4 ? "sine" : "triangle";
    note.frequency.value =
      146.83 *
      2 **
        (((seed % 7) + (step % 4 ? 12 + scale[degree] : step % 8 ? 5 : 0)) /
          12);
    volume.gain.setValueAtTime(0.0001, time);
    volume.gain.exponentialRampToValueAtTime(0.023, time + 0.04);
    volume.gain.exponentialRampToValueAtTime(0.0001, time + 0.75);
    note.connect(volume).connect(ctx.destination);
    note.start();
    note.stop(time + 0.8);
    step++;
  }, beat);
  return () => clearInterval(timer);
}
