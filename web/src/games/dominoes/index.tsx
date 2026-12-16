import type { Props } from "../types";
import css from "../../components/shared/Grid.module.css";
import { useState } from "react";
export default function Dominoes({ r, mine, active, send }: Props) {
  const [side, set] = useState("right");
  const ends = [Math.floor(r.Line[0] / 10), r.Line.at(-1)! % 10],
    fits = (v: number, end: number) =>
      !r.Line.length || Math.floor(v / 10) === end || v % 10 === end;
  const face = (v: number) => Math.floor(v / 10) + " | " + (v % 10);
  return (
    <>
      <small>
        {r.Line.length
          ? "Open ends · " + ends.join(" and ")
          : "Play the first tile"}
      </small>
      <div className={css.tiles}>
        {r.Line.map((v) => (
          <b key={v}>{face(v)}</b>
        ))}
      </div>
      <div className="bar">
        {["left", "right"].map((v) => (
          <button key={v} aria-pressed={side === v} onClick={() => set(v)}>
            {v}
          </button>
        ))}
      </div>
      <div className={css.tiles}>
        {r.Hand.map((v) => (
          <button
            key={v}
            disabled={
              !active || !mine || !fits(v, ends[Number(side === "right")])
            }
            onClick={() => send("play", v, side)}
          >
            {face(v)}
          </button>
        ))}
      </div>
      {!r.Hand.some((v) => ends.some((end) => fits(v, end))) && (
        <button disabled={!mine || !active} onClick={() => send("play", -1)}>
          Draw or pass
        </button>
      )}
    </>
  );
}
