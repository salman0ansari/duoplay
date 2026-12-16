import type { Props } from "../types";
import Field from "../../engine/renderer/Field";
export default function Pingpong(props: Props) {
  return (
    <Field
      {...props}
      table
      player={(p, i) => (
        <rect x={i ? 92 : 4} y={p.Y - 12} width={4} height={24} rx={2} />
      )}
    />
  );
}
