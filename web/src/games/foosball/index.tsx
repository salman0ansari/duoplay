import type { Props } from "../types";
import Field from "../../engine/renderer/Field";
export default function Foosball(props: Props) {
  return (
    <Field
      {...props}
      player={(p, i) =>
        (i ? [90, 42] : [10, 58]).map((x) => (
          <g key={x}>
            <path d={"M" + x + " 0v100"} stroke="#ddd" strokeWidth={1.4} />
            {[-28, 0, 28].map((v) => (
              <rect
                key={v}
                x={x - 2.5}
                y={p.Y + v - 6}
                width={5}
                height={12}
                rx={2}
              />
            ))}
          </g>
        ))
      }
    />
  );
}
