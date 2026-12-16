import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { connect } from "../../services/session";
import { useState } from "react";
import { Sheet } from "../../components/ui/Sheet";
import { Picker } from "../../components/shared/Picker";
const duo = z.object({
  Code: z.string().regex(/^[A-Z2-7]{8}$/),
  Partner: z.string(),
  Game: z.string(),
  Name: z.string(),
});
async function load() {
  const res = await fetch("/duos", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ Key: localStorage.keyID }),
  });
  if (!res.ok) throw Error("Could not load rooms");
  return duo.array().parse((await res.json()) ?? []);
}
export function PairedRooms() {
  const { data, isError } = useQuery({ queryKey: ["duos"], queryFn: load });
  const [selected, set] = useState<z.infer<typeof duo>>();
  return (
    <div id="duos">
      {isError && (
        <small>Paired rooms unavailable. Use Resume to rejoin.</small>
      )}
      {data?.map((d) => (
        <div key={d.Code} className="duo">
          <div>
            <small>Paired with</small>
            <strong>{d.Partner}</strong>
          </div>
          <button onClick={() => set(d)}>Choose game</button>
          <button onClick={() => connect({ Name: d.Name, Code: d.Code })}>
            Play
          </button>
        </div>
      ))}
      {selected && (
        <Sheet close={() => set(undefined)}>
          <h2>Play with {selected.Partner}</h2>
          <p>Choosing another game sends a suggestion.</p>
          <Picker
            pick={(game) => {
              connect({ Name: selected.Name, Code: selected.Code }, game);
              set(undefined);
            }}
          />
        </Sheet>
      )}
    </div>
  );
}
