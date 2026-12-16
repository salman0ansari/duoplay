import type { Props } from "../types";
import { Answer } from "../../components/shared/Answer";
export default function Word({ r, active, send }: Props) {
  return (
    <>
      <small>Unscramble the word · {r.Step + 1} / 5</small>
      <h2>{r.Prompt}</h2>
      <Answer
        key={r.Step}
        disabled={!active}
        submit={(v) => send("answer", 0, v)}
      />
    </>
  );
}
