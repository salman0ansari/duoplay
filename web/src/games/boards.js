const range = (n) => Array.from({ length: n }, (_, i) => i);
function rotate(x, y, q) {
  while (q-- > 0) [x, y] = [14 - y, x];
  return [x, y];
}
const quarter = [
  ...range(5).map((i) => [1 + i, 6]),
  ...range(6).map((i) => [6, 5 - i]),
  [7, 0],
  [8, 0],
];
const track = range(52).map((i) =>
  rotate(...quarter[i % 13], Math.floor(i / 13)),
);
function pos(p, v, i) {
  if (v < 0)
    return rotate(
      1.42 + 2.16 * (i % 2),
      1.42 + 2.16 * Math.floor(i / 2),
      2 * p,
    );
  if (v > 50) return rotate(v - 50, 7, 2 * p);
  return track[(v + 26 * p) % 52];
}
function square(n) {
  if (!n) return [0, 9];
  const y = Math.floor((n - 1) / 10),
    x = (n - 1) % 10;
  return [y % 2 ? 9 - x : x, 9 - y];
}
function pieces(el, r, move, prev, size, point, count) {
  const spots = {};
  for (const p of [0, 1])
    for (const i of range(count)) {
      const v = r.Pieces[p][i],
        xy = point(p, v, i);
      // The first square is a real roll, not the Snakes starting position.
      if (r.Game === "snakes" && v === 0) continue;
      (spots[xy] ??= []).push({ p, i, v, xy });
    }
  for (const stack of Object.values(spots)) {
    // Any own pawn in a track stack has the same destination. Allow the
    // entire cell to move one; the tray still offers each pawn separately.
    const first =
      move &&
      stack.find(
        ({ p, i, v }) => p === r.Turn && v >= 0 && r.Legal.includes(i),
      );
    if (count === 4 && stack.length > 1) {
      const [x, y] = stack[0].xy;
      const badge = document.createElement("button");
      badge.className = "stack upright";
      badge.style.cssText =
        "left:" +
        (100 * x) / size +
        "%;top:" +
        (100 * y) / size +
        "%;width:" +
        100 / size +
        "%";
      badge.setAttribute(
        "aria-label",
        "Inspect stack of " + stack.length + " pawns",
      );
      badge.onclick = () => {
        const tray = document.createElement("dialog");
        tray.className = "stackTray";
        tray.innerHTML = "<strong>Stacked pawns</strong>";
        for (const { p, i } of stack) {
          const can = move && p === r.Turn && r.Legal.includes(i);
          const row = document.createElement(can ? "button" : "p");
          row.textContent =
            (p === 0 ? "Red" : "Blue") +
            " · Pawn " +
            (i + 1) +
            (can ? " → Move" : "");
          if (can)
            row.onclick = () => {
              tray.close();
              move(i);
            };
          tray.append(row);
        }
        const close = document.createElement("button");
        close.textContent = "Close";
        close.onclick = () => tray.close();
        tray.append(close);
        tray.onclose = () => tray.remove();
        document.body.append(tray);
        tray.showModal();
      };
      el.append(badge);
    } else if (first) {
      const cell = document.createElement("div");
      const [x, y] = first.xy;
      cell.className = "cellMove";
      cell.style.cssText = `left:${(100 * x) / size}%;top:${(100 * y) / size}%;width:${100 / size}%`;
      cell.onclick = () => move(first.i);
      el.append(cell);
    }
    stack.forEach(({ p, i, v, xy: [x, y] }, j) => {
      const playable = move && p === r.Turn && r.Legal.includes(i);
      const b = document.createElement(playable ? "button" : "div");
      const n = stack.length,
        cols = Math.ceil(Math.sqrt(n));
      const dx = ((j % cols) - (cols - 1) / 2) / cols,
        dy = (Math.floor(j / cols) - (Math.ceil(n / cols) - 1) / 2) / cols;
      b.className = "pawn p" + p;
      b.style.cssText = `left:${(100 * (x + 0.5 + dx)) / size}%;top:${(100 * (y + 0.5 + dy)) / size}%;width:${(v < 0 ? 108 : 87) / size / cols}%`;
      if (playable) {
        b.style.fontSize = (v < 0 ? 4.4 : 3.2) / cols + "cqw";
        b.onclick = () => move(i);
        b.setAttribute("aria-label", "Move pawn " + (i + 1));
      }
      if (
        count === 4 &&
        p === r.You &&
        unsafe(v) &&
        r.Pieces[1 - p].some((t) => {
          const distance = (v + 26 - t + 52) % 52;
          return (
            t >= 0 &&
            t < 51 &&
            distance > 0 &&
            distance <= 6 &&
            t + distance < 51
          );
        })
      )
        b.classList.add("exposed");
      if (count === 4) {
        // The uppermost row has no space above the track for a full-height pin.
        b.classList.toggle("edgePin", y === (r.You === 0 ? 14 : 0));
        b.classList.toggle("stackedPin", n > 1);
        b.insertAdjacentHTML(
          "beforeend",
          '<span class="piece" aria-hidden="true"><i></i></span>',
        );
        if (playable) b.querySelector("i").textContent = i + 1;
      }
      el.append(b);
      const before = prev?.Pieces[p][i];
      if (
        before === undefined ||
        prev.Round !== r.Round ||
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
        if (v === 56) burst(el, 7, 7, 145 * (path.length - 1), 36);
        const frames = [];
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
          frames.forEach(
            (f, i) => (f.offset = (i / (frames.length - 1)) ** 1.5),
          );
        b.animate(frames, {
          duration: 145 * (path.length - 1) + (capture ? 340 : 0),
        });
        return;
      }
      if (count === 4 && v < 0) {
        const [x, y] = point(p, before, i);
        const delay = r.Die * 145 + 340;
        burst(el, x, y, delay, 10);
        b.querySelector(".piece").animate(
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
    });
  }
}
function ludo(el, r, move, prev) {
  el.className = "ludoBoard";
  el.classList.toggle("rotated", r.You === 0);
  const cell = (x, y, c = "", t = "") =>
    `<div class="cell ${c}" style="grid-area:${y + 1}/${x + 1}">${t}</div>`;
  let html = '<div class="goal"></div>';
  for (const q of range(4)) {
    const [x, y] = rotate(0, 0, q);
    html += `<div class="base c${q}" style="grid-area:${y ? 10 : 1}/${x ? 10 : 1}/span 6/span 6"><div>${"<i></i>".repeat(4)}</div></div>`;
    for (let j = 1; j <= 5; j++) html += cell(...rotate(j, 7, q), "c" + q);
  }
  track.forEach(
    ([x, y], i) =>
      (html += cell(
        x,
        y,
        i % 13 === 0 ? "safe c" + i / 13 : i % 13 === 8 ? "safe" : "",
        i % 13 === 8 || i % 13 === 0 ? "★" : "",
      )),
  );
  el.innerHTML = html;
  pieces(el, r, move, prev, 15, pos, 4);
  const last = r.History?.findLast((h) => h.Pawn >= 0);
  if (last) {
    const [x, y] = pos(
      last.Player,
      last.Pieces[last.Player][last.Pawn],
      last.Pawn,
    );
    const ring = document.createElement("span");
    ring.className = "lastMove p" + last.Player;
    ring.style.gridArea = y + 1 + "/" + (x + 1);
    el.append(ring);
  }
  if (move) {
    const targets = new Map();
    for (const i of r.Legal) {
      const v = r.Pieces[r.Turn][i];
      const dest = v < 0 ? 0 : v + r.Die;
      if (!targets.has(dest)) targets.set(dest, []);
      targets.get(dest).push(i);
    }
    for (const [dest, ids] of targets) {
      const [x, y] = pos(r.Turn, dest);
      const marker = document.createElement("span");
      marker.className = "target upright p" + r.Turn;
      marker.style.gridArea = y + 1 + "/" + (x + 1);
      marker.textContent = ids.map((i) => i + 1).join("·");
      marker.title = "Landing square for pawn " + marker.textContent;
      if (
        unsafe(dest) &&
        r.Pieces[1 - r.Turn].some(
          (v) => v >= 0 && v < 51 && (v + 26) % 52 === dest,
        )
      ) {
        marker.classList.add("capture");
        marker.textContent += " ⚡";
        marker.title += " · Capture";
      }
      el.append(marker);
    }
  }
}
function snakes(el, r, move, prev) {
  el.className = "snakeBoard";
  let art = "";
  el.innerHTML = range(100)
    .map((i) => {
      const [x, y] = square(i + 1);
      return `<div style="grid-area:${y + 1}/${x + 1};background:${(x + y) % 2 ? "#fff3cf" : "#bce8ce"}"><span>${i + 1}</span></div>`;
    })
    .join("");
  for (const [from, to] of Object.entries(r.Jumps)) {
    const [a, b] = square(+from),
      [x, y] = square(to),
      length = Math.hypot(x - a, y - b) * 100;
    art += `<g transform="translate(${a * 100 + 56} ${b * 100 + 57}) rotate(${(Math.atan2(y - b, x - a) * 180) / Math.PI})" stroke-linecap="round">`;
    if (to > +from) {
      let d = `M0 -16H${length} M0 16H${length}`;
      for (let i = 13; i < length; i += 28) d += ` M${i} -16v32`;
      art += `<path d="${d}" stroke="#8c4a20" stroke-width="12"/><path d="${d}" stroke="#ffb442" stroke-width="6"/>`;
    } else {
      const d = `M0 0 C${length * 0.35} -94 ${length * 0.65} 94 ${length} 0`;
      const color = from % 2 ? "#9447bb" : "#e04c69";
      art += `<path d="${d}" fill="none" stroke="${color}" stroke-width="23"/><path d="${d}" fill="none" stroke="#ffccba" stroke-width="7" stroke-dasharray="2 19"/><ellipse rx="25" ry="20" fill="${color}"/>${[-9, 9].map((c) => `<circle cx="-8" cy="${c}" r="7" fill="white"/><circle cx="-10" cy="${c}" r="4" fill="#231738"/>`).join("")}`;
    }
    art += "</g>";
  }
  el.insertAdjacentHTML(
    "beforeend",
    `<svg viewBox="0 0 1000 1000">${art}</svg>`,
  );
  pieces(el, r, null, prev, 10, (_, v) => square(v), 1);
}
export const boards = { ludo, snakes };

function burst(el, x, y, delay, count) {
  for (let j = 0; j < count; j++) {
    const bit = document.createElement("i");
    const angle = (2 * Math.PI * j) / count;
    bit.style.cssText =
      "position:absolute;z-index:8;pointer-events:none;width:1.4cqw;height:2cqw;left:" +
      (100 * x) / 15 +
      "%;top:" +
      (100 * y) / 15 +
      "%;background:" +
      ["#ffc43d", "#ff598d", "#5af7dc", "#af8aff"][j % 4];
    el.append(bit);
    const d = count === 10 ? 9 : 20 + (j % 9);
    bit.animate(
      [
        { opacity: 1, transform: "translate(0,0)" },
        {
          opacity: 0,
          transform:
            "translate(" +
            Math.sin(angle) * d +
            "cqw," +
            Math.cos(angle) * d +
            "cqw) rotate(320deg)",
        },
      ],
      { duration: 680, delay, fill: "both", easing: "ease-out" },
    ).onfinish = () => bit.remove();
  }
}

function unsafe(v) {
  return v >= 0 && v < 51 && v % 13 !== 0 && v % 13 !== 8;
}
