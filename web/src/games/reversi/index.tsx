import type { Props } from "../types";

export default function Reversi({ r, mine, active, send }: Props) {
  return (
    <>
      {r.Grid.slice(0, 36).map((v, i) => {
        const enabled = active && mine && r.Legal.includes(i);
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
            onClick={() => send("flip", i)}
          >
            {!!v && <span className={"duo-piece duo-seat-" + v}></span>}
          </button>
        );
      })}
    </>
  );
}
