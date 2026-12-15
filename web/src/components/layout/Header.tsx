import { icon } from "../ui/icons";
import { show, useSession } from "../../stores/session";
import { mute } from "../../engine/audio/sound";
import { useState } from "react";
export function Header() {
  const inRoom = useSession((s) => !!s.room);
  const [muted, set] = useState(localStorage.mute === "1");
  return (
    <header>
      <a href="/">
        <img src="assets/logo.svg" width="41" alt="" />
        DuoPlay
      </a>
      <nav>
        <button
          id="sound"
          aria-label="Toggle sound"
          onClick={() => {
            mute(!muted);
            set(!muted);
          }}
        >
          {icon(muted ? "mute" : "sound")}
        </button>
        <button id="help" aria-label="How to play" onClick={() => show("help")}>
          {icon("help")}
        </button>
        {!inRoom && (
          <button aria-label="Settings" onClick={() => show("settings")}>
            ⚙
          </button>
        )}
      </nav>
    </header>
  );
}
