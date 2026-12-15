import type { Props } from "../types";
import { Answer } from "../../components/shared/Answer";
export default function Song({ r, mine, active, send }: Props) {
  return (
    <>
      <div className="equalizer">
        {[14, 30, 20, 45, 32, 55, 20, 37, 24, 42, 16, 29, 12].map((n) => (
          <i key={n} style={{ height: n + "%" }} />
        ))}
      </div>
      <small>ANTAKSHARI · {Math.min(r.Step + 1, 10)} / 10</small>
      <h2>
        {r.Reveal
          ? r.Prompt
          : r.LastGuess
            ? "Start with " + r.LastGuess.toUpperCase()
            : "Any song"}
      </h2>
      <p>{r.Options.slice(-3).join(" · ")}</p>
      {active &&
        (r.Reveal
          ? !mine && (
              <div className="bar">
                <button onClick={() => send("reject")}>Reject</button>
                <button onClick={() => send("approve")}>Accept</button>
              </div>
            )
          : mine && (
              <>
                <Answer label="Song title" submit={(v) => send("song", 0, v)} />
                <button onClick={() => send("pass")}>Pass</button>
              </>
            ))}
    </>
  );
}
