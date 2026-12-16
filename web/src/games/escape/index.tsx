import type { Props } from "../types";
import { Answer } from "../../components/shared/Answer";
export default function Escape({ r, active, send }: Props) {
  return (
    <>
      <div className="locks">
        {[0, 1, 2].map((i) => (
          <span key={i} className={i <= r.Step ? "lit" : ""}>
            {i < r.Step ? "✓" : "0" + (i + 1)}
          </span>
        ))}
      </div>
      <small>Night Express · Share clues in chat</small>
      <h2>{r.Prompt}</h2>
      <p>{r.Choices[r.You]}</p>
      <Answer
        max={3}
        disabled={!active}
        label="3-digit code"
        submit={(v) => send("unlock", 0, v)}
      />
    </>
  );
}
