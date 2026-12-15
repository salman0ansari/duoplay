import { delta, snapshot } from "../types/protocol";
import { control, decode } from "./wire";
import { nonce, rooms } from "../utils/history";
import { chime, buzz } from "../engine/audio/sound";
import { entry, show, toast, update, useSession } from "../stores/session";
import type { Send } from "../games/types";
type Hello = { Code: string; Name: string; Game?: string; CreateID?: string };
let socket: WebSocket | undefined, retry: number, typingTimer: number;
localStorage.keyID ||= nonce();
function apply(data: unknown, hello: Hello) {
  const room = useSession.getState().room;
  if (data && typeof data === "object" && "Code" in data) {
    const r = snapshot.parse(data);
    if (r.SaveError) toast("Could not save this room");
    if (room && room.Round !== r.Round) show();
    if (room && room.Rev !== r.Rev && r.Game !== "ludo") {
      chime(r.Winner >= 0 ? 920 : r.Turn === r.You ? 630 : 370);
      buzz(
        r.Winner === r.You
          ? [35, 55, 65]
          : r.Turn === r.You
            ? [18, 35, 18]
            : 15,
      );
    }
    if (!room || room.Game !== r.Game || room.Names.join() !== r.Names.join()) {
      localStorage.duoRooms = JSON.stringify(
        [
          {
            code: r.Code,
            game: r.Game,
            names: r.Names.filter(Boolean).join(" & "),
          },
          ...rooms().filter((x) => x.code !== r.Code),
        ].slice(0, 24),
      );
      localStorage["seat" + r.Code] = r.Names[r.You];
      history.replaceState({}, "", "/#" + r.Code);
    }
    hello.Code = r.Code;
    delete hello.CreateID;
    update({ room: r, prev: room, connecting: false });
    return;
  }
  const e = delta.parse(data);
  if (e.Error) {
    if (e.Error.includes("expired"))
      localStorage.duoRooms = JSON.stringify(
        rooms().filter((x) => x.code !== hello.Code),
      );
    socket?.close();
    socket = undefined;
    history.replaceState({}, "", "/");
    update({}, true);
    toast(e.Error);
    return;
  }
  if (e.SaveError) toast("Could not save this room");
  if (!room) return;
  const patch = (fields: Partial<typeof room>) =>
    update({ room: { ...room, ...fields } });
  if (e.Frame && room.Round === e.Round)
    patch({ Live: e.Frame, Points: e.Points ?? room.Points });
  else if (e.Ice) patch({ Rink: e.Ice });
  else if (e.Signal && room.Round === e.Round && room.Step === e.Step)
    window.dispatchEvent(new CustomEvent("duo-signal", { detail: e.Signal }));
  else if (e.Stroke) patch({ Ink: [...room.Ink, e.Stroke] });
  else if (e.Guess) patch({ LastGuess: e.Guess, Rev: e.Rev ?? room.Rev });
  else if (e.Message) patch({ Chat: [...room.Chat, e.Message].slice(-100) });
  else if (e.Receipt)
    patch({
      Chat: e.Update
        ? room.Chat.map((m) => (m.ID === e.Update?.ID ? e.Update : m))
        : room.Chat,
      Seen: e.Seen ?? room.Seen,
      Delivered: e.Delivered ?? room.Delivered,
    });
  else if (e.Reaction)
    update({ reaction: { text: e.Reaction.Text, id: Date.now() } });
  else if (e.Typing !== undefined) {
    update({ typing: e.Typing });
    clearTimeout(typingTimer);
    typingTimer = window.setTimeout(() => update({ typing: false }), 4000);
  } else if (e.Subscribed !== undefined)
    toast(
      e.Subscribed
        ? "Notification settings saved"
        : "Unable to save notification settings",
    );
  else if (e.Ack) {
    if (e.Accepted) update({ ack: e.Ack });
    else toast("Not submitted. Please try again.");
  }
}
export function connect(hello: Hello, suggest?: string) {
  clearTimeout(retry);
  socket?.close();
  show();
  if (!useSession.getState().room) update({ connecting: true });
  const ws = (socket = new WebSocket(
    (location.protocol === "https:" ? "wss" : "ws") +
      "://" +
      location.host +
      "/live",
    typeof DecompressionStream === "function" ? ["duo.v1"] : [],
  ));
  ws.binaryType = "arraybuffer";
  let watchdog: number;
  function disconnect() {
    clearTimeout(watchdog);
    if (socket !== ws) return;
    socket = undefined;
    ws.close();
    const r = useSession.getState().room;
    if (r)
      update({
        room: { ...r, Online: r.Online.map((v, i) => i !== r.You && v) },
      });
    retry = window.setTimeout(() => connect(hello, suggest), 1200);
  }
  function watch() {
    clearTimeout(watchdog);
    watchdog = window.setTimeout(disconnect, 35000);
  }
  watch();
  ws.onopen = () =>
    ws.send(
      JSON.stringify({
        ...hello,
        SupportsTyping: true,
        ChatUpdates: true,
        Key: localStorage.keyID,
      }),
    );
  let queue = Promise.resolve();
  ws.onmessage = ({ data }) => {
    if (socket !== ws) return;
    watch();
    if (data === "pong") return;
    queue = queue
      .then(async () => {
        const event = await decode(data);
        if (socket !== ws) return;
        apply(event, hello);
        const r = useSession.getState().room;
        if (suggest && r) {
          if (r.Game !== suggest && r.PairVotes.every(Boolean) && !r.Proposal)
            send("switch", 0, "", suggest);
          suggest = undefined;
        }
      })
      .catch((error) => {
        console.error(error);
        toast("Could not read room update");
        disconnect();
      });
  };
  ws.onclose = disconnect;
}
setInterval(() => {
  if (socket?.readyState === WebSocket.OPEN) socket.send('{"Action":"ping"}');
}, 15000);
export const send: Send = (
  Action,
  Piece = 0,
  Text = "",
  Game = "",
  Stroke,
  ProposalID,
) => {
  const r = useSession.getState().room;
  if (!r || !r.Online[r.You] || socket?.readyState !== WebSocket.OPEN) {
    toast("Reconnecting…");
    return false;
  }
  if (socket.protocol === "duo.v1" && ["control", "skate"].includes(Action))
    socket.send(control(Action, r.Round, Piece, Stroke?.XY));
  else
    socket.send(
      JSON.stringify({
        Action,
        Piece,
        MessageID: Piece,
        Typing: Boolean(Piece),
        Text,
        Game,
        Stroke,
        ProposalID,
        Rev: r.Rev,
        Step: r.Step,
        Round: r.Round,
        RequestID: ["answer", "guess"].includes(Action) ? nonce() : undefined,
      }),
    );
  return true;
};
export function initialize() {
  const Code = location.hash.slice(1).toUpperCase();
  if (Code) {
    const Name = localStorage["seat" + Code];
    if (Name) connect({ Code, Name });
    else entry(undefined, Code);
  }
  window.addEventListener("hashchange", () => location.reload());
}
export async function invite() {
  try {
    await navigator.clipboard.writeText(location.href);
    toast("Invite link copied");
  } catch {
    show("invite");
  }
}
