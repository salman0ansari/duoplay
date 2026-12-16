import type { Props } from "../types";
import css from "../../components/shared/Grid.module.css";
export default function Maze({ r, active, send }: Props) {
  return (
    <>
      <div
        className={css.grid}
        style={{ gridTemplateColumns: "repeat(11,1fr)" }}
      >
        {r.Line.map((v, i) => (
          <span
            key={i}
            style={{
              background: v ? "#e3e4f7" : "#2e2b54",
              color: i === r.Grid[0] ? "#f44368" : "#3963dc",
            }}
          >
            {r.Grid.slice(0, 2).includes(i) ? "●" : ""}
          </span>
        ))}
      </div>
      <div className="bar">
        {[-1, -11, 11, 1].map((n, i) => (
          <button key={i} disabled={!active} onClick={() => send("walk", n)}>
            {"←↑↓→"[i]}
          </button>
        ))}
      </div>
    </>
  );
}
