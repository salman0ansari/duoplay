import type { Props } from "../types";
export default function Mines({ r, active, send }: Props) {
  return (
    <div className="cells six">
      {r.Grid.slice(0, 36).map((v, i) => (
        <button
          aria-label={"Tile " + (i + 1)}
          key={i}
          className={v ? "open" : ""}
          disabled={!active || !!v}
          onClick={() => send("dig", i)}
        >
          {v === -1 ? "💥" : v === 0 ? "◇" : v - 1}
        </button>
      ))}
    </div>
  );
}
