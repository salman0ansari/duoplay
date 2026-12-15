import { useState } from "react";
import type { Props } from "../types";
const directions = ["↖ Left", "↑ Middle", "↗ Right"];
const fields = ["Name", "Place", "Animal", "Thing"];
export default function Duels({ r, active, mine, send }: Props) {
  const [error, setError] = useState("");
  const me = r.You,
    words = r.Game === "categories",
    bat = r.Game === "cricket";
  const role = words
    ? "Letter " + r.Prompt
    : bat
      ? mine
        ? "Batting"
        : "Bowling"
      : mine
        ? "Shooting"
        : "Goalkeeping";
  return (
    <>
      <small>
        {bat
          ? "Innings " + (r.Grid[1] + 1) + " · " + r.Grid[0] + "/6 balls"
          : "Round " + (r.Step + 1) + " / " + (words ? 5 : 10)}
      </small>
      <h2>{r.Reveal ? r.Note || "Compare answers" : role}</h2>
      {r.Reveal ? (
        <>
          <div className="choices">
            {r.Choices.map((v, i) => (
              <div key={i}>
                <strong>{r.Names[i]}</strong>
                {words ? (
                  v.split("|").map((w, j) => <p key={j}>{w}</p>)
                ) : (
                  <h2>{bat ? v : directions[Number(v)]}</h2>
                )}
              </div>
            ))}
          </div>
          {active && (
            <button className="primary" onClick={() => send("next")}>
              Continue
            </button>
          )}
        </>
      ) : r.Locked[me] ? (
        <p>Locked in · waiting for your partner</p>
      ) : words ? (
        <form
          className="words"
          onSubmit={(e) => {
            e.preventDefault();
            const values = Array.from(
              new FormData(e.currentTarget).values(),
              (v) => String(v).trim(),
            );
            const keys = values.map((x) =>
              x.toUpperCase().replace(/[\p{P}\s]/gu, ""),
            );
            if (
              keys.some((k) => k.length < 2 || k[0] !== r.Prompt) ||
              new Set(keys).size !== 4
            ) {
              setError("Use four distinct words starting with " + r.Prompt);
              return;
            }
            setError("");
            send("answer", 0, values.join("|"));
          }}
        >
          {fields.map((x) => (
            <input
              required
              key={x}
              aria-label={x}
              placeholder={x}
              name={x}
              maxLength={20}
              pattern="[^|]+"
            />
          ))}
          <small>{error}</small>
          <button className="primary" disabled={!active}>
            Lock in
          </button>
        </form>
      ) : (
        <div className="picks">
          {(bat ? ["1", "2", "3", "4", "5", "6"] : directions).map((v, i) => (
            <button
              key={v}
              disabled={!active}
              onClick={() => send("answer", bat ? i + 1 : i)}
            >
              {v}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
