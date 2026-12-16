import type { PointerEvent, ReactNode } from "react";
import type { Props, Vec } from "../../games/types";
export default function Field({
  r,
  active,
  send,
  player,
  table = false,
}: Props & { player: (p: Vec, i: number) => ReactNode; table?: boolean }) {
  const a = r.Live!,
    ready = active && r.Locked.every(Boolean);
  function drag(e: PointerEvent<SVGSVGElement>) {
    if (!e.buttons || !ready) return;
    const b = e.currentTarget.getBoundingClientRect();
    send("control", 0, "", "", {
      XY: [
        (e.clientX - b.left) / b.width,
        (e.clientY - b.top) / b.height,
        0,
        0,
      ].map((v) => Math.round(Math.max(0, Math.min(1, v)) * 100)),
    });
  }
  return (
    <>
      <svg
        viewBox="0 0 100 100"
        style={{
          background: table ? "#1969a0" : "#127056",
          width: "100%",
          height: "auto",
          touchAction: "none",
          borderRadius: "3cqw",
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag(e);
        }}
        onPointerMove={drag}
      >
        {[0, 20, 40, 60, 80].map((x) => (
          <rect key={x} x={x} width={10} height={100} fill="#fff1" />
        ))}
        <g fill="none" stroke="#ffffff8f" strokeWidth=".65">
          <path d="M1 1H99V99H1Z M50 1V99" />
          {table ? (
            <path d="M1 50H99" />
          ) : (
            <>
              <circle cx={50} cy={50} r={15} />
              <path d="M1 31H15V69H1M99 31H85V69H99" />
            </>
          )}
        </g>
        {a.Players.map((p, i) => (
          <g
            key={i}
            fill={i ? "#449dff" : "#ff4a68"}
            stroke="white"
            strokeWidth=".6"
          >
            {player(p, i)}
          </g>
        ))}
        <circle
          cx={a.Ball.X}
          cy={a.Ball.Y}
          r={2.8}
          fill="#ffec8a"
          stroke="#251333"
          strokeWidth=".5"
        />
      </svg>
      <small>
        {a.Delay && ready
          ? "Starting in " + Math.ceil(a.Delay / 20)
          : "Drag to steer · " + (r.You ? "Blue" : "Red")}
      </small>
    </>
  );
}
