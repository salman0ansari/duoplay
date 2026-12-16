import type { Props } from "../types";

export default function Memory({ r, mine, active, send }: Props) {
  return (
    <>
      <div className="tiles">
        {r.Grid.slice(0, 16).map((n, i) => (
          <button
            key={i}
            className={["", "red", "blue"][r.Boxes[i]] || (n ? "open" : "")}
            aria-label={"Card " + (i + 1)}
            disabled={!mine || !active || !!n || r.Reveal}
            onClick={() => send("flip", i)}
          >
            {["✦", "🍉", "🐳", "🍕", "🐯", "🦋", "🌙", "🥭", "🛵"][n]}
          </button>
        ))}
      </div>
      {r.Reveal && mine && active && (
        <button onClick={() => send("hide")}>End turn</button>
      )}
    </>
  );
}
