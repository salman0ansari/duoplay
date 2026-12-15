import { useState } from "react";
import { useSession, show } from "../../stores/session";
import { usePreferences } from "../../stores/preferences";
import { fullscreen } from "../../hooks/useExperience";
import { push, addToHome } from "../../services/install";
import { send } from "../../services/session";
import { faces } from "../../games/ludo/Controls";
import css from "./Settings.module.css";
export function Settings() {
  const r = useSession((s) => s.room),
    p = usePreferences(),
    save = usePreferences.setState;
  const [haptics, toggle] = useState(localStorage.haptics !== "off");
  return (
    <>
      <h2>Settings</h2>
      <div className={css.settings}>
        <div>
          {(["dark", "light", "system"] as const).map((t) => (
            <button
              key={t}
              aria-pressed={t === p.theme}
              onClick={() => save({ theme: t })}
            >
              {t}
            </button>
          ))}
        </div>
        <div>
          {["#c6abff", "#ff95b1", "#6ee7cd", "#ffc765"].map((v, i) => (
            <button
              key={v}
              aria-label={["Lavender", "Rose", "Mint", "Honey"][i]}
              style={{ background: v, color: "#221839" }}
              onClick={() => save({ accent: v })}
            >
              {v === p.accent ? "✓" : " "}
            </button>
          ))}
        </div>
        <button
          aria-pressed={p.music}
          onClick={() => save({ music: !p.music })}
        >
          Game music · {p.music ? "On" : "Off"}
        </button>
        <button
          aria-pressed={p.particles}
          onClick={() => save({ particles: !p.particles })}
        >
          Celebrations · {p.particles ? "On" : "Off"}
        </button>
        <button
          aria-pressed={haptics}
          onClick={() => {
            localStorage.haptics = haptics ? "off" : "on";
            toggle(!haptics);
          }}
        >
          Haptics · {haptics ? "On" : "Off"}
        </button>
        <button
          onClick={() => {
            show();
            fullscreen();
          }}
        >
          Toggle fullscreen
        </button>
        <button
          onClick={() => {
            show();
            addToHome();
          }}
        >
          Install DuoPlay
        </button>
        {r && (
          <>
            <small>
              Notify this device about messages while you are offline
            </small>
            <div>
              {[true, false].map((v) => (
                <button
                  key={String(v)}
                  onClick={() => {
                    show();
                    push(v);
                  }}
                >
                  {v ? "Enable alerts" : "Disable alerts"}
                </button>
              ))}
            </div>
            <div>
              <button onClick={() => show("switch")}>Switch games</button>
              <button onClick={() => show("stats")}>Head to head</button>
            </div>
          </>
        )}
        {r?.Game === "ludo" && (
          <>
            <small>Avatar</small>
            <div>
              {faces.map((f, i) => (
                <button
                  key={i}
                  aria-pressed={r.Avatars[r.You] === i}
                  onClick={() => send("avatar", i)}
                >
                  {f || "Initial"}
                </button>
              ))}
            </div>
            {r.You === 0 && !r.History.length && !r.Die && (
              <div>
                {[-1, 15, 30, 60].map((n) => (
                  <button
                    key={n}
                    aria-pressed={(r.TimerSeconds || 30) === n}
                    onClick={() => send("timer", n)}
                  >
                    {n === -1 ? "No clock" : n + "s"}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
