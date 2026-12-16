import { useRef, useEffect, useLayoutEffect, useState } from "react";
import { send } from "../../services/session";
import { icon } from "../../components/ui/icons";
import { useSession } from "../../stores/session";
import type { Room, Message } from "../../types/protocol";
import { useChatSheet } from "./useChatSheet";
import { MessageList } from "./MessageList";
import "./chat.css";

export const reactions = ["❤️", "😂", "🔥", "👏", "😮", "😘"];

function Pairing({ r, done }: { r: Room; done: () => void }) {
  const me = r.You,
    other = 1 - me;
  const requested = r.PairVotes[me];
  return (
    <button
      className="pair"
      onClick={() => {
        done();
        if (
          confirm(
            requested
              ? "Remove pairing or cancel request? Your chat stays available."
              : "Pair with " +
                  r.Names[other] +
                  " to reopen this room from the lobby?",
          )
        )
          send(requested ? "unpair" : "pair");
      }}
    >
      {icon("people")}
      {r.PairVotes.every(Boolean)
        ? "Unpair"
        : requested
          ? "Cancel pairing request"
          : r.PairVotes[other]
            ? "Accept pairing"
            : "Pair up"}
    </button>
  );
}

export function Chat({ r, turn }: { r: Room; turn?: string }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [reply, quote] = useState<Message>();
  const [preview, peek] = useState(false);
  const [atEnd, setAtEnd] = useState(true);
  const [menu, setMenu] = useState<"reactions" | "pairing" | null>(null);
  const typing = useSession((s) => s.typing),
    reaction = useSession((s) => s.reaction);
  const backdropPress = useRef(false);
  const input = useRef<HTMLTextAreaElement>(null),
    idle = useRef(0);
  const { dialog, sheet, expanded, expand, handle } = useChatSheet(open, close);
  const me = r.You,
    other = 1 - me,
    partner = r.Names[other];
  const incoming = r.Chat.filter((m) => m.Player === other);
  const latest = incoming.at(-1),
    id = latest?.ID ?? 0;
  const unread = incoming.filter((m) => m.ID > r.Seen[me]).length;

  useEffect(() => {
    function receipt() {
      if (!id || !r.Online[me]) return;
      if (open && atEnd && !document.hidden && unread) send("seen", id);
      else if (id > r.Delivered[me]) send("delivered", id);
    }
    receipt();
    document.addEventListener("visibilitychange", receipt);
    return () => document.removeEventListener("visibilitychange", receipt);
  }, [open, atEnd, id, me, unread, r.Online[me], r.Delivered[me]]);
  useEffect(() => {
    if (!id) return;
    peek(true);
    const timer = setTimeout(() => peek(false), 3600);
    return () => clearTimeout(timer);
  }, [id]);
  useEffect(() => () => clearTimeout(idle.current), []);
  useLayoutEffect(() => {
    if (!open) return;
    const el = input.current!;
    el.style.height = "auto";
    el.style.height = el.scrollHeight + "px";
  }, [open, text]);
  function stopTyping() {
    clearTimeout(idle.current);
    if (r.Online[me]) send("typing", 0);
  }
  function close() {
    stopTyping();
    setMenu(null);
    setOpen(false);
    expand(false);
    setAtEnd(true);
  }
  function respond(m: Message) {
    setMenu(null);
    quote(m);
    input.current?.focus({ preventScroll: true });
  }
  return (
    <>
      <button
        id="bubble"
        data-count={unread}
        aria-label="Chat"
        aria-expanded={open}
        className={(unread ? "unread " : "") + (typing ? "typing" : "")}
        onClick={() => setOpen(true)}
      >
        {icon("chat")}
      </button>
      {preview && unread > 0 && !open && (
        <button id="chatPreview" onClick={() => setOpen(true)}>
          <strong>{partner}</strong>
          <span>{latest?.Text}</span>
        </button>
      )}
      {reaction && (
        <span key={reaction.id} className="reaction">
          {reaction.text}
        </span>
      )}
      <dialog
        ref={dialog}
        id="chatLayer"
        aria-label="Room chat"
        onCancel={close}
        onPointerDown={(e) => {
          backdropPress.current = e.target === e.currentTarget;
        }}
        onClick={(e) => {
          if (backdropPress.current && e.target === e.currentTarget) close();
          else if (!(e.target as Element).closest("[data-menu]")) setMenu(null);
        }}
      >
        <div id="chat" ref={sheet} className={expanded ? "expanded" : ""}>
          <div className="chatHead">
            <button
              className="sheetHandle"
              aria-label={expanded ? "Collapse chat" : "Expand chat"}
              aria-expanded={expanded}
              {...handle}
            />
            <div className="chatBar">
              <span className={"chatAvatar p" + other}>
                {Array.from(partner)[0]?.toUpperCase() || "?"}
              </span>
              <div className="chatName">
                <strong>{partner || "Room chat"}</strong>
                <small id="typing" aria-live="polite">
                  {typing
                    ? "Typing…"
                    : r.Online[other]
                      ? "Online"
                      : partner
                        ? "Offline"
                        : "Waiting for partner"}
                </small>
              </div>
              {turn && (
                <button className="chatTurn" onClick={close}>
                  {turn}
                  {icon("arrow")}
                </button>
              )}
              {partner && (
                <div data-menu="">
                  <button
                    aria-label="Chat options"
                    className="chatIcon"
                    aria-expanded={menu === "pairing"}
                    onClick={() =>
                      setMenu(menu === "pairing" ? null : "pairing")
                    }
                  >
                    {icon("more")}
                  </button>
                  {menu === "pairing" && (
                    <Pairing r={r} done={() => setMenu(null)} />
                  )}
                </div>
              )}
              <button
                id="closeChat"
                className="chatIcon"
                aria-label="Close chat"
                onClick={close}
              >
                {icon("close")}
              </button>
            </div>
          </div>
          <MessageList
            r={r}
            open={open}
            respond={respond}
            atEnd={atEnd}
            onEndChange={setAtEnd}
            unread={unread}
          />
          <div className="chatFooter">
            {reply && (
              <div id="reply">
                <div className="quote">
                  <strong>{r.Names[reply.Player]}</strong>
                  <span>{reply.Text}</span>
                </div>
                <button
                  className="chatIcon"
                  aria-label="Cancel reply"
                  onClick={() => quote(undefined)}
                >
                  {icon("close")}
                </button>
              </div>
            )}
            {menu === "reactions" && (
              <div className="quick" data-menu="">
                {reactions.map((v) => (
                  <button
                    key={v}
                    onClick={() => {
                      send("react", 0, v);
                      setMenu(null);
                    }}
                  >
                    {v}
                  </button>
                ))}
              </div>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (text.trim() && send("chat", reply?.ID, text)) {
                  setText("");
                  quote(undefined);
                  stopTyping();
                  input.current?.focus({ preventScroll: true });
                }
              }}
            >
              <div className="writeMessage">
                <button
                  type="button"
                  className="chatIcon"
                  data-menu=""
                  aria-label="Quick reactions"
                  aria-expanded={menu === "reactions"}
                  onClick={() =>
                    setMenu(menu === "reactions" ? null : "reactions")
                  }
                >
                  {icon("smile")}
                </button>
                <textarea
                  ref={input}
                  rows={1}
                  value={text}
                  placeholder="Message…"
                  aria-label="Message"
                  maxLength={300}
                  onKeyDown={(e) => {
                    if (
                      e.key === "Enter" &&
                      !e.shiftKey &&
                      !e.nativeEvent.isComposing &&
                      matchMedia("(pointer: fine)").matches
                    ) {
                      e.preventDefault();
                      e.currentTarget.form?.requestSubmit();
                    }
                  }}
                  onChange={(e) => {
                    setText(e.target.value);
                    clearTimeout(idle.current);
                    send("typing", +!!e.target.value);
                    idle.current = window.setTimeout(
                      () => send("typing", 0),
                      2000,
                    );
                  }}
                />
              </div>
              <button
                type="submit"
                className="sendMessage"
                aria-label="Send"
                disabled={!text.trim() || !r.Online[me]}
                onMouseDown={(e) => e.preventDefault()}
              >
                {icon("up")}
              </button>
            </form>
          </div>
        </div>
      </dialog>
    </>
  );
}
