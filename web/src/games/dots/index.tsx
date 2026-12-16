import type { Props } from "../types";

export default function Dots({ r, mine, active, send }: Props) {
  function at(i: number, n: number, x = 0, y = 0) {
    return {
      left: 6 + (i % n) * 22 + x + "%",
      top: 6 + Math.floor(i / n) * 22 + y + "%",
    };
  }
  return (
    <>
      {r.Boxes.map((v, i) => (
        <span key={i} style={at(i, 4)} className={"box side" + v}>
          {v ? Array.from(r.Names[v - 1])[0] : ""}
        </span>
      ))}
      {r.Grid.slice(0, 25).map((_, i) => (
        <i key={i} style={at(i, 5)} />
      ))}
      {r.Grid.slice(0, 40).map((v, i) => (
        <button
          key={i}
          disabled={!mine || !active || !!v}
          aria-label={"Edge " + (i + 1)}
          className={"edge side" + v + (i >= 20 ? " vertical" : "")}
          style={i >= 20 ? at(i - 20, 5, 0, 11) : at(i, 4, 11)}
          onClick={() => send("edge", i)}
        />
      ))}
    </>
  );
}
