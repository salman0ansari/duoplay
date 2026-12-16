import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { Props, Arena as State } from "../../games/types";
import { paint } from "./paint";
export type Renderer = (
  canvas: HTMLCanvasElement,
  state: () => State,
) => Promise<() => void>;
export default function Arena({
  r,
  active,
  send,
  engine,
  controls,
}: Props & { engine?: Renderer; controls: [string, number][] }) {
  const [basic, setBasic] = useState(false),
    el = useRef<HTMLCanvasElement>(null),
    a = r.Live!,
    state = useRef(a),
    game = r.Game,
    me = r.You;
  state.current = a;
  useEffect(() => {
    const root = el.current!;
    let cancelled = false,
      dispose: (() => void) | undefined;
    function fallback() {
      if (cancelled) return;
      const c = root,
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
    if (engine && !basic && typeof WebGL2RenderingContext !== "undefined") {
      const c = root;
      engine(c, () => state.current)
        .then((stop) => {
          if (cancelled) stop();
          else dispose = stop;
        })
        .catch(() => {
          if (!cancelled) setBasic(true);
        });
    } else fallback();
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [game, me, basic]);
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
        onPointerDown={tap}
        onPointerMove={(e) => {
          if (game === "badminton" && e.buttons) tap(e);
        }}
      >
        <canvas key={String(basic)} ref={el} width={500} height={500} />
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
          {controls.map(([label, value]) => (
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
