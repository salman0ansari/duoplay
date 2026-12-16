import type { Props } from "../types";
import { Answer } from "../../components/shared/Answer";
export default function Typing({ r, active, send }: Props) {
  return (
    <>
      <small>Type the exact phrase · {r.Step + 1} / 5</small>
      <h2>{r.Prompt}</h2>
      <Answer
        key={r.Step}
        disabled={!active}
        submit={(v) => send("answer", 0, v)}
      />
    </>
  );
}
