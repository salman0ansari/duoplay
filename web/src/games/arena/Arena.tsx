import { useEffect, useRef, type PointerEvent } from "react";
import type { Props, Arena as State } from "../types";
import { paint } from "./paint";
type Renderer = (
  canvas: HTMLCanvasElement,
  state: () => State,
) => Promise<() => void>;
const engines: Record<string, Renderer> = {
  racing: async (...args) => (await import("./race")).start(...args),
  badminton: async (...args) => (await import("./court")).start(...args),
  snake: async (...args) => (await import("./snake")).start(...args),
};
const controls: Record<string, [string, number][]> = {
  racing: [
    ["Left", 0],
    ["Middle", 1],
    ["Right", 2],
  ],
  snake: [
    ["←", -1],
    ["↑", -20],
    ["↓", 20],
    ["→", 1],
  ],
  blocks: [
    ["←", -1],
    ["Rotate", 0],
    ["Drop", 2],
    ["→", 1],
  ],
  badminton: [
    ["Left", 10],
    ["Centre", 25],
    ["Right", 40],
  ],
};
export default function Arena({ r, active, send }: Props) {
  const el = useRef<HTMLDivElement>(null),
    a = r.Live!,
    state = useRef(a),
    game = r.Game,
    me = r.You;
  state.current = a;
  useEffect(() => {
    const root = el.current!;
    let cancelled = false,
      dispose: (() => void) | undefined;
    function canvas() {
      const c = document.createElement("canvas");
      c.width = c.height = 500;
      root.append(c);
      return c;
    }
    function fallback() {
      if (cancelled) return;
      const c = canvas(),
        ctx = c.getContext("2d")!;
      let last: State | undefined,
        id = 0;
      function draw() {
        if (last !== state.current) {
          last = state.current;
          paint(ctx, last, game, me);
        }
        id = requestAnimationFrame(draw);
      }
      draw();
      dispose = () => cancelAnimationFrame(id);
    }
    if (
      engines[game] &&
      document.createElement("canvas").getContext("webgl2")
    ) {
      const c = canvas();
      engines[game](c, () => state.current)
        .then((stop) => {
          if (cancelled) stop();
          else dispose = stop;
        })
        .catch(() => {
          c.remove();
          fallback();
        });
    } else fallback();
    return () => {
      cancelled = true;
      dispose?.();
      root.querySelectorAll("canvas").forEach((c) => c.remove());
    };
  }, [game, me]);
  const ready = r.Locked.every(Boolean);
  function tap(e: PointerEvent<HTMLDivElement>) {
    if (!active || !ready || a.Delay) return;
    const b = e.currentTarget.getBoundingClientRect(),
      x = ((e.clientX - b.left) * 100) / b.width,
      y = ((e.clientY - b.top) * 100) / b.height;
    if (game === "archery")
      send("control", 0, "", "", { XY: [Math.round(x), Math.round(y), 0, 0] });
    if (game === "badminton") send("control", Math.round(x));
    if (game === "racing")
      send(
        "control",
        Math.max(0, Math.min(2, Math.floor(((x % 50) * 3) / 50))),
      );
  }
  return (
    <>
      <div
        className="stage"
        ref={el}
        onPointerDown={tap}
        onPointerMove={(e) => {
          if (game === "badminton" && e.buttons) tap(e);
        }}
      >
        {active && ready && a.Delay > 0 && (
          <strong className="countdown">{Math.ceil(a.Delay / 20)}</strong>
        )}
      </div>
      {game === "archery" ? (
        <small>
          {Math.max(0, 45 - Math.floor(a.Frame / 20))}s ·{" "}
          {a.Boost[me] ? "Recharging" : "Tap to shoot"}
        </small>
      ) : (
        <div className="bar">
          {controls[game].map(([label, value]) => (
            <button
              key={label}
              disabled={!active || !ready}
              onClick={() =>
                send("control", value + (game === "badminton" ? 50 * me : 0))
              }
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
