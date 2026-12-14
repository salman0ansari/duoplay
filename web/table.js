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
function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}
function ball(ctx, x, y, n) {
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
    ctx.fillText(n, 0, 4);
  }
  const glow = ctx.createRadialGradient(-6, -7, 0, 0, 0, 16);
  glow.addColorStop(0, "#ffffff99");
  glow.addColorStop(0.5, "#fff0");
  glow.addColorStop(1, "#0005");
  circle(ctx, 0, 0, 16, glow);
  ctx.restore();
}
export function table({ board, r, send, my, active, turn, label }) {
  const canvas = document.createElement("canvas"),
    ctx = canvas.getContext("2d");
  const carrom = r.Game === "carrom",
    height = carrom ? 600 : 900;
  canvas.width = 600;
  canvas.height = height;
  board.append(canvas);
  const t = r.Table,
    final = t.Balls.map((b) => (b.Down ? [-1, -1] : [b.X, b.Y]));
  let aim,
    busy = !!r.Motion;
  function draw(frame) {
    if (carrom) {
      ctx.fillStyle = "#edc58d";
      ctx.fillRect(0, 0, 600, 600);
      circle(ctx, 300, 300, 99, "#8c4b29");
      circle(ctx, 300, 300, 95, "#f4d9aa");
      circle(ctx, 300, 300, 29, "#b34834");
      for (const y of [90, 510]) {
        ctx.strokeStyle = "#743922";
        ctx.lineWidth = 3;
        ctx.strokeRect(90, y - 16, 420, 32);
        for (const x of [90, 510]) circle(ctx, x, y, 16, "#ac4935");
      }
      for (const x of [0, 600])
        for (const y of [0, 600]) circle(ctx, x, y, 38, "#251826");
    } else {
      ctx.fillStyle = "#086752";
      ctx.fillRect(0, 0, 600, height);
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
  function status() {
    if (carrom) {
      label(turn, r.Note || "Slide striker or pull back elsewhere");
      return;
    }
    label(
      turn + " · " + ["Open table", "Solids", "Stripes"][t.Groups[r.You]],
      r.Note || "Pull back anywhere to shoot",
    );
  }
  status();
  draw(final);
  if (busy) {
    const start = performance.now();
    const animate = (now) => {
      if (!canvas.isConnected) return;
      const n = Math.floor((now - start) / 23);
      if (n >= r.Motion.length) {
        busy = false;
        draw(final);
        status();
        return;
      }
      draw(r.Motion[Math.max(0, n)]);
      requestAnimationFrame(animate);
    };
    label("Shot in motion");
    requestAnimationFrame(animate);
  }
  if (!active || !my) return;
  let origin,
    placing = false;
  canvas.onpointerdown = (e) => {
    if (!busy && e.isPrimary) {
      origin = [e.clientX, e.clientY];
      const rect = canvas.getBoundingClientRect();
      placing =
        carrom &&
        Math.hypot(
          ((e.clientX - rect.left) * 600) / rect.width - final[0][0],
          ((e.clientY - rect.top) * 600) / rect.height - final[0][1],
        ) < 34;
      canvas.setPointerCapture(e.pointerId);
    }
  };
  canvas.onpointermove = (e) => {
    if (!origin || !e.isPrimary) return;
    if (placing) {
      const x = Math.round(
        Math.max(
          90,
          Math.min(
            510,
            ((e.clientX - canvas.getBoundingClientRect().left) * 600) /
              canvas.clientWidth,
          ),
        ),
      );
      draw([[x, final[0][1]], ...final.slice(1)]);
      label("Position striker", "Release to place");
      return;
    }
    const scale = 600 / canvas.clientWidth;
    const x = (origin[0] - e.clientX) * scale,
      y = (origin[1] - e.clientY) * scale;
    const k = Math.max(1, Math.hypot(x, y) / 270);
    aim = [x / k, y / k];
    label(
      "Power · " + Math.round(Math.hypot(...aim) / 2.7) + "%",
      "Release to shoot · return to cancel",
    );
    draw(final);
  };
  canvas.onpointercancel = () => {
    origin = aim = null;
    draw(final);
    status();
  };
  canvas.onpointerup = (e) => {
    if (!origin || !e.isPrimary) return;
    if (placing) {
      send(
        "place",
        Math.round(
          Math.max(
            90,
            Math.min(
              510,
              ((e.clientX - canvas.getBoundingClientRect().left) * 600) /
                canvas.clientWidth,
            ),
          ),
        ),
      );
      canvas.onpointercancel();
      return;
    }
    canvas.onpointermove(e);
    if (Math.hypot(...aim) > 10)
      send("shoot", 0, "", "", {
        XY: [...aim.map((v) => Math.round((v * 1000) / 270)), 0, 0],
      });
    canvas.onpointercancel();
  };
}
