export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export function rotate(x: number, y: number, q: number) {
  while (q-- > 0) [x, y] = [14 - y, x];
  return [x, y];
}
const quarter = [
  ...range(5).map((i) => [1 + i, 6]),
  ...range(6).map((i) => [6, 5 - i]),
  [7, 0],
  [8, 0],
];
export const track = range(52).map((i) =>
  rotate(quarter[i % 13][0], quarter[i % 13][1], Math.floor(i / 13)),
);
export function pos(p: number, v: number, i = 0) {
  if (v < 0)
    return rotate(
      1.42 + 2.16 * (i % 2),
      1.42 + 2.16 * Math.floor(i / 2),
      2 * p,
    );
  if (v > 50) return rotate(v - 50, 7, 2 * p);
  return track[(v + 26 * p) % 52];
}
export function square(n: number) {
  if (!n) return [0, 9];
  const y = Math.floor((n - 1) / 10),
    x = (n - 1) % 10;
  return [y % 2 ? 9 - x : x, 9 - y];
}
export function unsafe(v: number) {
  return v >= 0 && v < 51 && v % 13 !== 0 && v % 13 !== 8;
}
