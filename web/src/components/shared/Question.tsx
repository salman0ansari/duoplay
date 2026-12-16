import type { Props } from "../../games/types";
import { Answer } from "./Answer";
export function Question({
  r,
  active,
  send,
  mine,
  label,
  options = r.Options,
}: { label: string; options?: string[] } & Props) {
  const locked = r.Locked[r.You];
  return (
    <>
      <small>
        {label} · Round {r.Step + 1}
      </small>
      <h2>{r.Prompt || (mine ? "Your choice" : "Partner’s choice")}</h2>
      {r.Reveal ? (
        <>
          <div className="reveals">
            {r.Choices.map((v, i) => (
              <div className={"side" + (i + 1)} key={i}>
                <small>{r.Names[i]}</small>
                <strong>{v}</strong>
              </div>
            ))}
          </div>
          <b className="result">{r.Note}</b>
          {active && (
            <button className="primary" onClick={() => send("next")}>
              Next round →
            </button>
          )}
        </>
      ) : (
        <>
          {options.length ? (
            <div className="options">
              {options.map((v) => (
                <button
                  key={v}
                  className={r.Choices[r.You] === v ? "picked" : ""}
                  onClick={() => send("answer", 0, v)}
                  disabled={!active || locked}
                >
                  {v}
                </button>
              ))}
            </div>
          ) : locked ? (
            <strong>{r.Choices[r.You]}</strong>
          ) : (
            <Answer
              disabled={!active}
              submit={(text) => send("answer", 0, text)}
            />
          )}
          <small>
            {locked
              ? "Answer locked · waiting for partner"
              : r.Locked[1 - r.You]
                ? "Partner ready"
                : "Private until reveal"}
          </small>
        </>
      )}
    </>
  );
}
