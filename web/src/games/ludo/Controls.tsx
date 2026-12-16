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
import { stepTime, captureTime } from "./geometry";
import type { Room } from "../types";
const rollTime = 780;
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export function Pause({ r }: { r: Room }) {
  return (
    <>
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
// How long the newest roll, capture or homecoming takes to land.
function playing(r: Room, prev?: Room | null) {
  if (
    r.Game !== "ludo" ||
    prev?.Round !== r.Round ||
    prev.History.length >= r.History.length ||
    still()
  )
    return 0;
  const { Pawn, Player, Die, Note } = r.History.at(-1)!;
  if (Pawn === -1) return rollTime;
  if (!Note) return 0;
  const steps = prev.Pieces[Player][Pawn] < 0 ? 1 : Die;
  return steps * stepTime + (Note === "Captured!" ? captureTime : 0);
}
// Keep the previous turn on screen until that has landed, and hold back a win.
export function useSettled(r?: Room | null) {
  const prev = useSession((s) => s.prev),
    [done, settle] = useState(""),
    key = r ? [r.Code, r.Round, r.History.length].join() : "",
    wait = r ? playing(r, prev) : 0,
    busy = wait > 0 && done !== key;
  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(() => settle(key), wait);
    return () => clearTimeout(timer);
  }, [key, wait, busy]);
  return {
    busy,
    room:
      r && busy
        ? {
            ...r,
            Turn: r.History.at(-1)!.Player,
            Legal: [],
            Winner: -1,
            Score: r.Score.map((v, i) => (i === r.Winner ? v - 1 : v)),
          }
        : r,
  };
}
function play(tones: number[], pattern: number | number[]) {
  tones.forEach((v, i) => setTimeout(() => chime(v), i * 90));
  buzz(pattern);
}
export function useTurn(r: Room, busy: boolean) {
  const length = r.History.length,
    started = useRef(length),
    ended = useRef(length),
    timer = useRef(0),
    [banner, set] = useState("");
  useEffect(() => {
    const latest = r.History.at(-1);
    if (r.Game !== "ludo" || !latest) return;
    const roll = latest.Pawn === -1;
    if (started.current !== length) {
      started.current = length;
      clearTimeout(timer.current);
      set("");
      if (roll) play([270, 340, 410], 25);
    }
    if (busy || ended.current === length) return;
    ended.current = length;
    if (r.Winner >= 0) return play([523, 659, 784, 1046], [40, 40, 60, 40, 80]);
    if (!roll) {
      if (latest.Note === "Captured!") play([400, 210, 130], [40, 35, 60]);
      else if (latest.Note === "Home!") play([660, 880, 1100], [25, 35, 45]);
      else play([560], 14);
    }
    const six = roll && r.Die === 6 && r.Sixes > 0,
      text =
        latest.Note ||
        (six ? (r.Sixes === 2 ? "Double six!" : "Lucky six!") : "");
    if (!text) return;
    set(text);
    timer.current = window.setTimeout(() => set(""), 1450);
  }, [length, busy]);
  return banner;
}
type CubeProps = { r: Room; board: RefObject<HTMLDivElement | null> };
function Cube({ r, board }: CubeProps) {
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
      still()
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
          (1 + h * 0.3) +
          ")",
      };
    });
    el.current.animate(frames, rollTime);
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
export function Dice({ r, board, busy }: CubeProps & { busy: boolean }) {
  const mine = r.Turn === r.You;
  if (r.Game === "ludo") {
    if (r.PauseVotes.every(Boolean)) return <>Game paused</>;
    return (
      <button
        className="rollDice"
        aria-label={mine && !r.Legal.length ? "Roll dice" : "Dice"}
        disabled={busy || !mine || r.Legal.length > 0}
        onClick={() => send("roll")}
      >
        <Cube r={r} board={board} />
      </button>
    );
  }
  return (
    <>
      <div>
        <strong>{mine ? "Your turn" : "Partner’s turn"}</strong>
        <small>{r.Note || (mine ? "Tap to roll" : "Waiting for a move")}</small>
      </div>
      <button className="primary" disabled={!mine} onClick={() => send("roll")}>
        <Cube r={r} board={board} />
        {mine ? "Roll dice" : "Rolled " + (r.Die || "–")}
      </button>
    </>
  );
}
