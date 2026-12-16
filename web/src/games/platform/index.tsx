import type { Props } from "../types";

export default function Platform({ r, active, send }: Props) {
  const a = r.Live!,
    can = active && r.Locked.every(Boolean);
  return (
    <>
      <svg
        viewBox="0 0 100 100"
        style={{
          width: "84%",
          height: "auto",
          background: "linear-gradient(#5349a0,#e799aa)",
          borderRadius: "2cqw",
        }}
      >
        <circle cx={81} cy={17} r={10} fill="#ffe7a7" />
        <path d="M91 39V21h-8v6h8" stroke="white" fill="#f65b64" />
        {r.Line.map((x, i) =>
          i % 3 ? null : (
            <g key={i}>
              <rect
                x={x}
                width={r.Line[i + 1] - x}
                y={r.Line[i + 2]}
                height={6}
                fill="#624159"
              />
              <rect
                x={x}
                width={r.Line[i + 1] - x}
                y={r.Line[i + 2]}
                height={2}
                fill="#a3fa88"
              />
            </g>
          ),
        )}
        {a.Players.map(({ X, Y }, i) => (
          <g key={i} transform={"translate(" + X + " " + Y + ")"}>
            <rect
              x={-3}
              y={-7}
              width={6}
              height={7}
              rx={2}
              fill={i ? "#358aff" : "#fc415c"}
              stroke="white"
              strokeWidth=".4"
            />
            <circle cx={1} cy={-5} r={1} fill="white" />
          </g>
        ))}
      </svg>
      <div className="bar">
        {[-1, 1, 2].map((v, i) => (
          <button
            style={{ touchAction: "none", userSelect: "none", width: "22cqw" }}
            key={v}
            disabled={!can}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              send("control", v);
            }}
            onLostPointerCapture={() => {
              if (v !== 2) send("control", 0);
            }}
            onKeyDown={(e) => {
              if (e.key === " ") send("control", v);
            }}
            onKeyUp={() => send("control", 0)}
          >
            {["←", "→", "Jump"][i]}
          </button>
        ))}
      </div>
    </>
  );
}
