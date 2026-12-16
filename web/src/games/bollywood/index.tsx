import type { Props } from "../types";
import { Question } from "../../components/shared/Question";
export default function Bollywood(props: Props) {
  return <Question {...props} label={"Bollywood Trivia"} />;
}
