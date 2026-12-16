import type { Props } from "../types";
import { Question } from "../../components/shared/Question";
export default function Mind(props: Props) {
  return <Question {...props} label={"Think alike"} />;
}
