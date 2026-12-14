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
  function status() {
    if (!active) return;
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
    if (active) label("Shot in motion");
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
          110,
          Math.min(
            490,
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
            110,
            Math.min(
              490,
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
