import kaboom from "kaboom";
import type { Arena } from "../types";
export async function start(canvas: HTMLCanvasElement, state: () => Arena) {
  const k = kaboom({
    canvas,
    width: 500,
    height: 500,
    global: false,
    debug: false,
    background: [19, 27, 49],
    touchToMouse: false,
  });
  k.onDraw(() => {
    const a = state();
    for (let n = 0; n < 400; n++)
      k.drawRect({
        pos: k.vec2((n % 20) * 25, Math.floor(n / 20) * 25),
        width: 23,
        height: 23,
        radius: 4,
        color: k.rgb(28, 40, 67),
      });
    a.Trails.forEach((t, i) =>
      t.forEach((n, j) =>
        k.drawRect({
          pos: k.vec2((n % 20) * 25, Math.floor(n / 20) * 25),
          width: 24,
          height: 24,
          radius: 6,
          color: j
            ? i
              ? k.rgb(102, 196, 255)
              : k.rgb(255, 101, 142)
            : k.WHITE,
        }),
      ),
    );
    k.drawCircle({
      pos: k.vec2(a.Ball.X * 25 + 12, a.Ball.Y * 25 + 12),
      radius: 10,
      color: k.rgb(255, 210, 92),
    });
  });
  return () => k.quit();
}
