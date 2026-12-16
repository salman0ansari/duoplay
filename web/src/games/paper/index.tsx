import type { Props } from "../types";
import { useState } from "react";
export default function Paper({ r, mine, active, send }: Props) {
  const [power, set] = useState(60);
  return (
    <>
      <small>Drag {r.Grid[0]} · Land in the gold strip</small>
      <svg
        viewBox="0 0 110 55"
        style={{
          width: "100%",
          height: "auto",
          background: "#207a70",
          borderRadius: "3cqw",
        }}
      >
        {Array.from({ length: 11 }, (_, i) => (
          <path
            key={i}
            stroke="#ffffff60"
            strokeWidth=".4"
            d={"M" + (5 + 10 * i) + " 0v55"}
          />
        ))}
        <rect x={99} width={6} height={55} fill="#ffd452" />
        <path
          d="M-4 -5L5 0L-4 5Z"
          transform={"translate(" + (5 + r.Line[0]) + " 27)"}
          fill="white"
        />
      </svg>
      <label>
        Power {power}
        <input
          type="range"
          min={1}
          max={100}
          value={power}
          onChange={(e) => set(+e.target.value)}
        />
      </label>
      <button disabled={!active || !mine} onClick={() => send("play", power)}>
        Flick
      </button>
    </>
  );
}
