import type { Props } from "../types";
import { Question } from "../../components/shared/Question";
export default function Rps(props: Props) {
  return (
    <Question
      {...props}
      label={"Rock · Paper · Scissors"}
      options={["Rock", "Paper", "Scissors"]}
    />
  );
}
