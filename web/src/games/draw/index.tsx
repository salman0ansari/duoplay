import {
  useRef,
  useState,
  useLayoutEffect,
  type PointerEvent,
  type CSSProperties,
} from "react";
import type { Props } from "../types";
import { Answer } from "../../components/shared/Answer";
const colors = [
  "#151430",
  "#f53452",
  "#3755ec",
  "#0ca879",
  "#ffa000",
  "#ae47ec",
  "#ffffff",
];
export default function Draw({ r, mine, active, send }: Props) {
  const [pen, set] = useState(0),
    ref = useRef<HTMLCanvasElement>(null),
    prev = useRef<number[]>([]),
    painted = useRef(0);
  const can = mine && active && !r.Reveal;
  useLayoutEffect(() => {
    const ctx = ref.current!.getContext("2d")!;
    if (painted.current >= r.Ink.length) {
      ctx.clearRect(0, 0, 1000, 700);
      painted.current = 0;
    }
    for (const {
      XY: [x, y, u, v],
      Color,
      Width,
    } of r.Ink.slice(painted.current)) {
      ctx.strokeStyle = colors[Color];
      ctx.lineCap = "round";
      ctx.lineWidth = Width;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(u + 0.01, v);
      ctx.stroke();
    }
    painted.current = r.Ink.length;
  }, [r.Ink]);
  function line(e: PointerEvent<HTMLCanvasElement>) {
    if (
      !can ||
      !e.currentTarget.hasPointerCapture(e.pointerId) ||
      r.Ink.length >= 6000
    )
      return;
    const rect = e.currentTarget.getBoundingClientRect();
    const point = [
      Math.max(
        0,
        Math.min(
          1000,
          Math.round(((e.clientX - rect.left) * 1000) / rect.width),
        ),
      ),
      Math.max(
        0,
        Math.min(700, Math.round(((e.clientY - rect.top) * 700) / rect.height)),
      ),
    ];
    send("stroke", 0, "", "", {
      XY: [...(prev.current.length ? prev.current : point), ...point],
      Color: pen,
      Width: pen === 6 ? 45 : 11,
    });
    prev.current = point;
  }
  return (
    <>
      <small>
        {mine ? "You draw" : "You guess"} · {r.Step + 1} / 6
      </small>
      <h2>{r.Word || r.Prompt}</h2>
      <canvas
        className={can ? "drawing" : ""}
        ref={ref}
        width={1000}
        height={700}
        onPointerDown={(e) => {
          if (can) {
            prev.current = [];
            e.currentTarget.setPointerCapture(e.pointerId);
            line(e);
          }
        }}
        onPointerMove={line}
        onLostPointerCapture={() => send("flush")}
      />
      {can && (
        <div className="pens">
          {colors.map((color, i) => (
            <button
              key={color}
              aria-label={
                ["Black", "Red", "Blue", "Green", "Orange", "Purple", "Eraser"][
                  i
                ]
              }
              style={{ "--ink": color } as CSSProperties}
              aria-pressed={i === pen}
              className={i === pen ? "chosen" : ""}
              onClick={() => set(i)}
            >
              {i === 6 ? "⌫" : ""}
            </button>
          ))}
          <button onClick={() => confirm("Clear drawing?") && send("clear")}>
            Clear
          </button>
        </div>
      )}
      {active &&
        (r.Reveal ? (
          <button onClick={() => send("next")}>Next round →</button>
        ) : (
          <div className="bar">
            {!mine && (
              <Answer label="Your guess" submit={(v) => send("guess", 0, v)} />
            )}
            <button onClick={() => send("skip")}>Skip</button>
          </div>
        ))}
    </>
  );
}
