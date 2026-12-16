import type { Props } from "../types";
import { Question } from "../../components/shared/Question";
export default function Emoji(props: Props) {
  return <Question {...props} label={"India edition"} />;
}
