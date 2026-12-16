import type { Props } from "../types";
const colors = ["#bc3456", "#1170bc", "#0b7965", "#99600e"];
const face = (n: number) =>
  ["●", "◆", "▲", "■"][Math.floor(n / 12)] +
  " " +
  (n % 12 === 10 ? "↺" : n % 12 === 11 ? "+2" : n % 12);
export default function ColorClash({ r, active, send, mine }: Props) {
  const can = active && mine;
  return (
    <>
      <small>
        Discard ·{" "}
        {r.Cards!.Debt
          ? "Stack +2 or draw " + r.Cards!.Debt
          : "Match colour or symbol"}
      </small>
      <strong
        className="discard"
        style={{ background: colors[Math.floor(r.Cards!.Top / 12)] }}
      >
        {face(r.Cards!.Top)}
      </strong>
      <div className="hand">
        {r.Hand?.map((n) => (
          <button
            key={n}
            style={{ background: colors[Math.floor(n / 12)] }}
            disabled={
              !can ||
              (r.Cards!.Debt
                ? n % 12 !== 11
                : n % 12 !== r.Cards!.Top % 12 &&
                  Math.floor(n / 12) !== Math.floor(r.Cards!.Top / 12))
            }
            onClick={() => send("card", n)}
          >
            {face(n)}
          </button>
        ))}
      </div>
      <button disabled={!can} onClick={() => send("card", -1)}>
        Draw {r.Cards!.Debt || 1}
      </button>
    </>
  );
}
