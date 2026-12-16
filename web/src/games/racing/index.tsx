import type { Props } from "../types";
import Arena from "../../engine/renderer/Arena";
import type { Renderer } from "../../engine/renderer/Arena";
const engine: Renderer = async (...args) =>
  (await import("./renderer")).start(...args);
export default function Racing(props: Props) {
  return (
    <Arena
      {...props}
      controls={[
        ["Left", 0],
        ["Middle", 1],
        ["Right", 2],
      ]}
      engine={engine}
    />
  );
}
