import type { Props } from "../types";
import { Question } from "../../components/shared/Question";
export default function Would(props: Props) {
  return <Question {...props} label={"Would You Rather"} />;
}
