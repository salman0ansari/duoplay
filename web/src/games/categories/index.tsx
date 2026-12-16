import { useState } from "react";
import type { Props } from "../types";
const fields = ["Name", "Place", "Animal", "Thing"];
import { Duel } from "../../components/shared/Duel";
export default function Categories(props: Props) {
  const { r, active, send } = props;
  const [error, setError] = useState("");
  return (
    <Duel
      {...props}
      heading={"Round " + (r.Step + 1) + " / 5"}
      role={"Letter " + r.Prompt}
      reveal={(v) => v.split("|").map((w, j) => <p key={j}>{w}</p>)}
    >
      {" "}
      <form
        className="words"
        onSubmit={(e) => {
          e.preventDefault();
          const values = Array.from(
            new FormData(e.currentTarget).values(),
            (v) => String(v).trim(),
          );
          const keys = values.map((x) =>
            x.toUpperCase().replace(/[\p{P}\s]/gu, ""),
          );
          if (
            keys.some((k) => k.length < 2 || k[0] !== r.Prompt) ||
            new Set(keys).size !== 4
          ) {
            setError("Use four distinct words starting with " + r.Prompt);
            return;
          }
          setError("");
          send("answer", 0, values.join("|"));
        }}
      >
        {fields.map((x) => (
          <input
            required
            key={x}
            aria-label={x}
            placeholder={x}
            name={x}
            maxLength={20}
            pattern="[^|]+"
          />
        ))}
        <small>{error}</small>
        <button className="primary" disabled={!active}>
          Lock in
        </button>
      </form>
    </Duel>
  );
}
