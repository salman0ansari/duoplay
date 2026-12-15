export const position = (time: number, speed: number) =>
  Math.round(50 + 35 * Math.sin(time * speed));
