import { useLayoutEffect, useRef, useState, Fragment } from "react";
import { motion } from "framer-motion";
import { createPortal } from "react-dom";
import { useSession } from "../../stores/session";
import type { Props } from "../../games/types";
import { range, pos, square, unsafe } from "../../games/ludo/geometry";
import { Sheet } from "../ui/Sheet";
type Token = { p: number; i: number; v: number; xy: number[] };
function Pawn({
  r,
  piece: {
    p,
    i,
    v,
    xy: [x, y],
  },
  n,
  j,
  move,
}: {
  r: Props["r"];
  piece: Token;
  n: number;
  j: number;
  move?: () => void;
}) {
  const prev = useSession((s) => s.prev),
    ludo = r.Game === "ludo",
    size = ludo ? 15 : 10,
    count = ludo ? 4 : 1,
    point = ludo ? pos : (_: number, v: number) => square(v);
  const ref = useRef<HTMLDivElement & HTMLButtonElement>(null),
    pin = useRef<HTMLSpanElement>(null);
  const [spark, setSpark] = useState<number[]>([]);
  const cols = Math.ceil(Math.sqrt(n)),
    dx = ((j % cols) - (cols - 1) / 2) / cols,
    dy = (Math.floor(j / cols) - (Math.ceil(n / cols) - 1) / 2) / cols;
  useLayoutEffect(() => {
    const b = ref.current!;
    function burst(x: number, y: number, delay: number, count: number) {
      setSpark([x, y, delay, count]);
    }
    const before = prev?.Pieces[p][i];
    if (
      before === undefined ||
      prev?.Round !== r.Round ||
      before === v ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const path = [before];
    if (count === 1) {
      const end = before + r.Die;
      for (let t = before + 1; t <= end; t++) path.push(t);
    } else if (v >= 0) {
      for (let t = before + 1; t < v; t++) path.push(t);
    }
    if (path.at(-1) !== v) path.push(v);
    if (count === 4 && v >= 0) {
      if (v === 56) burst(7, 7, 145 * (path.length - 1), 36);
      const frames: Keyframe[] = [];
      path.forEach((t, k) => {
        const [x, y] = point(p, t, i);
        if (k) {
          const [a, c] = point(p, path[k - 1], i);
          frames.push({
            left: (100 * ((a + x) / 2 + 0.5 + dx)) / size + "%",
            top: (100 * ((c + y) / 2 + 0.5 + dy)) / size + "%",
            scale: 1.28,
            transform: "translateY(-26%)",
          });
        }
        frames.push({
          left: (100 * (x + 0.5 + dx)) / size + "%",
          top: (100 * (y + 0.5 + dy)) / size + "%",
          scale: 1,
          transform: "translateY(0)",
        });
      });
      const capture = r.Note === "Captured!";
      if (capture)
        frames.forEach((f, i) => (f.offset = (i / (frames.length - 1)) ** 1.5));
      b.animate(frames, {
        duration: 145 * (path.length - 1) + (capture ? 340 : 0),
      });
      return;
    }
    if (count === 4 && v < 0) {
      const [x, y] = point(p, before, i);
      const delay = r.Die * 145 + 340;
      burst(x, y, delay, 10);
      pin.current!.animate(
        [
          { rotate: "0deg" },
          { rotate: "-22deg" },
          { rotate: "22deg" },
          { rotate: "0deg" },
        ],
        { duration: 140, iterations: 3, delay: delay - 100 },
      );
      b.animate(
        [
          {
            left: (100 * (x + 0.5)) / size + "%",
            top: (100 * (y + 0.5)) / size + "%",
            scale: 1,
          },
          {
            left: (100 * (x + 0.5)) / size + "%",
            top: (100 * (y + 0.5)) / size + "%",
            scale: 1.6,
            offset: 0.2,
          },
          { left: b.style.left, top: b.style.top, scale: 1 },
        ],
        { delay, duration: 730, fill: "backwards", easing: "ease-in-out" },
      );
      return;
    }
    b.animate(
      path.map((t) => {
        const [a, c] = point(p, t, i);
        return {
          left: (100 * (a + 0.5 + dx)) / size + "%",
          top: (100 * (c + 0.5 + dy)) / size + "%",
        };
      }),
      { duration: Math.min(750, path.length * 115), easing: "ease-in-out" },
    );
  }, [v, r.Round]);
  const exposed =
    p === r.You &&
    unsafe(v) &&
    r.Pieces[1 - p].some((t) => {
      const d = (v + 26 - t + 52) % 52;
      return t >= 0 && t < 51 && d > 0 && d <= 6 && t + d < 51;
    });
  const Tag = move ? "button" : "div";
  return (
    <>
      <Tag
        ref={ref}
        className={
          "pawn p" +
          p +
          (ludo && exposed ? " exposed" : "") +
          (y === (r.You ? 0 : 14) ? " edgePin" : "") +
          (n > 1 ? " stackedPin" : "")
        }
        style={{
          left: (100 * (x + 0.5 + dx)) / size + "%",
          top: (100 * (y + 0.5 + dy)) / size + "%",
          width: (v < 0 ? 108 : 87) / size / cols + "%",
          fontSize: move ? (v < 0 ? 4.4 : 3.2) / cols + "cqw" : undefined,
        }}
        onClick={move}
        aria-label={move ? "Move pawn " + (i + 1) : undefined}
      >
        {ludo && (
          <span ref={pin} className="piece" aria-hidden="true">
            <i>{move ? i + 1 : ""}</i>
          </span>
        )}
      </Tag>
      {spark.length > 0 &&
        range(spark[3]).map((k) => {
          const angle = (2 * Math.PI * k) / spark[3],
            d = spark[3] === 10 ? 9 : 20 + (k % 9);
          return (
            <motion.i
              key={k + ":" + v}
              style={{
                position: "absolute",
                zIndex: 8,
                pointerEvents: "none",
                width: "1.4cqw",
                height: "2cqw",
                left: (100 * spark[0]) / 15 + "%",
                top: (100 * spark[1]) / 15 + "%",
                background: ["#ffc43d", "#ff598d", "#5af7dc", "#af8aff"][k % 4],
              }}
              initial={{ opacity: 1 }}
              animate={{
                opacity: 0,
                x: Math.sin(angle) * d + "cqw",
                y: Math.cos(angle) * d + "cqw",
                rotate: 320,
              }}
              transition={{ duration: 0.68, delay: spark[2] / 1000 }}
              onAnimationComplete={() => {
                if (!k) setSpark([]);
              }}
            />
          );
        })}
    </>
  );
}
export function Pawns({ r, active, mine, send }: Props) {
  const [tray, set] = useState<Token[]>([]),
    stacks: Record<string, Token[]> = {},
    ludo = r.Game === "ludo",
    size = ludo ? 15 : 10;
  for (const p of [0, 1])
    for (const i of range(ludo ? 4 : 1)) {
      const v = r.Pieces[p][i];
      if (!ludo && !v) continue;
      const xy = ludo ? pos(p, v, i) : square(v);
      (stacks[xy.join()] ??= []).push({ p, i, v, xy });
    }
  const legal = ({ p, i }: Token) =>
    ludo &&
    active &&
    mine &&
    p === r.You &&
    r.Legal.includes(i) &&
    !r.PauseVotes.every(Boolean);
  return (
    <>
      {Object.entries(stacks).map(([key, stack]) => {
        const first = stack.find((t) => t.v >= 0 && legal(t)),
          [x, y] = stack[0].xy,
          style = {
            left: (100 * x) / size + "%",
            top: (100 * y) / size + "%",
            width: 100 / size + "%",
          };
        return (
          <Fragment key={key}>
            {ludo && stack.length > 1 ? (
              <button
                className="stack upright"
                style={style}
                aria-label={"Inspect stack of " + stack.length + " pawns"}
                onClick={() => set(stack)}
              />
            ) : first ? (
              <div
                className="cellMove"
                style={style}
                onClick={() => send("move", first.i)}
              />
            ) : null}
            {stack.map((piece, j) => (
              <Pawn
                key={piece.p * 4 + piece.i}
                piece={piece}
                j={j}
                n={stack.length}
                r={r}
                move={legal(piece) ? () => send("move", piece.i) : undefined}
              />
            ))}
          </Fragment>
        );
      })}
      {!!tray.length &&
        createPortal(
          <Sheet className="stackTray" close={() => set([])}>
            <strong>Stacked pawns</strong>
            {tray.map((t) => {
              const label = (t.p ? "Blue" : "Red") + " · Pawn " + (t.i + 1);
              return legal(t) ? (
                <button
                  key={label}
                  onClick={() => {
                    send("move", t.i);
                    set([]);
                  }}
                >
                  {label} → Move
                </button>
              ) : (
                <p key={label}>{label}</p>
              );
            })}
            <button onClick={() => set([])}>Close</button>
          </Sheet>,
          document.body,
        )}
    </>
  );
}
