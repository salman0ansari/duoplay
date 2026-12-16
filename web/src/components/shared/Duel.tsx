import type { Props } from "../../games/types";
import type { ReactNode } from "react";
export function Duel({
  r,
  active,
  send,
  role,
  heading,
  reveal,
  children,
}: Props & {
  role: string;
  heading: string;
  reveal: (value: string) => ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <small>{heading}</small>{" "}
      <h2>{r.Reveal ? r.Note || "Compare answers" : role}</h2>
      {r.Reveal ? (
        <>
          <div className="choices">
            {r.Choices.map((v, i) => (
              <div key={i}>
                <strong>{r.Names[i]}</strong>
                {reveal(v)}{" "}
              </div>
            ))}
          </div>
          {active && (
            <button className="primary" onClick={() => send("next")}>
              Continue
            </button>
          )}
        </>
      ) : r.Locked[r.You] ? (
        <p>Locked in · waiting for your partner</p>
      ) : (
        children
      )}
    </>
  );
}
