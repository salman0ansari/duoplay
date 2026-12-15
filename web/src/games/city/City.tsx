import type { Props } from "../types";
import { useState } from "react";
const lots = ["＋", "🏡", "⚡", "🌳", "🏪"];
const names = ["", "Home · 2", "Power · 3", "Park · 2", "Shop · 0"];
export default function City({ r, active, send, mine }: Props) {
  const can = active && mine;
  const [zone, setZone] = useState(2);
  return (
    <>
      <small>
        🪙 {r.City!.Funds} · ⚡ {r.City!.Power} · 🏡 {r.City!.Population}/30 ·
        🌳 {r.City!.Parks}/3
      </small>
      <div className="cells five">
        {r.Grid.slice(0, 25).map((v, i) => (
          <button
            key={i}
            disabled={!can || !!v}
            onClick={() => send("build", i, "", "", { XY: [zone, 0, 0, 0] })}
          >
            {lots[v]}
          </button>
        ))}
      </div>
      <div className="bar">
        {names.map(
          (name, i) =>
            i > 0 && (
              <button
                key={i}
                aria-pressed={zone === i}
                disabled={
                  r.City!.Funds < [0, 2, 3, 2, 0][i] ||
                  (i === 1 && !r.City!.Power)
                }
                onClick={() => setZone(i)}
              >
                {name}
              </button>
            ),
        )}
      </div>
    </>
  );
}
