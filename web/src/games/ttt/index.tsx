import type { Props } from "../types";

export default function Ttt({ r, mine, active, send }: Props) {
  return (
    <>
      {r.Grid.slice(0, 9).map((v, i) => {
        const enabled = active && mine && !v;
        return (
          <button
            aria-label={"Square " + (i + 1)}
            key={i}
            disabled={!enabled}
            className={
              "duo-cell " +
              (r.Line.includes(i)
                ? "duo-win"
                : enabled && r.Game === "reversi"
                  ? "duo-legal"
                  : "")
            }
            onClick={() => send("mark", i)}
          >
            {!!v && (
              <span className={"duo-piece duo-seat-" + v}>
                {["", "×", "○"][v]}
              </span>
            )}
          </button>
        );
      })}
    </>
  );
}
