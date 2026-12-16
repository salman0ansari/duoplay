import {
  useRef,
  useEffect,
  useState,
  useLayoutEffect,
  type RefObject,
} from "react";
import { useSession } from "../../stores/session";
import { send } from "../../services/session";
import { buzz, chime } from "../../engine/audio/sound";
import type { Room } from "../types";
export const faces = ["", "🐯", "🐼", "🦊", "🐸", "🐱", "🐧", "🦁"];
export function Clock({ r }: { r: Room }) {
  const [seconds, set] = useState(0);
  useEffect(() => {
    const end =
      performance.now() +
      Math.min((r.TimerSeconds || 30) * 1000, r.Deadline - r.ServerTime);
    const tick = () =>
      set(Math.max(0, Math.ceil((end - performance.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [r.Deadline, r.ServerTime]);
  return (
    <strong className={"clock" + (seconds <= 5 ? " urgent" : "")}>
      {seconds}s
    </strong>
  );
}
export function Pause({ r }: { r: Room }) {
  return (
    <>
      {!!r.Deadline && <Clock r={r} />}
      <button id="pause" onClick={() => send("pause")}>
        {r.PauseVotes.every(Boolean)
          ? "Resume"
          : r.PauseVotes[r.You]
            ? "Cancel pause"
            : r.PauseVotes[1 - r.You]
              ? "Accept pause"
              : "Pause"}
      </button>
    </>
  );
}
export function useTurn(r: Room) {
  const prev = useRef(r.History.length),
    [banner, set] = useState("");
  useEffect(() => {
    if (r.Game !== "ludo") return;
    const latest = r.History.at(-1),
      fresh = latest && r.History.length !== prev.current;
    prev.current = r.History.length;
    if (fresh) {
      if (latest.Pawn !== -2) {
        const tones =
          r.Winner >= 0
            ? [523, 659, 784, 1046]
            : latest.Note === "Captured!"
              ? [400, 210, 130]
              : latest.Note === "Home!"
                ? [660, 880, 1100]
                : latest.Pawn === -1
                  ? [270, 340, 410]
                  : [560];
        tones.forEach((v, i) => setTimeout(() => chime(v), i * 90));
      }
      if (latest.Pawn === -1 && r.Die === 6 && r.Sixes > 0) {
        set(r.Sixes === 2 ? "Double six!" : "Lucky six!");
        setTimeout(() => set(""), 1450);
      }
      buzz(
        r.Winner >= 0
          ? [40, 40, 60, 40, 80]
          : latest.Note === "Captured!"
            ? [40, 35, 60]
            : latest.Note === "Home!"
              ? [25, 35, 45]
              : latest.Pawn === -1
                ? 25
                : 14,
      );
    }
    if (
      r.Turn !== r.You ||
      r.Winner >= 0 ||
      !r.Online.every(Boolean) ||
      r.PauseVotes.every(Boolean)
    )
      return;
    let timer = window.setTimeout(act, 1450);
    function act() {
      if (document.hidden || document.body.matches(":has(dialog[open])")) {
        timer = window.setTimeout(act, 400);
        return;
      }
      if (r.Legal.length) {
        if (
          localStorage.autoMove === "on" &&
          new Set(r.Legal.map((i) => r.Pieces[r.You][i])).size === 1
        )
          send("move", r.Legal[0]);
      } else if (localStorage.autoRoll === "on") send("roll");
    }
    return () => clearTimeout(timer);
  }, [r.Rev, r.Online, r.PauseVotes]);
  return banner;
}
type DiceProps = { r: Room; board: RefObject<HTMLDivElement | null> };
function Cube({ r, board }: DiceProps) {
  const el = useRef<HTMLSpanElement>(null),
    prev = useSession((s) => s.prev);
  useLayoutEffect(() => {
    if (
      !el.current ||
      !board.current ||
      !prev ||
      prev.Round !== r.Round ||
      prev.History.length === r.History.length ||
      r.History.at(-1)?.Pawn !== -1 ||
      !r.Die ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const rect = board.current.getBoundingClientRect(),
      end = el.current.getBoundingClientRect();
    const dx = end.left - rect.left - rect.width * 0.2,
      dy = end.top - rect.top - rect.height * 0.32;
    const frames = Array.from({ length: 49 }, (_, j) => {
      const t = j / 48,
        u = 1 - (1 - t) ** 2,
        h = Math.abs(Math.sin(3 * Math.PI * t)) * (1 - t) ** 2;
      return {
        transform:
          "translate3d(" +
          -dx * (1 - u) +
          "px," +
          (-dy * (1 - u) - h * rect.width * 0.23) +
          "px,0) perspective(440px) rotateX(" +
          720 * u +
          "deg) rotateY(" +
          360 * u +
          "deg) scale(" +
          (1 + h * 0.8) +
          ")",
      };
    });
    el.current.animate(frames, 780);
  }, [r.History.length]);
  const value = r.Die || 1;
  return (
    <span className="cube" ref={el} aria-label={"Die " + (r.Die || "–")}>
      {[
        value,
        7 - value,
        ...[1, 2, 3, 4, 5, 6].filter((n) => n !== value && n !== 7 - value),
      ].map((n) => (
        <span key={n} className="die">
          {Array.from({ length: 9 }, (_, i) => (
            <i
              key={i}
              style={{
                opacity: Number(
                  ["", "4", "08", "048", "0268", "02468", "023568"][n].includes(
                    String(i),
                  ),
                ),
              }}
            />
          ))}
        </span>
      ))}
    </span>
  );
}
export function Dice({ r, board }: DiceProps) {
  const mine = r.Turn === r.You,
    ludo = r.Game === "ludo",
    choice = ludo && r.Legal.length > 0;
  if (ludo && r.PauseVotes.every(Boolean)) return <>Game paused</>;
  if (mine && choice)
    return (
      <>
        <div>
          <strong>
            <Cube r={r} board={board} />
          </strong>
          <small>Numbers show targets</small>
        </div>
        <div className={"moves p" + r.You}>
          {r.Legal.map((i) => (
            <button
              key={i}
              data-move={i}
              aria-label={"Move pawn " + (i + 1) + " by " + r.Die}
              onClick={() => send("move", i)}
            >
              {i + 1}
            </button>
          ))}
        </div>
      </>
    );
  return (
    <>
      <div>
        <strong>{mine ? "Your turn" : "Partner’s turn"}</strong>
        <small>{r.Note || (mine ? "Tap to roll" : "Waiting for a move")}</small>
      </div>
      <button
        className="primary"
        disabled={!mine || choice}
        onClick={() => send("roll")}
      >
        <Cube r={r} board={board} />
        {choice || !mine ? "Rolled " + (r.Die || "–") : "Roll dice"}
      </button>
    </>
  );
}
