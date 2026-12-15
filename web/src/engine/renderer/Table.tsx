import { useRef, useLayoutEffect, useState, type PointerEvent } from "react";
import type { Props } from "../../games/types";
const colors = [
  "#fff",
  "#ffc22f",
  "#3766dc",
  "#f04459",
  "#9a4dc3",
  "#ff8735",
  "#36ba82",
  "#97233b",
  "#171529",
];
function circle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string | CanvasGradient,
) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}
function ball(ctx: CanvasRenderingContext2D, x: number, y: number, n: number) {
  ctx.save();
  ctx.translate(x, y);
  circle(ctx, 0, 3, 17, "#0005");
  circle(ctx, 0, 0, 16, n > 8 ? "white" : colors[n]);
  if (n > 8) {
    ctx.clip();
    ctx.fillStyle = colors[n - 8];
    ctx.fillRect(-16, -10, 32, 20);
  }
  if (n) {
    circle(ctx, 0, 0, 9, "#fff");
    ctx.fillStyle = "#19162b";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(String(n), 0, 4);
  }
  const glow = ctx.createRadialGradient(-6, -7, 0, 0, 0, 16);
  glow.addColorStop(0, "#ffffff99");
  glow.addColorStop(0.5, "#fff0");
  glow.addColorStop(1, "#0005");
  circle(ctx, 0, 0, 16, glow);
  ctx.restore();
}

