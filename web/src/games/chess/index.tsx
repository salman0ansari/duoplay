import { Chess } from "chess.js";
import { useMemo, useState } from "react";
import type { Props } from "../types";
import css from "../../components/shared/Grid.module.css";
const symbols = { p: "♟", r: "♜", n: "♞", b: "♝", q: "♛", k: "♚" };
export default function ChessBoard({ r, mine, active, send }: Props) {
  const [from, set] = useState(""),
    [promote, choose] = useState<string[]>([]);
  const game = useMemo(() => new Chess(r.Prompt), [r.Prompt]);
  const white = (game.turn() === "w") === mine;
  const squares = game
    .board()
    .flat()
    .map((piece, i) => ({
      piece,
      name: "abcdefgh"[i % 8] + (8 - Math.floor(i / 8)),
    }));
  function play(move: string) {
    send("play", 0, move);
    set("");
    choose([]);
  }
  return (
    <>
      <small>
        {white ? "White" : "Black"} ·{" "}
        {game.isCheck() ? "Check" : mine ? "Pick a piece" : "Partner’s turn"}
      </small>
      <div
        className={css.grid}
        style={{ gridTemplateColumns: "repeat(8,1fr)" }}
      >
        {(white ? squares : squares.reverse()).map(({ piece, name }, i) => {
          const targets = from
            ? r.Options.filter((v) => v.startsWith(from + name))
            : [];
          return (
            <button
              key={name}
              aria-label={name}
              style={{ fontSize: "8cqw" }}
              data-white={piece?.color === "w"}
              data-dark={(i + Math.floor(i / 8)) % 2 === 1}
              aria-pressed={from === name}
              data-target={!!targets.length}
              disabled={
                !mine ||
                !active ||
                (!targets.length && !r.Options.some((v) => v.startsWith(name)))
              }
              onClick={() => {
                choose([]);
                if (targets.length > 1) choose(targets);
                else if (targets.length) play(targets[0]);
                else set(name === from ? "" : name);
              }}
            >
              {piece && symbols[piece.type]}
            </button>
          );
        })}
      </div>
      {!!promote.length && (
        <div className="bar">
          {promote.map((move) => (
            <button key={move} onClick={() => play(move)}>
              ={move[4].toUpperCase()}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
