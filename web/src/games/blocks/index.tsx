import type { Props } from "../types";
import Arena from "../../engine/renderer/Arena";
export default function Blocks(props: Props) {
  return (
    <Arena
      {...props}
      controls={[
        ["←", -1],
        ["Rotate", 0],
        ["Drop", 2],
        ["→", 1],
      ]}
    />
  );
}
