import { Fragment } from "react";
import { range, square } from "../ludo/geometry";
import { Pawns } from "../../components/shared/Pawns";
import type { Props } from "../types";
export default function Snakes(props: Props) {
  return (
    <>
      {range(100).map((i) => {
        const [x, y] = square(i + 1);
        return (
          <div
            key={i}
            style={{
              gridArea: y + 1 + "/" + (x + 1),
              background: (x + y) % 2 ? "#fff3cf" : "#bce8ce",
            }}
          >
            <span>{i + 1}</span>
          </div>
        );
      })}
      <svg viewBox="0 0 1000 1000">
        {Object.entries(props.r.Jumps ?? {}).map(([from, to]) => {
          const [a, b] = square(+from),
            [x, y] = square(to),
            l = Math.hypot(x - a, y - b) * 100,
            color = +from % 2 ? "#9447bb" : "#e04c69";
          let d = "M0 -16H" + l + " M0 16H" + l;
          for (let i = 13; i < l; i += 28) d += " M" + i + " -16v32";
          const path =
            "M0 0 C" + l * 0.35 + " -94 " + l * 0.65 + " 94 " + l + " 0";
          return (
            <g
              key={from}
              transform={
                "translate(" +
                (a * 100 + 56) +
                " " +
                (b * 100 + 57) +
                ") rotate(" +
                (Math.atan2(y - b, x - a) * 180) / Math.PI +
                ")"
              }
              strokeLinecap="round"
            >
              {to > +from ? (
                <>
                  <path d={d} stroke="#8c4a20" strokeWidth={12} />
                  <path d={d} stroke="#ffb442" strokeWidth={6} />
                </>
              ) : (
                <>
                  <path d={path} fill="none" stroke={color} strokeWidth={23} />
                  <path
                    d={path}
                    fill="none"
                    stroke="#ffccba"
                    strokeWidth={7}
                    strokeDasharray="2 19"
                  />
                  <ellipse rx={25} ry={20} fill={color} />
                  {[-9, 9].map((c) => (
                    <Fragment key={c}>
                      <circle cx={-8} cy={c} r={7} fill="white" />
                      <circle cx={-10} cy={c} r={4} fill="#231738" />
                    </Fragment>
                  ))}
                </>
              )}
            </g>
          );
        })}
      </svg>
      <Pawns {...props} />
    </>
  );
}
