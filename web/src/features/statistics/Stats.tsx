import { games, together } from "../../games/library";
import type { Room } from "../../games/types";
export function Stats({ r }: { r: Room }) {
  const totals = Object.values(r.Totals),
    wins = (i: number) => totals.reduce((n, v) => n + v.Wins[i], 0),
    draws = totals.reduce((n, v) => n + v.Draws, 0);
  return (
    <>
      <h2>Head to head</h2>
      <p>All time · {wins(0) + wins(1) + draws} competitive games</p>
      <div className="record">
        <div>
          {r.Names[0]}
          <strong>{wins(0)}</strong>
        </div>
        <small>{draws} draws</small>
        <div>
          {r.Names[1] || "Partner"}
          <strong>{wins(1)}</strong>
        </div>
      </div>
      <table>
        <thead>
          <tr>
            <th>Game</th>
            <th>Red</th>
            <th>Draw</th>
            <th>Blue</th>
          </tr>
        </thead>
        <tbody>
          {Object.entries(r.Totals)
            .filter(([id]) => !together.includes(id))
            .map(([id, v]) => (
              <tr key={id}>
                <td>{games[id]?.title}</td>
                <td>{v.Wins[0]}</td>
                <td>{v.Draws}</td>
                <td>{v.Wins[1]}</td>
              </tr>
            ))}
        </tbody>
      </table>
      {together
        .filter((id) => r.Totals[id])
        .map((id) => (
          <p key={id}>
            {games[id].title} · {r.Totals[id].Together} /{" "}
            {r.Totals[id].Matches * (id === "mind" ? 6 : 1)} together
          </p>
        ))}
    </>
  );
}
