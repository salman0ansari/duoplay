import { useRef, Fragment } from "react";
import { renderBoard } from "./ClassicBoard";
import { progress } from "../../games/catalog";
import { useSession } from "../../stores/session";
import * as api from "../../services/session";

function ClassicBoard({ r }: { r: State }) {
  const { prev, changed } = useSession();
  const panel = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const focused =
      document.activeElement?.matches(".answer input") &&
      prev?.Round === r.Round &&
      prev.Step === r.Step;
    field.current!.innerHTML = '<div id="board"></div>';
    panel.current!.replaceChildren();
    renderBoard(r, prev, changed, focused, api);
  }, [r, prev, changed]);
  return (
    <>
      <div className="playfield" ref={field} />
      <div className="panel flex" aria-live="polite" ref={panel} />
    </>
  );
}
const symbol = (id: string) => (
  <span
    style={{ display: "contents" }}
    dangerouslySetInnerHTML={{ __html: api.icon(id) }}
  />
);
import { Suspense, useLayoutEffect } from "react";
import {
  attachChat,
  invite,
  send,
  switcher,
  stats,
  games,
  modal,
} from "../../services/session";
import { views, extra } from "../../games/registry";
import type { Room as State, Meta, Send } from "../../games/types";
const catalog: Record<string, Meta> = games;
const submit = send as Send;
export default function Room({ r }: { r: State }) {
  const View = views[r.Game],
    me = r.You,
    mine = me === r.Turn,
    online = r.Online.every(Boolean),
    active = online && r.Winner < 0;
  useLayoutEffect(() => {
    attachChat(r);
  }, [r.Chat, r.Online, r.Names, r.PairVotes]);
  const cooperative = ["city", "jigsaw", "mystery"].includes(r.Game);
  const turnBased = View
    ? ["golf", "city", "mystery", "color"].includes(r.Game)
    : !["mind", "emoji", "rps", "escape", "hockey"].includes(r.Game);
  const description =
    r.Winner >= 0
      ? cooperative
        ? r.Note
        : r.Winner === 2
          ? "It’s a draw!"
          : r.Winner === me
            ? "You won!"
            : "Partner won!"
      : !r.Names[1]
        ? "Room code · " + r.Code
        : !online
          ? "Waiting for reconnection"
          : turnBased
            ? mine
              ? "Your turn"
              : "Partner’s turn"
            : r.Live && !r.Locked.every(Boolean)
              ? "Both players tap Ready"
              : extra[r.Game]?.title;
  return (
    <main className="room">
      <div className="roomtitle flex">
        <a className="back" href="/" aria-label="Lobby">
          {symbol("back")}
        </a>
        <h2>{catalog[r.Game].title}</h2>
        <button id="invite" onClick={invite} aria-label="Copy invite">
          {symbol("link")}
        </button>
      </div>
      <div className="players flex">
        {r.Names.map((n, i) => (
          <Fragment key={i}>
            {i === 1 && <span>{r.Score.join(" : ")}</span>}
            <div
              className={
                "player p" + i + (turnBased && i === r.Turn ? " active" : "")
              }
            >
              <b />
              <div>
                <strong>
                  {n ? n + (i === me ? " (you)" : "") : "Waiting…"}
                </strong>
                <small>
                  {!n
                    ? "Open seat"
                    : !r.Online[i]
                      ? "Offline"
                      : !View
                        ? progress(r, i)
                        : r.Game === "color"
                          ? r.Cards.Count[i] + " cards"
                          : cooperative
                            ? "Together"
                            : r.Points[i] +
                              (r.Game === "racing" ? " m" : " pts")}
                </small>
              </div>
            </div>
          </Fragment>
        ))}
      </div>
      {View ? (
        <>
          <div className="playfield">
            <div id="board" className={"duoGame " + r.Game}>
              <Suspense fallback={<p>Loading game…</p>}>
                <View r={r} send={submit} mine={mine} active={active} />
              </Suspense>
            </div>
          </div>
          <div className="panel flex">
            <div>
              <strong>{description}</strong>
              <small>
                {!r.Names[1]
                  ? "Share the code with your partner"
                  : r.Winner >= 0 && r.Again[1 - me]
                    ? "Rematch requested"
                    : r.Note || catalog[r.Game].rules}
              </small>
            </div>
            {!r.Names[1] ? (
              <button className="primary" onClick={invite}>
                Copy invite
              </button>
            ) : online && r.Winner >= 0 ? (
              <button
                className="primary"
                disabled={r.Again[me]}
                onClick={() => submit("again")}
              >
                {r.Again[me] ? "Waiting…" : "Rematch"}
              </button>
            ) : active && r.Live && !r.Locked[me] ? (
              <button className="primary" onClick={() => submit("ready")}>
                Ready
              </button>
            ) : null}
          </div>
        </>
      ) : (
        <ClassicBoard r={r} />
      )}
      <div id="proposal">
        {r.Proposal && (
          <>
            <span>Switch to {catalog[r.Proposal].title}?</span>
            {r.From !== me && (
              <button
                id="accept"
                disabled={!online}
                onClick={() =>
                  submit("accept", 0, "", r.Proposal, undefined, r.ProposalID)
                }
              >
                Accept
              </button>
            )}
            <button
              id="decline"
              onClick={() =>
                submit("decline", 0, "", r.Proposal, undefined, r.ProposalID)
              }
            >
              {r.From === me ? "Cancel" : "Decline"}
            </button>
          </>
        )}
      </div>
      <div className="roomactions">
        <button
          id="switch"
          onClick={() => switcher(r, games, modal, send, false)}
        >
          {symbol("games")}Switch
        </button>
        <button
          id="shuffle"
          onClick={() => switcher(r, games, modal, send, true)}
        >
          {symbol("random")}Random
        </button>
        <button id="stats" onClick={() => stats(r, games, modal)}>
          {symbol("stats")}Stats
        </button>
      </div>
    </main>
  );
}
