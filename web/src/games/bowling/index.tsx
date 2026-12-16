import type { Props } from "../types";
import { useState } from "react";
export default function Bowling({ r, mine, active, send }: Props) {
  const [aim, set] = useState(50),
    [power, adjust] = useState(75);
  return (
    <>
      <small>
        Frame {Math.min(5, 1 + Math.floor(r.Step / 2))} · Delivery{" "}
        {1 + r.Grid[10]}
      </small>
      <svg
        viewBox="0 0 100 63"
        style={{
          width: "85%",
          height: "auto",
          background: "#d39c5b",
          borderRadius: "3cqw",
        }}
      >
        {Array.from({ length: 10 }, (_, i) => (
          <rect
            key={i}
            x={i * 10}
            width={9.7}
            height={63}
            fill={i % 2 ? "#f7d99c" : "#ebc889"}
          />
        ))}
        {r.Grid.slice(0, 10).map((v, i) => {
          const row = Math.floor((Math.sqrt(8 * i + 1) - 1) / 2),
            j = i - (row * (row + 1)) / 2;
          return v ? null : (
            <g
              key={i}
              transform={
                "translate(" +
                (50 + (2 * j - row) * 8) +
                " " +
                (33 - 9 * row) +
                ")"
              }
            >
              <circle r={3.8} fill="white" stroke="#c99646" />
              <circle r={2.2} fill="none" stroke="#ed4367" />
            </g>
          );
        })}
        <path d={"M" + aim + " 53V5"} stroke="#493372" strokeDasharray="2 2" />
        <circle cx={aim} cy={54} r={6} fill="#493372" />
      </svg>
      <div className="bar">
        <label>
          Aim
          <input
            type="range"
            value={aim}
            onChange={(e) => set(+e.target.value)}
          />
        </label>
        <label>
          Power
          <input
            type="range"
            value={power}
            onChange={(e) => adjust(+e.target.value)}
          />
        </label>
      </div>
      <button
        className="primary"
        disabled={!active || !mine}
        onClick={() => send("play", aim, "", "", { XY: [power, 0, 0, 0] })}
      >
        Bowl
      </button>
    </>
  );
}
