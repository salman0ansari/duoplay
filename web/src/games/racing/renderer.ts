import { Application, Graphics } from "pixi.js";
import { gates, colors } from "../../engine/renderer/paint";
import type { Arena } from "../types";
export async function start(canvas: HTMLCanvasElement, state: () => Arena) {
  const app = new Application();
  await app.init({
    canvas,
    width: 500,
    height: 500,
    background: "#21243c",
    antialias: true,
  });
  const g = app.stage.addChild(new Graphics());
  let last: Arena | undefined;
  app.ticker.add(() => {
    const a = state();
    if (a === last) return;
    last = a;
    g.clear();
    for (const [i, p] of a.Players.entries()) {
      const x = i * 250;
      for (let j = 0; j < 4; j++)
        for (let n = -1; n <= 10; n++)
          g.rect(
            x + j * 83,
            n * 50 + ((p.Y * 4) % 50),
            4,
            j === 0 || j === 3 ? 50 : 25,
          ).fill(j === 0 || j === 3 ? "#ba9dff" : "#ffffff40");
      for (const o of gates(p.Y)) {
        const l = x + o.lane * 83 + 41;
        if (o.boost)
          g.poly([
            l + 6,
            o.y - 20,
            l - 16,
            o.y + 5,
            l,
            o.y + 5,
            l - 7,
            o.y + 22,
            l + 17,
            o.y - 5,
            l + 3,
            o.y - 5,
          ]).fill("#ffdb58");
        else {
          g.roundRect(l - 33, o.y, 66, 23, 5).fill("#fc4e49");
          for (let d = -26; d < 30; d += 20)
            g.rect(l + d, o.y, 9, 23).fill("#fff");
        }
      }
      const l = x + p.X * 83 + 41;
      if (a.Boost[i])
        g.poly([l - 14, 432, l, 482, l + 14, 432]).fill("#ffd346");
      g.roundRect(l - 24, 365, 48, 75, 12)
        .fill(colors[i])
        .roundRect(l - 18, 380, 36, 21, 5)
        .fill("#172435");
      for (const d of [-14, 14]) g.circle(l + d, 372, 5).fill("#fff");
    }
  });
  return () => app.destroy(false, { children: true });
}
