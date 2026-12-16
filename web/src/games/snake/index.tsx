import type { Props } from "../types";
import Arena from "../../engine/renderer/Arena";
import type { Renderer } from "../../engine/renderer/Arena";
const engine: Renderer = async (...args) =>
  (await import("./renderer")).start(...args);
export default function Snake(props: Props) {
  return (
    <Arena
      {...props}
      controls={[
        ["←", -1],
        ["↑", -20],
        ["↓", 20],
        ["→", 1],
      ]}
      engine={engine}
    />
  );
}
