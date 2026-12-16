import { useLayoutEffect, useRef } from "react";
import { icon } from "../../components/ui/icons";
import { send } from "../../services/session";
import type { Room, Message } from "../../types/protocol";

const clock = new Intl.DateTimeFormat([], {
  hour: "2-digit",
  minute: "2-digit",
});

export function MessageList({
  r,
  open,
  respond,
  atEnd,
  onEndChange,
  unread,
}: {
  r: Room;
  open: boolean;
  respond: (message: Message) => void;
  atEnd: boolean;
  onEndChange: (value: boolean) => void;
  unread: number;
}) {
  const log = useRef<HTMLDivElement>(null);
  const start = useRef({ x: 0, y: 0 });
  const last = r.Chat.at(-1);
  const me = r.You,
    other = 1 - me;
  function latest() {
    const el = log.current!;
    el.scrollTop = el.scrollHeight;
    onEndChange(true);
  }
  useLayoutEffect(() => {
    if (!open) return;
    const el = log.current!;
    const observer = new ResizeObserver(() => {
      if (atEnd) el.scrollTop = el.scrollHeight;
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [open, atEnd]);
  useLayoutEffect(() => {
    if (open && (atEnd || last?.Player === me)) latest();
  }, [open, last?.ID]);
  return (
    <div className="chatHistory">
      <div
        id="log"
        role="log"
        aria-label="Messages"
        ref={log}
        onScroll={(e) => {
          const el = e.currentTarget;
          if (open)
            onEndChange(el.scrollHeight - el.clientHeight - el.scrollTop < 16);
        }}
      >
        {r.Chat.map((m) => {
          const mine = m.Player === me;
          const status =
            r.Seen[other] >= m.ID
              ? "Seen"
              : r.Delivered[other] >= m.ID
                ? "Delivered"
                : "Sent";
          const heart = m.Hearts.some(Boolean);
          return (
            <div
              key={m.ID}
              id={"msg" + m.ID}
              className={mine ? "mine" : "theirs"}
              onDoubleClick={(e) => {
                if (!(e.target as Element).closest("button"))
                  send("heart", m.ID);
              }}
              onTouchStart={(e) => {
                const t = e.touches[0];
                start.current = { x: t.clientX, y: t.clientY };
              }}
              onTouchEnd={(e) => {
                const t = e.changedTouches[0];
                if (
                  t.clientX - start.current.x > 55 &&
                  Math.abs(t.clientY - start.current.y) < 32
                )
                  respond(m);
              }}
            >
              {m.Reply && (
                <button
                  type="button"
                  className="quote"
                  onClick={() =>
                    document
                      .getElementById("msg" + m.Reply?.ID)
                      ?.scrollIntoView({ block: "center" })
                  }
                >
                  <strong>{r.Names[m.Reply.Player]}</strong>
                  <span>{m.Reply.Text}</span>
                </button>
              )}
              <span className="messageText">{m.Text}</span>
              <span className="messageStatus">
                <button
                  aria-label="Heart"
                  aria-pressed={m.Hearts[me]}
                  className={heart ? "hearted" : ""}
                  onClick={() => send("heart", m.ID)}
                >
                  {icon("heart")}
                </button>
                {clock.format(m.SentAt)}
                {mine && (
                  <span className="tick" aria-label={status}>
                    {status === "Sent" ? "✓" : "✓✓"}
                  </span>
                )}
              </span>
              <button
                className="replyAction"
                aria-label="Reply"
                onClick={() => respond(m)}
              >
                {icon("reply")}
              </button>
            </div>
          );
        })}
      </div>
      {!atEnd && (
        <button
          className="jumpLatest"
          aria-label="Jump to latest"
          onClick={latest}
        >
          {unread > 0 && unread}
          {icon("down")}
        </button>
      )}
    </div>
  );
}
