import type { Room } from "../types";
// Smallest gap, in squares, once either player is halfway round.
function closest(r: Room) {
  let gap = Infinity;
  for (const { Pieces } of r.History) {
    const [a, b] = Pieces.map((p) => p.reduce((sum, v) => sum + v + 1, 0));
    if (Math.max(a, b) >= 114) gap = Math.min(gap, Math.abs(a - b));
  }
  return gap;
}
export function Summary({ r }: { r: Room }) {
  const count = (test: (h: Room["History"][number]) => boolean) =>
      [0, 1].map(
        (p) => r.History.filter((h) => h.Player === p && test(h)).length,
      ),
    gap = closest(r),
    rows: [string, number[]][] = [
      ["Captures", count((h) => h.Pawn >= 0 && h.Note === "Captured!")],
      ["Sixes", count((h) => h.Pawn === -1 && h.Die === 6)],
      ["Rolls", count((h) => h.Pawn === -1)],
    ];
  return (
    <section className="summary">
      <table>
        <thead>
          <tr>
            <th className="p0">{r.Names[0]}</th>
            <td>This game</td>
            <th className="p1">{r.Names[1]}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, [a, b]]) => (
            <tr key={label}>
              <td>{a}</td>
              <th scope="row">{label}</th>
              <td>{b}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {gap < Infinity && (
        <p>
          Closest late in the game:{" "}
          <b>
            {gap
              ? gap + (gap === 1 ? " square" : " squares") + " apart"
              : "dead level"}
          </b>
        </p>
      )}
    </section>
  );
}
