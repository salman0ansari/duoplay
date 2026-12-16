import type { Props } from "../types";
import css from "../../components/shared/Grid.module.css";
import { useState } from "react";
export default function Checkers({ r, mine, active, send }: Props) {
  const [from, set] = useState(-1);
  return (
    <>
      <small>Choose a checker · captures are mandatory</small>
      <div
        className={css.grid}
        style={{ gridTemplateColumns: "repeat(8,1fr)" }}
      >
        {r.Line.map((v, i) => {
          const dest = r.Moves.includes(from * 64 + i);
          return (
            <button
              key={i}
              data-dark={(i + Math.floor(i / 8)) % 2 === 1}
              data-target={dest}
              aria-label={"Square " + (i + 1)}
              data-color={v % 2 ? "red" : "blue"}
              style={{ fontSize: "8cqw", textShadow: "0 1px 2px white" }}
              disabled={
                !mine ||
                !active ||
                (!dest && !r.Moves.some((m) => Math.floor(m / 64) === i))
              }
              aria-pressed={from === i}
              onClick={() => {
                if (dest) {
                  send("play", from * 64 + i);
                  set(-1);
                } else set(i);
              }}
            >
              {v > 2 ? "♛" : v ? "●" : ""}
            </button>
          );
        })}
      </div>
    </>
  );
}
