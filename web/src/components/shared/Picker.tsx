import { games, cover } from "../../games/library";
export function Picker({
  ignore,
  pick,
}: {
  ignore?: string;
  pick: (id: string) => void;
}) {
  return (
    <div className="selectgame">
      {Object.entries(games)
        .filter(([id]) => id !== ignore)
        .map(([id, g]) => (
          <button key={id} data-game={id} onClick={() => pick(id)}>
            <img src={cover(id)} alt="" />
            {g.title}
          </button>
        ))}
    </div>
  );
}
