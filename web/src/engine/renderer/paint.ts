import type { Arena } from "../../games/types";
export const colors = ["#ff658e", "#66c4ff"];
export function paint(
  c: CanvasRenderingContext2D,
  a: Arena,
  id: string,
  me: number,
) {
  c.fillStyle = "#151932";
  c.fillRect(0, 0, 500, 500);
  function box(x: number, y: number, w: number, h: number, color: string) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function dot(x: number, y: number, r: number, color: string) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
  }
  if (id === "archery") {
    for (let i = 0; i < 10; i++) {
      box(i * 50, 0, 1, 500, "#ffffff12");
      box(0, i * 50, 500, 1, "#ffffff12");
    }
    ["#f3f1ec", "#18233e", "#64c6ff", "#f1476c", "#ffe071"].forEach(
      (color, i) => dot(5 * a.Ball.X, 5 * a.Ball.Y, 80 - i * 16, color),
    );
    return;
  }
  if (id === "snake") {
    dot(a.Ball.X * 25 + 12, a.Ball.Y * 25 + 12, 10, "#ffdb77");
    a.Trails.forEach((t, i) =>
      t.forEach((n, j) =>
        box(
          (n % 20) * 25,
          Math.floor(n / 20) * 25,
          23,
          23,
          j ? colors[i] : "#fff",
        ),
      ),
    );
    return;
  }
  if (id === "blocks") {
    for (const i of [0, 1]) {
      const p = a.Players[i],
        x = i * 250 + 5;
      box(x, 5, 240, 490, i === me ? "#2b3355" : "#212543");
      for (let n = 0; n < 128; n++) {
        const v = a.Fields[i][n];
        const on = a.Trails[i].includes(n - p.X - 8 * p.Y);
        box(
          x + 30 * (n % 8),
          10 + 30 * Math.floor(n / 8),
          28,
          28,
          on ? "#fef5ae" : v === 2 ? "#999bb0" : v ? colors[i] : "#141932",
        );
      }
    }
    return;
  }
  if (id === "badminton") {
    box(0, 440, 500, 60, "#227d77");
    box(247, 285, 6, 155, "#fff");
    a.Players.forEach((p, i) => box(p.X * 5 - 40, 380, 80, 20, colors[i]));
    dot(a.Ball.X * 5, a.Ball.Y * 5, 9, "white");
    return;
  }
  for (const [i, p] of a.Players.entries()) {
    const left = i * 250;
    box(left, 0, 250, 500, "#252842");
    box(left, 0, 4, 500, "#fff");
    for (let j = 1; j < 3; j++) box(left + j * 83, 0, 2, 500, "#ffffff52");
    for (const g of gates(p.Y))
      box(
        left + g.lane * 83 + 12,
        g.y,
        60,
        23,
        g.boost ? "#ffda6c" : "#fa654a",
      );
    box(left + 83 * p.X + 15, 380, 52, 80, colors[i]);
  }
}
export function gates(y: number) {
  const out = [];
  for (let n = Math.floor(y / 50) + 1; n <= Math.floor(y / 50) + 3; n++) {
    const lane = (n * n + Math.floor(n / 3) + 1) % 3,
      top = 400 - (50 * n - y) * 4;
    out.push({ lane, y: top, boost: false });
    if (n % 3 === 0) out.push({ lane: (lane + 1) % 3, y: top, boost: true });
  }
  return out;
}
