import type { Props } from "../types";

export default function Truth({ r, mine, active, send }: Props) {
  return (
    <>
      <small>Turn {r.Step + 1} / 8 · Use room chat</small>
      <h2>{r.Prompt}</h2>
      <div className="bar">
        {(r.Reveal ? ["Done", "Skip"] : ["Truth", "Dare"]).map((v, i) => (
          <button
            key={v}
            disabled={!active || !mine}
            onClick={() => send("play", i + (r.Reveal ? 2 : 0))}
          >
            {v}
          </button>
        ))}
      </div>
    </>
  );
}
