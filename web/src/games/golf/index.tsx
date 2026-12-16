import { lazy, Suspense, useState } from "react";
import type { Props } from "../types";
const Scene = lazy(() => import("./Green"));
const webgl = !!document.createElement("canvas").getContext("webgl2");
export default function Golf({ r, active, mine, send }: Props) {
  const [aim, setAim] = useState([0, -60]);
  const g = r.Golf!,
    ball = g.Balls[r.You];
  const [x, y] = aim;
  return (
    <>
      <div
        className="stage"
        onPointerDown={(e) => {
          const b = e.currentTarget.getBoundingClientRect(),
            dx = (100 * (e.clientX - b.left)) / b.width - ball.X,
            dy = (100 * (e.clientY - b.top)) / b.height - ball.Y;
          const scale = Math.min(1, 100 / Math.hypot(dx, dy));
          setAim([Math.round(dx * scale), Math.round(dy * scale)]);
        }}
      >
        {webgl && (
          <Suspense fallback={null}>
            <Scene g={g} />
          </Suspense>
        )}
        <svg viewBox="0 0 100 100" style={{ pointerEvents: "none" }}>
          {!webgl && (
            <>
              <rect width="100" height="100" fill="#26816d" />
              {g.Bumpers.map((p) => (
                <circle key={p.X} cx={p.X} cy={p.Y} r={8} fill="#eca857" />
              ))}
            </>
          )}
          <circle
            cx={g.Cup.X}
            cy={g.Cup.Y}
            r={5}
            fill="#0d2530"
            stroke="white"
          />
          <path
            d={`M${g.Cup.X} ${g.Cup.Y}v-10h7l-7 5`}
            fill="#ff4567"
            stroke="white"
            strokeWidth=".6"
          />
          {mine && active && (
            <line
              x1={ball.X}
              y1={ball.Y}
              x2={ball.X + x}
              y2={ball.Y + y}
              stroke="white"
              strokeDasharray="2 2"
            />
          )}
          {g.Balls.map((p, i) => (
            <circle
              key={i}
              cx={p.X}
              cy={p.Y}
              r={i === 0 ? 3.6 : 2}
              fill={i ? "#388cff" : "#ff526d"}
              stroke="white"
              strokeWidth=".5"
            >
              {g.Player === i && g.Path?.length > 1 && (
                <animateMotion
                  key={r.Rev}
                  dur="0.85s"
                  path={g.Path.map(
                    (q, j) => (j ? "L" : "M") + (q.X - p.X) + " " + (q.Y - p.Y),
                  ).join(" ")}
                />
              )}
            </circle>
          ))}
        </svg>
      </div>
      <div className="bar">
        <small>
          Hole {r.Step + 1}/3 · {g.Strokes[r.You]}/8 shots
        </small>
        <button
          disabled={!active || !mine || (!x && !y)}
          onClick={() => send("putt", 0, "", "", { XY: [x, y, 0, 0] })}
        >
          Putt · {Math.round(Math.hypot(x, y))}%
        </button>
      </div>
    </>
  );
}
