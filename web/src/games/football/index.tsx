import type { Props } from "../types";
import Field from "../../engine/renderer/Field";
export default function Football(props: Props) {
  return (
    <Field {...props} player={(p) => <circle cx={p.X} cy={p.Y} r={6} />} />
  );
}
