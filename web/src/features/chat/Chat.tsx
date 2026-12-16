import { useRef, useEffect, useState } from "react";
import { send } from "../../services/session";
import { icon } from "../../components/ui/icons";
import { useSession } from "../../stores/session";
import type { Room, Message } from "../../types/protocol";
export const reactions = ["❤️", "😂", "🔥", "👏", "😮", "😘"];
export function Chat({ r }: { r: Room }) {
  const [open, setOpen] = useState(false),
    [text, set] = useState(""),
    [reply, quote] = useState<Message>(),
    [preview, peek] = useState(false);
  const typing = useSession((s) => s.typing),
    reaction = useSession((s) => s.reaction);
  const dialog = useRef<HTMLDialogElement>(null),
    log = useRef<HTMLDivElement>(null),
    input = useRef<HTMLInputElement>(null),
    idle = useRef(0),
    start = useRef(0),
    top = useRef(0);
  const me = r.You,
    other = 1 - me,
    paired = r.PairVotes.every(Boolean),
    latest = r.Chat.filter((m) => m.Player === other).at(-1),
    id = latest?.ID ?? 0;
  const unread = id > r.Seen[me];
  useEffect(() => {
    function receipt() {
      if (!id || !r.Online[me]) return;
      if (open && !document.hidden && unread) send("seen", id);
      else if (id > r.Delivered[me]) send("delivered", id);
    }
    receipt();
    document.addEventListener("visibilitychange", receipt);
    return () => document.removeEventListener("visibilitychange", receipt);
  }, [open, id, me, unread, r.Online[me], r.Delivered[me]]);
  useEffect(() => {
    if (!id) return;
    peek(true);
    const t = setTimeout(() => peek(false), 3600);
    return () => clearTimeout(t);
  }, [id]);
  useEffect(() => {
    if (open) {
      dialog.current?.showModal();
      input.current?.focus();
      if (log.current) log.current.scrollTop = log.current.scrollHeight;
    } else dialog.current?.close();
  }, [open, r.Chat.at(-1)?.ID]);
  function close() {
    setOpen(false);
    send("typing", 0);
  }
  function respond(m: Message) {
    quote(m);
    input.current?.focus();
  }
  return (
    <>
      <button
        id="bubble"
        data-count={
          r.Chat.filter((m) => m.Player === other && m.ID > r.Seen[me]).length
        }
        aria-label="Chat"
        aria-expanded={open}
        className={(unread ? "unread " : "") + (typing ? "typing" : "")}
        onClick={() => setOpen(true)}
      >
        {icon("chat")}
      </button>
      {preview && unread && !open && (
        <div id="chatPreview" onClick={() => setOpen(true)}>
          <strong>{r.Names[other]}</strong>
          <span>{latest?.Text}</span>
        </div>
      )}
      {reaction && (
        <span key={reaction.id} className="reaction">
          {reaction.text}
        </span>
      )}
      <dialog
        ref={dialog}
        id="chatLayer"
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
        aria-label="Room chat"
        onCancel={close}
      >
        <div id="chat">
          <div
            className="flex"
            onTouchStart={(e) => (top.current = e.touches[0].clientY)}
            onTouchEnd={(e) => {
              if (e.changedTouches[0].clientY - top.current > 55) close();
            }}
          >
            <strong>Room chat</strong>
            {r.Names[1] && (
              <button
                className="pair"
                onClick={() => {
                  if (
                    confirm(
                      (r.PairVotes[me]
                        ? "Remove pairing or cancel request?"
                        : "Pair with " +
                          r.Names[other] +
                          " to reopen this room from the lobby?") +
                        " Your chat stays available.",
                    )
                  )
                    send(r.PairVotes[me] ? "unpair" : "pair");
                }}
              >
                {paired
                  ? "Paired · Manage"
                  : r.PairVotes[me]
                    ? "Pairing requested"
                    : r.PairVotes[other]
                      ? "Accept pairing"
                      : "Pair up"}
              </button>
            )}
            <button id="closeChat" aria-label="Close chat" onClick={close}>
              ×
            </button>
          </div>
          <div id="log" ref={log} role="log">
            {r.Chat.map((m) => (
              <div
                key={m.ID}
                id={"msg" + m.ID}
                className={m.Player === me ? "mine" : "theirs"}
                onDoubleClick={() => send("heart", m.ID)}
                onTouchStart={(e) => (start.current = e.touches[0].clientX)}
                onTouchEnd={(e) => {
                  if (
                    Math.abs(e.changedTouches[0].clientX - start.current) > 65
                  )
                    respond(m);
                }}
              >
                {m.Reply && (
                  <div
                    className="quote"
                    onClick={() =>
                      document
                        .getElementById("msg" + m.Reply?.ID)
                        ?.scrollIntoView({ block: "center" })
                    }
                  >
                    {r.Names[m.Reply.Player]} · {m.Reply.Text}
                  </div>
                )}
                {m.Text}
                <div className="messageStatus">
                  <button
                    aria-label="Heart"
                    onClick={() => send("heart", m.ID)}
                  >
                    {m.Hearts.some(Boolean) ? "♥" : "♡"}
                  </button>
                  {new Date(m.SentAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                  {m.Player === me && (
                    <span
                      className="tick"
                      aria-label={
                        r.Seen[other] >= m.ID
                          ? "Seen"
                          : r.Delivered[other] >= m.ID
                            ? "Delivered"
                            : "Sent"
                      }
                      style={{
                        color: r.Seen[other] >= m.ID ? "#116dbe" : undefined,
                      }}
                    >
                      {r.Seen[other] >= m.ID
                        ? "✓✓"
                        : r.Delivered[other] >= m.ID
                          ? "✓✓"
                          : "✓"}
                    </span>
                  )}
                </div>
                <button
                  className="replyAction"
                  aria-label="Reply"
                  onClick={() => respond(m)}
                >
                  ↩
                </button>
              </div>
            ))}
          </div>
          <div id="typing">{typing ? r.Names[other] + " is typing…" : ""}</div>
          {reply && (
            <div id="reply">
              <div className="quote">{reply.Text}</div>
              <button onClick={() => quote(undefined)}>×</button>
            </div>
          )}
          <div className="quick">
            {reactions.map((v) => (
              <button key={v} onClick={() => send("react", 0, v)}>
                {v}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (text.trim() && send("chat", reply?.ID, text)) {
                set("");
                quote(undefined);
                send("typing", 0);
              }
            }}
          >
            <input
              ref={input}
              value={text}
              onChange={(e) => {
                set(e.target.value);
                send("typing", +!!e.target.value);
                clearTimeout(idle.current);
                idle.current = window.setTimeout(() => send("typing", 0), 2000);
              }}
              maxLength={300}
              placeholder="Message…"
              aria-label="Message"
            />
            <button className="primary" aria-label="Send">
              {icon("arrow")}
            </button>
          </form>
        </div>
      </dialog>
    </>
  );
}
