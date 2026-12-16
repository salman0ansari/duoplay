import type { Props } from "../types";
import { Question } from "../../components/shared/Question";
export default function Know(props: Props) {
  return (
    <Question
      {...props}
      label={props.mine ? "Your preference" : "Predict your partner"}
    />
  );
}
