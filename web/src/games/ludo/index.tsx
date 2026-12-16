import { Fragment } from "react";
import { range, track, rotate } from "./geometry";
import type { Props } from "../types";
import { Pawns } from "../../components/shared/Pawns";
function at([x, y]: number[]) {
  return { gridArea: y + 1 + "/" + (x + 1) };
}
export default function Ludo(props: Props) {
  const { r } = props;
  return (
    <>
      <div className="goal" />
      {range(4).map((q) => {
        const [x, y] = rotate(0, 0, q);
        return (
          <Fragment key={q}>
            <div
              className={"base c" + q}
              style={{
                gridArea: (y ? 10 : 1) + "/" + (x ? 10 : 1) + "/span 6/span 6",
              }}
            >
              <div>
                {range(4).map((j) => (
                  <i key={j} />
                ))}
              </div>
            </div>
            {range(5).map((j) => (
              <div
                key={j}
                className={"cell c" + q}
                style={at(rotate(j + 1, 7, q))}
              />
            ))}
          </Fragment>
        );
      })}
      {track.map((xy, i) => (
        <div
          key={i}
          style={at(xy)}
          className={
            "cell " +
            (i % 13 === 0 ? "safe c" + i / 13 : i % 13 === 8 ? "safe" : "")
          }
        >
          {[0, 8].includes(i % 13) ? "★" : ""}
        </div>
      ))}
      <Pawns {...props} />
      {r.Winner >= 0 && (
        <div className="victory">
          <strong>🏆 {r.Names[r.Winner]} wins!</strong>
          <span>
            {r.Winner === r.You
              ? "All four home. Beautiful finish!"
              : "All four home. Ready for a rematch?"}
          </span>
        </div>
      )}
    </>
  );
}
