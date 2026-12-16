import type { Props } from "../types";
import { useState } from "react";
export default function Fleet({ r, mine, active, send }: Props) {
  const [own, set] = useState(false);
  return (
    <>
      <div className="tiles six">
        {r.Scans[own ? 1 - r.You : r.You].map((v, i) => {
          const ship = own && r.Fleet[i];
          return (
            <button
              key={i}
              aria-label={"ABCDEF"[i % 6] + (1 + Math.floor(i / 6))}
              className={v > 0 ? "red" : ship ? "blue" : v ? "water" : ""}
              disabled={!active || !mine || own || !!v}
              onClick={() => send("scan", i)}
            >
              {v > 0 ? "✹" : v < 0 ? "·" : ship ? "◆" : ""}
            </button>
          );
        })}
      </div>
      <button onClick={() => set(!own)}>
        {own ? "Back to sea" : "My fleet"}
      </button>
    </>
  );
}
