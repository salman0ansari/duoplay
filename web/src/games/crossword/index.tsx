import type { Props } from "../types";
import css from "../../components/shared/Grid.module.css";
import { useState } from "react";
import { Answer } from "../../components/shared/Answer";
export default function Crossword({ r, active, send }: Props) {
  const [line, set] = useState(0),
    d = r.Options.length;
  return (
    <>
      <small>
        {line < d ? "Across" : "Down"} {(line % d) + 1} · {r.Options[line % d]}
      </small>
      <div
        className={css.grid}
        style={{ width: "65%", gridTemplateColumns: "repeat(" + d + ",1fr)" }}
      >
        {r.Line.map((v, i) => {
          const row = Math.floor(i / d),
            col = (i % d) + d;
          return (
            <button
              key={i}
              aria-label={"Cell " + i}
              aria-pressed={row === line || col === line}
              onClick={() => set(line === row ? col : row)}
            >
              {v ? String.fromCharCode(v) : ""}
            </button>
          );
        })}
      </div>
      <small>Tap again to read down</small>
      <Answer
        key={line}
        max={d}
        disabled={!active}
        submit={(v) => send("play", line, v)}
      />
    </>
  );
}
