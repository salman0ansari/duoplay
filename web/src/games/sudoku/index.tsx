import type { Props } from "../types";
import css from "../../components/shared/Grid.module.css";
import { useState } from "react";
import { useEffect, useRef } from "react";
export default function Sudoku({ r, active, send }: Props) {
  const [index, set] = useState(-1),
    [hints, update] = useState<number[][]>([]),
    [help, toggle] = useState(false);
  const worker = useRef<Worker | null>(null);
  useEffect(() => {
    const w = (worker.current = new Worker(
      new URL("./candidates.worker.ts", import.meta.url),
      { type: "module" },
    ));
    w.onmessage = (e) => update(e.data);
    return () => w.terminate();
  }, []);
  useEffect(() => worker.current?.postMessage(r.Line), [r.Line]);
  return (
    <>
      <div
        className={css.grid}
        style={{ gridTemplateColumns: "repeat(9,1fr)" }}
      >
        {r.Line.map((n, i) => (
          <button
            key={i}
            style={{
              background:
                (Math.floor(i / 27) + Math.floor((i % 9) / 3)) % 2
                  ? "#ced1fa"
                  : "#fff9ec",
            }}
            disabled={!active || !!n}
            aria-pressed={index === i}
            aria-label={"Cell " + (i + 1)}
            onClick={() => set(i)}
          >
            {n || ""}
          </button>
        ))}
      </div>
      <div className="bar">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <button
            key={n}
            style={{ padding: "2cqw" }}
            disabled={
              !active ||
              index < 0 ||
              !!r.Line[index] ||
              (help && !hints[index]?.includes(n))
            }
            onClick={() => send("play", index, "", "", { XY: [n, 0, 0, 0] })}
          >
            {n}
          </button>
        ))}
      </div>
      <button onClick={() => toggle(!help)} aria-pressed={help}>
        Filter possible digits
      </button>
    </>
  );
}
