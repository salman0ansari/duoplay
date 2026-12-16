import type { Props } from "../types";
import { useEffect, useState } from "react";
export default function Blink({ r, active, send }: Props) {
  const [left, set] = useState(r.Until - r.ServerTime);
  useEffect(() => {
    const end = performance.now() + r.Until - r.ServerTime;
    set(end - performance.now());
    if (r.Reveal) return;
    const timer = setInterval(() => {
      set(end - performance.now());
      if (end <= performance.now()) clearInterval(timer);
    }, 32);
    return () => clearInterval(timer);
  }, [r.ServerTime, r.Until, r.Reveal]);
  const flash =
    left > 0 && left % 640 > 120
      ? r.Line[r.Line.length - Math.ceil(left / 640)]
      : -1;
  return (
    <>
      <small>
        {r.Reveal
          ? "Round " + Math.min(r.Step + 1, 6)
          : left > 0
            ? "Watch the sequence"
            : r.Locked[r.You]
              ? "Waiting for partner"
              : "Repeat · " + r.Grid[r.You] + "/" + r.Line.length}
      </small>
      <div
        className="pads"
        style={{
          display: "grid",
          gap: "2cqw",
          gridTemplateColumns: "repeat(2,1fr)",
          width: "72%",
        }}
      >
        {["#ff5180", "#4bd7ae", "#887aff", "#ffa538"].map((color, i) => (
          <button
            key={i}
            style={{
              background: color,
              width: "100%",
              fontSize: "7cqw",
              aspectRatio: 1,
              opacity: flash === i ? 1 : 0.55,
              filter: flash === i ? "brightness(1.6)" : "",
            }}
            disabled={!active || r.Reveal || left > 0 || r.Locked[r.You]}
            onClick={() => send("answer", i)}
          >
            {i + 1}
          </button>
        ))}
      </div>
      {active && r.Reveal && (
        <button onClick={() => send("next")}>Start sequence</button>
      )}
    </>
  );
}