export default function Table({ r, send, mine, active }: Props) {
  const ref = useRef<HTMLCanvasElement>(null),
    carrom = r.Game === "carrom",
    height = carrom ? 600 : 900,
    t = r.Table!,
    final = t.Balls.map((b) => (b.Down ? [-1, -1] : [b.X, b.Y]));
  const [busy, setBusy] = useState(!!r.Motion),
    [power, setPower] = useState(0);
  const drag = useRef<{ x: number; y: number; place: boolean } | null>(null);
  function draw(frame: number[][], aim?: number[]) {
    const ctx = ref.current!.getContext("2d")!;
    if (carrom) {
      const wood = ctx.createRadialGradient(300, 300, 10, 300, 300, 440);
      wood.addColorStop(0, "#ffedb9");
      wood.addColorStop(1, "#d99b61");
      ctx.fillStyle = wood;
      ctx.fillRect(0, 0, 600, 600);
      circle(ctx, 300, 300, 99, "#8c4b29");
      circle(ctx, 300, 300, 95, "#f4d9aa");
      circle(ctx, 300, 300, 29, "#b34834");
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.translate(300, 300);
        ctx.rotate((i * Math.PI) / 2);
        ctx.translate(-300, -300);
        ctx.strokeStyle = "#763e27";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(110, 110);
        ctx.lineTo(199, 199);
        ctx.moveTo(110, 124);
        ctx.lineTo(110, 110);
        ctx.lineTo(124, 110);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(197, 197, 19, -Math.PI / 2, Math.PI);
        ctx.stroke();
        ctx.strokeRect(110, 74, 380, 32);
        ctx.strokeRect(110, 71, 380, 38);
        for (const x of [110, 490]) {
          circle(ctx, x, 90, 19, "#562d22");
          circle(ctx, x, 90, 16, "#bd492b");
        }
        ctx.restore();
      }
      for (const x of [0, 600])
        for (const y of [0, 600]) circle(ctx, x, y, 38, "#251826");
    } else {
      const felt = ctx.createRadialGradient(300, 450, 20, 300, 450, 560);
      felt.addColorStop(0, "#128568");
      felt.addColorStop(1, "#044b46");
      ctx.fillStyle = felt;
      ctx.fillRect(0, 0, 600, height);
      ctx.lineWidth = 13;
      ctx.strokeStyle = "#002d2b66";
      ctx.strokeRect(0, 0, 600, 900);
      for (const x of [10, 590])
        for (let y = 112.5; y < 900; y += 112.5)
          circle(ctx, x, y, 3, "#c6ecd888");
      ctx.fillStyle = "#ffffff24";
      ctx.fillRect(0, 675, 600, 2);
      for (const x of [0, 600])
        for (const y of [0, height / 2, height])
          circle(ctx, x, y, y === 450 ? 30 : 38, "#090e1b");
    }
    frame.forEach(([x, y], i) => {
      if (x < 0) return;
      if (!carrom) ball(ctx, x, y, i);
      else {
        circle(ctx, x, y + 3, 16, "#40282099");
        circle(
          ctx,
          x,
          y,
          16,
          i === 0
            ? "#2676ad"
            : i === 1
              ? "#c62742"
              : i % 2
                ? "#282331"
                : "#fff1ca",
        );
        circle(ctx, x, y, 11, "#0002");
        circle(ctx, x, y, 9, "#fff2");
      }
    });
    if (aim) {
      const [x, y] = frame[0],
        [dx, dy] = aim;
      if (!carrom) {
        const theta = Math.atan2(dy, dx);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(theta);
        ctx.fillStyle = "#efcc90";
        ctx.fillRect(-400, -5, 375, 10);
        ctx.fillStyle = "#382442";
        ctx.fillRect(-400, -5, 195, 10);
        ctx.fillStyle = "#d2fffb";
        ctx.fillRect(-30, -5, 5, 10);
        ctx.restore();
      }
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + dx, y + dy);
      ctx.strokeStyle = "#ffffffcc";
      ctx.lineWidth = 3;
      ctx.setLineDash([9, 7]);
      ctx.stroke();
      ctx.setLineDash([]);
      circle(ctx, x + dx, y + dy, 7, "#ffdf75");
    }
  }

  useLayoutEffect(() => {
    const frames = r.Motion;
    setBusy(!!frames);
    if (!frames) {
      draw(final);
      return;
    }
    const start = performance.now();
    let id: number;
    function animate() {
      const f = frames?.[Math.floor((performance.now() - start) / 23)];
      draw(f || final);
      if (f) id = requestAnimationFrame(animate);
      else setBusy(false);
    }
    animate();
    return () => cancelAnimationFrame(id);
  }, [r.Motion, t]);
  function move(e: PointerEvent<HTMLCanvasElement>, end = false) {
    const d = drag.current;
    if (!d || !e.isPrimary) return;
    const rect = e.currentTarget.getBoundingClientRect(),
      scale = 600 / rect.width;
    if (d.place) {
      const x = Math.round(
        Math.max(110, Math.min(490, (e.clientX - rect.left) * scale)),
      );
      draw([[x, final[0][1]], ...final.slice(1)]);
      if (end) send("place", x);
    } else {
      const x = (d.x - e.clientX) * scale,
        y = (d.y - e.clientY) * scale,
        k = Math.max(1, Math.hypot(x, y) / 270),
        aim = [x / k, y / k];
      draw(final, aim);
      setPower(Math.round(Math.hypot(...aim) / 2.7));
      if (end && Math.hypot(...aim) > 10)
        send("shoot", 0, "", "", {
          XY: [...aim.map((v) => Math.round((v * 1000) / 270)), 0, 0],
        });
    }
    if (end) reset();
  }
  function reset() {
    drag.current = null;
    setPower(0);
    draw(final);
  }
  return (
    <>
      <canvas
        ref={ref}
        width={600}
        height={height}
        onPointerDown={(e) => {
          if (!active || !mine || busy || !e.isPrimary) return;
          const b = e.currentTarget.getBoundingClientRect();
          drag.current = {
            x: e.clientX,
            y: e.clientY,
            place:
              carrom &&
              Math.hypot(
                ((e.clientX - b.left) * 600) / b.width - final[0][0],
                ((e.clientY - b.top) * 600) / b.height - final[0][1],
              ) < 34,
          };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => move(e)}
        onPointerUp={(e) => move(e, true)}
        onPointerCancel={reset}
      />
      {(busy || power > 0) && (
        <small
          style={{
            position: "absolute",
            top: 8,
            left: 8,
            background: "#151332",
            padding: 5,
          }}
        >
          {busy ? "Shot in motion" : "Power · " + power + "%"}
        </small>
      )}
    </>
  );
}
