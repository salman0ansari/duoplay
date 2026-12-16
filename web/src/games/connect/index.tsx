import type { Props } from "../types";

export default function Connect({ r, mine, active, send }: Props) {
  return (
    <>
      {r.Grid.slice(0, 7).map((v, x) => (
        <button
          key={x}
          aria-label={"Drop in column " + (x + 1)}
          disabled={!active || !mine || !!v}
          onClick={() => send("drop", x)}
        >
          {Array.from({ length: 6 }, (_, y) => y * 7 + x).map((i) => (
            <i
              key={i}
              className={
                "disc side" + r.Grid[i] + (r.Line.includes(i) ? " winner" : "")
              }
            />
          ))}
        </button>
      ))}
    </>
  );
}
