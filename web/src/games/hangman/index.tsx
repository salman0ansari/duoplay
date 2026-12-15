import type { Props } from "../types";
import css from "../../components/shared/Grid.module.css";
export default function Hangman({ r, mine, active, send }: Props) {
  return (
    <>
      <small>Misses · {r.Step} / 6</small>
      <h2 style={{ letterSpacing: "0.4em" }}>{r.Prompt}</h2>
      <div className={css.tiles}>
        {Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ", (v) => (
          <button
            key={v}
            disabled={!active || !mine || r.LastGuess.includes(v)}
            onClick={() => send("play", 0, v)}
          >
            {v}
          </button>
        ))}
      </div>
    </>
  );
}
