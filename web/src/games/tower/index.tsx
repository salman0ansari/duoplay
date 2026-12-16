import type { Props } from "../types";
import { useEffect, useState } from "react";
import { position } from "../../engine/physics/slider";
export default function Tower({ r, mine, active, send }: Props) {
  const [x, set] = useState(50);
  useEffect(() => {
    if (!active || !mine) return;
    let id: number;
    function tick(t: number) {
      set(position(t, 0.002 + r.Line.length * 0.00018));
      id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [active, mine, r.Line.length]);
  const h = Math.min(9, 88 / (r.Line.length + 1));
  return (
    <>
      <svg
        style={{
          width: "90%",
          height: "auto",
          background: "linear-gradient(#202244,#645297)",
        }}
        viewBox="0 0 100 100"
      >
        {[...r.Line, ...(active && mine ? [x] : [])].map((v, i) => (
          <rect
            key={i}
            x={v - 15}
            y={96 - h * (i + 1)}
            width={30}
            height={h - 0.6}
            rx={1}
            fill={
              i === r.Line.length ? "#ffe18b" : i % 2 ? "#fc6797" : "#69d4ec"
            }
          />
        ))}
      </svg>
      <button
        className="primary"
        disabled={!active || !mine}
        onClick={() => send("play", x)}
      >
        Drop block
      </button>
    </>
  );
}
