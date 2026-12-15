import type { Props } from "../types";
import Arena from "../../engine/renderer/Arena";
export default function Archery(props: Props) {
  return <Arena {...props} controls={[]} />;
}
