import type { Props } from "../types";
import Arena from "../../engine/renderer/Arena";
import type { Renderer } from "../../engine/renderer/Arena";
const engine: Renderer = async (...args) =>
  (await import("./renderer")).start(...args);
export default function Badminton(props: Props) {
  return (
    <Arena
      {...props}
      controls={[
        ["Left", 10],
        ["Centre", 25],
        ["Right", 40],
      ]}
      engine={engine}
    />
  );
}
