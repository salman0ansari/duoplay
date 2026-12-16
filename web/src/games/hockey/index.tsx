import type { Props } from "../types";
import { useRef, type PointerEvent } from "react";
export default function Hockey({ r, active, send }: Props) {
  const h = r.Rink!,
    last = useRef(0);
  function move(e: PointerEvent<SVGSVGElement>) {
    if (
      !active ||
      !e.isPrimary ||
      !e.buttons ||
      !r.Locked.every(Boolean) ||
      performance.now() - last.current < 15
    )
      return;
    last.current = performance.now();
    const b = e.currentTarget.getBoundingClientRect(),
      x = Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)),
      y = Math.min(1, Math.max(0.5, (e.clientY - b.top) / b.height));
    send("skate", 0, "", "", {
      XY: [
        Math.round((r.You ? 1 - x : x) * 600),
        Math.round((r.You ? 1 - y : y) * 840),
        0,
        0,
      ],
    });
  }
  return (
    <svg
      viewBox="0 0 600 840"
      style={{
        width: "100%",
        height: "100%",
        touchAction: "none",
        background: "#10162c",
        transform: r.You ? "rotate(180deg)" : "",
      }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={move}
    >
      <path stroke="#94cfff42" strokeWidth="5" d="M0 420h600" />
      <circle
        cx={300}
        cy={420}
        r={112}
        stroke="#94cfff42"
        strokeWidth={5}
        fill="none"
      />
      {h.Pads.map(([x, y], i) => (
        <g key={i} stroke={i ? "#458aff" : "#ff4875"} fill="none">
          <path d={"M194 " + (i ? 5 : 835) + "h212"} strokeWidth={10} />
          <circle cx={x} cy={y} r={34} strokeWidth={18} />
          <circle cx={x} cy={y} r={21} stroke="white" strokeWidth={3} />
        </g>
      ))}
      <circle cx={h.X} cy={h.Y} r={24} fill="#87ffe8" />
    </svg>
  );
}
