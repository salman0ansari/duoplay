import { games } from "../../games/library";
import { useSession, show } from "../../stores/session";
import { send, connect } from "../../services/session";
import { nonce } from "../../utils/history";
import { Picker } from "../../components/shared/Picker";
import { Sheet } from "../../components/ui/Sheet";
import { Stats } from "../statistics/Stats";
import { Settings } from "./Settings";
export function Sheets() {
  const { room: r, sheet, choice, code } = useSession();
  if (!sheet) return null;
  return (
    <Sheet key={sheet} close={() => show()}>
      {sheet === "settings" && <Settings />}
      {sheet === "entry" && (
        <>
          <h2>{choice ? games[choice].title : "Join a room"}</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget),
                Name = String(data.get("nick")).trim();
              if (!Name) return;
              localStorage.nick = Name;
              connect({
                Name,
                Code: choice
                  ? ""
                  : String(data.get("code")).trim().toUpperCase(),
                Game: choice,
                CreateID: choice ? nonce() : undefined,
              });
            }}
          >
            <label>
              Your name
              <input
                name="nick"
                defaultValue={localStorage.nick || ""}
                maxLength={18}
                autoComplete="nickname"
                required
                placeholder="Enter your name"
              />
            </label>
            {!choice && (
              <label>
                Room code
                <input
                  name="code"
                  defaultValue={code}
                  minLength={8}
                  maxLength={8}
                  required
                  autoCapitalize="characters"
                  placeholder="8 characters"
                />
              </label>
            )}
            <button className="primary">
              {choice ? "Create room" : "Join room"} →
            </button>
          </form>
        </>
      )}
      {sheet === "invite" && (
        <>
          <h2>Invite link</h2>
          <input
            value={location.href}
            readOnly
            onFocus={(e) => e.target.select()}
          />
        </>
      )}
      {sheet === "help" && (
        <>
          <h2>How to play</h2>
          {r && (
            <button className="primary" onClick={() => show("settings")}>
              Settings
            </button>
          )}
          {!r && (
            <p>
              Pick a game and share the room link or code. Switch games in the
              same room with your partner.
            </p>
          )}
          {Object.entries(games)
            .filter(([id]) => !r || r.Game === id)
            .map(([id, g]) => (
              <p key={id}>
                <strong>{g.title}</strong>
                <br />
                {g.rules}
              </p>
            ))}
        </>
      )}
      {r && sheet === "switch" && (
        <>
          <h2>Switch games</h2>
          <Picker ignore={r.Game} pick={(id) => show("suggest", id)} />
        </>
      )}
      {r && choice && sheet === "suggest" && (
        <>
          <h2>{games[choice].title}</h2>
          <p>
            Switching ends the current game without recording an unfinished
            result. Your room link stays the same.
          </p>
          <button
            className="primary"
            id="suggest"
            onClick={() => {
              send("switch", 0, "", choice);
              show();
            }}
          >
            {r.Names[1] ? "Suggest game" : "Switch game"}
          </button>
        </>
      )}
      {r && sheet === "stats" && <Stats r={r} />}
    </Sheet>
  );
}
