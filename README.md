<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/header-dark.png">
    <img alt="DuoPlay" src="assets/brand/header-light.png" width="460">
  </picture>
</p>

<h3 align="center">Eleven games. One room for two.</h3>
<p align="center">Send one invite, play a few rounds and pick up where you left off.</p>

<p align="center">
  <img alt="Go 1.27.5" src="https://img.shields.io/badge/Go-1.27.5-3178b9?style=flat&labelColor=25233c">
  <img alt="Live over WebSockets" src="https://img.shields.io/badge/Live-WebSockets-8759df?style=flat&labelColor=25233c">
  <img alt="Players 2" src="https://img.shields.io/badge/Players-2-e54e80?style=flat&labelColor=25233c">
  <img alt="Self-hosted" src="https://img.shields.io/badge/Self--hosted-1c927e?style=flat">
</p>
<p align="center">
  <a href="#play">Play</a> ·
  <a href="#games">Games</a> ·
  <a href="#build">Build</a> ·
  <a href="#hosting">Hosting</a> ·
  <a href="#development">Development</a>
</p>

## Play

1. Open DuoPlay on a phone or computer. **Ludo** and **Snakes & Ladders** are featured at the top. Choose any title under **More games**, or tap **Surprise me**.
2. Enter a name and send the link or eight-character room code to your partner.
3. In games other than Ludo, use **Switch** to suggest a new game, or **Random** to draw one. Once your partner accepts, the new game opens for both of you. The invite and chat stay the same.

Tap the speech bubble to chat or send a reaction. While chat is closed, dots show when your partner is typing and incoming messages briefly appear at the top. Tap outside chat once to dismiss it safely, then tap again to play. Only a typing signal is shared before you send a message.

- **Chat** shows local message times. One tick means the server accepted the message, two mean a partner browser acknowledged delivery, and two blue ticks mean the conversation was visible at the latest message. The unread badge counts messages in the retained history.
- **Double-tap** a message to toggle a heart. Swipe right to quote it or use the adjacent reply button. Each quote keeps a copy of the original text while the reply is retained.
- **Ludo** starts with a 30-second clock. The host can select 15, 30, 60 seconds or Off in settings before play. A turn covers the roll and pawn choice. Expiry passes the turn. Bonus rolls start new turns. Disconnects freeze the clock. Both players must agree to pause and either can resume.
- **Board controls** show numbered destinations, a lightning bolt for captures and a dashed ring on the latest move. Tap a stack to inspect its pawns. Settings include avatars, five themes, optional danger hints, automatic rolls and automatic forced moves. Automation waits while a dialog is open. The clock continues unless paused.
- **Move history** lets you replay the current round and scrub through the recorded moves until a rematch or game switch. Existing rooms only have history for moves made after the update.

Outside Ludo, **Stats** shows wins and draws across completed games for your two browser profiles. Same Mind tracks shared matches separately. Switching away from an unfinished game leaves the record unchanged.

> [!TIP]
> Bookmark the room or use **Resume** on the home screen. Each seat belongs to the browser profile that joined. Clearing site data removes the key to that seat.

## Games

| Game | How to play |
| --- | --- |
| 🎲 Ludo | Get all four pawns home. Stars and starts are safe. |
| 🐍 Snakes & Ladders | Reach 100 exactly. Each new match rolls a fresh layout, and reconnecting keeps it. |
| 🎨 Draw & Guess | Sketch a secret word while your partner guesses live. Trade roles over six rounds. |
| 🇮🇳 Emoji Guess | Decode six Indian films, dishes, festivals or places. Both answers stay hidden until reveal. |
| 🔴 Connect Four | Drop discs to make a line of four in any direction. |
| 🔷 Dots & Boxes | Complete a box to score and play again. Claim the most boxes on a 4 × 4 board. |
| 💜 Know Me Better | Pick a preference while your partner predicts it. Swap after each reveal. |
| 💭 Same Mind | Answer independently and see how often you match in six rounds. |
| ❌ Tic-Tac-Toe | Place X or O and complete a line of three before your partner. |
| ◐ Reversi | Trap and flip discs on a 6×6 board. Most discs wins. |
| ✊ Rock Paper Scissors | Pick in secret. First to three wins, or most wins after five rounds. |

## Build

Install Go 1.27.5 or newer. The binary includes the UI, font and game artwork.

```sh
go test ./...
CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o duoplay .
./duoplay
```

Open [localhost:8080](http://localhost:8080). To test both seats on one computer, use separate browser profiles.

## Hosting

Run a single process with a writable data directory. A prebuilt Linux x86-64 binary needs only the following commands.

```sh
chmod +x duoplay
PORT=8080 DUOPLAY_DATA=./duoplay-data ./duoplay
```

| Setting | Default | Purpose |
| --- | --- | --- |
| `PORT` | `8080` | HTTP and WebSocket listener on all interfaces |
| `DUOPLAY_DATA` | `./duoplay-data` | Room snapshots, statistics and the latest 80 chat messages per room |

Keep the entire directory on persistent storage and back it up before moving servers, including any `.json.ink` drawing journals. Room snapshots contain game state, private answers, chat and hashed seat keys. Treat backups as private and stop the server before restoring them. If a room file is unreadable, DuoPlay logs it and leaves it in place while serving the other rooms.

<details>
<summary><strong>HTTPS with Caddy</strong></summary>

Point your domain at the server. Replace the example hostname in your Caddyfile.

```caddyfile
games.example.com {
    reverse_proxy 127.0.0.1:8080
}
```

For other proxies, preserve the original Host header and enable WebSocket upgrades on `/live`. Keep the backend port accessible only to the proxy.

</details>

> [!IMPORTANT]
> Anyone who can reach the lobby can create a room. The first guest with the invite claims the second seat. For a site limited to two people, enable authentication at the reverse proxy before sharing the URL.

## Development

```sh
gofmt -w *.go internal/brand/main.go
npx prettier --write "web/*.{js,css,html}"
go vet ./...
go test -race ./...
```

- **Game logic** lives in `game.go`, `games.go` and `decks.go`. The server checks turns and decides results.
- **Rooms** use `main.go` for WebSockets and `storage.go` for snapshots and head-to-head totals.
- **Browser UI** lives in `web/`. Rebuild after edits. Node is only needed for the Prettier command above.
- **Artwork** is pre-rendered. The Blender source is in `art/covers.py`. Run `go run ./internal/brand` to regenerate both README wordmarks. The in-game logo is separate.
- **Typeface** is Outfit, included under the [SIL Open Font License](web/OFL.txt).
