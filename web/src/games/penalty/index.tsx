import type { Props } from "../types";
import { Duel } from "../../components/shared/Duel";
const options = ["↖ Left", "↑ Middle", "↗ Right"];
export default function Penalty(props: Props) {
  const { r, mine, send, active } = props;
  return (
    <Duel
      {...props}
      heading={"Round " + (r.Step + 1) + " / 10"}
      role={mine ? "Shooting" : "Goalkeeping"}
      reveal={(v) => <h2>{options[Number(v)]}</h2>}
    >
      <div className="picks">
        {options.map((v, i) => (
          <button key={v} disabled={!active} onClick={() => send("answer", i)}>
            {v}
          </button>
        ))}
      </div>
    </Duel>
  );
}
