import type { Props } from "../types";

export default function Chain({ r, mine, active, send }: Props) {
  return (
    <div className="tiles six">
      {r.Grid.slice(0, 36).map((n, i) => (
        <button
          key={i}
          className={
            (n > 0 ? "red" : n < 0 ? "blue" : "") +
            (Math.abs(n) ===
            3 - Number(i % 6 === 0 || i % 6 === 5) - Number(i < 6 || i >= 30)
              ? " critical"
              : "")
          }
          disabled={!mine || !active || n * (1 - 2 * r.You) < 0}
          onClick={() => send("charge", i)}
          aria-label={"Cell " + (i + 1)}
        >
          {"●".repeat(Math.abs(n))}
        </button>
      ))}
    </div>
  );
}
