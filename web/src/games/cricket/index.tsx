import type { Props } from "../types";
import { Duel } from "../../components/shared/Duel";
const options = ["1", "2", "3", "4", "5", "6"];
export default function Cricket(props: Props) {
  const { r, mine, send, active } = props;
  return (
    <Duel
      {...props}
      heading={"Innings " + (r.Grid[1] + 1) + " · " + r.Grid[0] + "/6 balls"}
      role={mine ? "Batting" : "Bowling"}
      reveal={(v) => <h2>{v}</h2>}
    >
      <div className="picks">
        {options.map((v, i) => (
          <button
            key={v}
            disabled={!active}
            onClick={() => send("answer", i + 1)}
          >
            {v}
          </button>
        ))}
      </div>
    </Duel>
  );
}
