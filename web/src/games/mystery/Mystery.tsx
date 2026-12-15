import type { Props } from "../types";
export default function Mystery({ r, active, send, mine }: Props) {
  const can = active && mine;
  return (
    <>
      <strong>{r.Prompt}</strong>
      <div className="bar">
        {["Witness", "Scene", "Recorder"].map((x, i) => (
          <button
            key={x}
            disabled={!can || !!r.Grid[i]}
            onClick={() => send("inspect", i)}
          >
            {x}
          </button>
        ))}
      </div>
      <small style={{ whiteSpace: "pre-line" }}>
        {r.LastGuess || "Inspect two clues to accuse a suspect"}
      </small>
      {r.Options.map((x, i) => (
        <button
          key={x}
          disabled={!can || r.Step < 2 || !!r.Grid[i + 3]}
          onClick={() => send("accuse", i)}
        >
          {x}
        </button>
      ))}
    </>
  );
}
