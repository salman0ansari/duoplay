import { Fragment, Suspense } from "react";
import type { Room as State } from "../../games/types";
import { games, randomGame, together } from "../../games/library";
import { views } from "../../games/registry";
import { send, invite } from "../../services/session";
import { show } from "../../stores/session";
import { icon } from "../../components/ui/icons";
import { Skeleton } from "../../components/ui/Skeleton";
import { Dice, Pause, useTurn } from "../../games/ludo/Controls";
import { Summary } from "../../games/ludo/Summary";
import { Chat, reactions } from "../chat/Chat";
const styles: Record<string, string> = {
  snakes: "snakeBoard",
  dots: "boxes",
  connect: "gravity",
  ttt: "duo-grid duo-ttt",
  reversi: "duo-grid duo-reversi",
};
for (const id of "memory chain fleet escape song hockey pool carrom".split(" "))
  styles[id] = "arcade " + id;
for (const id of "know draw mind emoji would bollywood rps".split(" "))
  styles[id] = "prompt " + id;
function progress(r: State, i: number) {
  if (!r.Names[i]) return "Open seat";
  if (!r.Online[i]) return "Offline";
  if (r.Game === "ludo")
    return r.Pieces[i].filter((v) => v === 56).length + "/4 home";
  if (r.Game === "snakes")
    return r.Pieces[i][0] ? "Square " + r.Pieces[i][0] : "Start";
  if (r.Game === "pool")
    return ["Open table", "Solids", "Stripes"][r.Table!.Groups[i]];
  if (r.Cards)
    return r.Cards.Count[i] + (r.Game === "color" ? " cards" : " tiles");
  if (r.Game === "ttt") return i ? "O" : "X";
  if (together.includes(r.Game)) return "Together";
  return r.Points[i] + (r.Game === "racing" ? " m" : " pts");
}
export default function Room({ r, busy }: { r: State; busy: boolean }) {
  const g = r.Game,
    ludo = g === "ludo",
    me = r.You,
    online = r.Online.every(Boolean),
    active = online && r.Winner < 0,
    mine = r.Turn === me,
    View = views[g]!,
    banner = useTurn(r, busy);
  const playingLudo = ludo && active && !r.PauseVotes.every(Boolean);
  const live = !!r.Live || g === "hockey";
  const turn =
    !live &&
    !"mind emoji know rps categories blink word typing bollywood would escape maze crossword sudoku mines jigsaw"
      .split(" ")
      .includes(g);
  const result = together.includes(g)
    ? g === "mind"
      ? r.Points[0] + " / 6 in sync"
      : r.Note || "Finished together"
    : r.Winner === 2
      ? "It’s a draw!"
      : r.Winner === me
        ? "You won!"
        : "Your partner won!";
  const status =
    live && !r.Locked.every(Boolean)
      ? "Both players tap Ready"
      : turn
        ? mine
          ? "Your turn"
          : "Partner’s turn"
        : games[g].title;
  // Chess keeps its last move in Note, which the board already shows.
  const note =
    g === "draw" && r.LastGuess
      ? "Last guess · " + r.LastGuess
      : g !== "chess" && r.Note;
  return (
    <>
      <main className={"room" + (ludo ? " arrive" : "")}>
        <div className="roomtitle flex">
          <a className="back" href="/" aria-label="Lobby">
            {icon("back")}
          </a>
          <h2>{games[g].title}</h2>
          {ludo ? (
            active && <Pause r={r} />
          ) : (
            <button id="invite" onClick={invite} aria-label="Copy invite">
              {icon("link")}
            </button>
          )}
        </div>
        <div className="players flex">
          {r.Names.map((n, i) => (
            <Fragment key={i}>
              {i === 1 && <span>{r.Score.join(" : ")}</span>}
              <div
                className={
                  "player p" +
                  i +
                  (turn && (!ludo || playingLudo) && i === r.Turn
                    ? " active"
                    : "")
                }
              >
                <b className={ludo ? "avatar" : ""}>
                  {ludo ? Array.from(n)[0]?.toUpperCase() || "?" : ""}
                </b>
                <div>
                  <strong id={"name" + i}>
                    {n ? n + (i === me ? " (you)" : "") : "Waiting…"}
                  </strong>
                  <small>{progress(r, i)}</small>
                </div>
              </div>
            </Fragment>
          ))}
        </div>
        <div className="playfield">
          <div
            id="board"
            className={
              ludo
                ? "ludoBoard" + (me === 0 ? " rotated" : "")
                : styles[g] || "duoGame " + g
            }
          >
            <Suspense fallback={<Skeleton />}>
              <View
                r={r}
                active={active}
                mine={mine}
                send={send}
                key={
                  ["draw", "word", "typing", "escape", "song"].includes(g)
                    ? r.Step
                    : g
                }
              />
            </Suspense>
          </div>
          {banner && (
            <strong className="streak" role="status">
              {banner}
            </strong>
          )}
        </div>
        <div className="panel flex" aria-live="polite">
          {!r.Online[me] ? (
            "Reconnecting…"
          ) : !r.Names[1] ? (
            <>
              <div>
                <small>Room code</small>
                <strong>{r.Code}</strong>
              </div>
              <button className="primary" onClick={invite}>
                {icon("link")}Copy invite
              </button>
            </>
          ) : !online ? (
            "Paused · Waiting for your partner to reconnect"
          ) : r.Winner >= 0 ? (
            <>
              <div>
                <strong>{result}</strong>
                <small>
                  {r.Again[1 - me]
                    ? "Rematch requested"
                    : ludo
                      ? "Round " + (r.Round + 1)
                      : r.Note}
                </small>
              </div>
              <button
                className="primary"
                disabled={r.Again[me]}
                onClick={() => send("again")}
              >
                {r.Again[me] ? "Waiting…" : "Rematch"}
              </button>
            </>
          ) : ludo || g === "snakes" ? (
            <Dice r={r} busy={busy} />
          ) : (
            <>
              <div>
                <strong>{status}</strong>
                {note && <small>{note}</small>}
              </div>
              {live && !r.Locked[me] && (
                <button className="primary" onClick={() => send("ready")}>
                  Ready
                </button>
              )}
            </>
          )}
        </div>
        {ludo && r.Winner >= 0 && <Summary r={r} />}
        {ludo && (
          <div className="quick">
            {reactions.map((v) => (
              <button
                key={v}
                disabled={!r.Online[me]}
                onClick={() => send("react", 0, v)}
              >
                {v}
              </button>
            ))}
          </div>
        )}
        <div id="proposal" aria-live="polite">
          {r.Proposal && (
            <>
              <span>
                {r.From === me ? "Suggested" : "Switch to"}{" "}
                {games[r.Proposal].title}?
              </span>
              {r.From !== me && (
                <button
                  id="accept"
                  disabled={!online}
                  onClick={() =>
                    send("accept", 0, "", r.Proposal, undefined, r.ProposalID)
                  }
                >
                  Accept
                </button>
              )}
              <button
                id="decline"
                onClick={() =>
                  send("decline", 0, "", r.Proposal, undefined, r.ProposalID)
                }
              >
                {r.From === me ? "Cancel" : "Decline"}
              </button>
            </>
          )}
        </div>
        {!ludo && (
          <div className="roomactions">
            <button id="switch" onClick={() => show("switch")}>
              {icon("games")}Switch
            </button>
            <button id="shuffle" onClick={() => show("suggest", randomGame(g))}>
              {icon("random")}Random
            </button>
            <button id="stats" onClick={() => show("stats")}>
              {icon("stats")}Stats
            </button>
          </div>
        )}
      </main>
      <Chat
        r={r}
        turn={playingLudo && mine && !busy ? "Your turn" : undefined}
      />
    </>
  );
}
