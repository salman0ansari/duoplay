# DuoPlay

Two-player Ludo and Snakes & Ladders for the web. Go embeds the browser UI, original rendered covers and local Outfit font. No Node runtime, database or external asset requests are needed on the host.

## Run on Linux x86-64

```sh
chmod +x duoplay
PORT=8080 ./duoplay
```

Open http://localhost:8080 on the host. For remote play, point an HTTPS reverse proxy at port 8080. Forward the original Host header and support WebSocket upgrades at /live. Run one process. For example, a Caddyfile for a domain pointing to your server could contain

```
games.example.com {
    reverse_proxy 127.0.0.1:8080
}
```

The process listens on all interfaces. Restrict direct access to the backend port when using a proxy. If only two people should access the entire site, configure authentication at the proxy. Anyone who can reach the lobby can create a room.

## Play

1. Choose a game, enter your name and create a room.
2. Send the invite link privately or share the eight-character code. The first other browser to join claims the second seat.
3. The host rolls first. Open the help button for rules. Rematches require both votes and alternate the starting player.

Keep the room URL. Refresh or reopen it in the same browser profile to return to your seat. The browser stores a random seat key locally. Use two separate profiles or devices for testing. Clearing site data loses the seat. Both players must be online to move. Rooms and scores live in memory and disappear on restart or after six hours with both players offline.

## Build and test

Use Go 1.27.5 or newer.

```sh
go test ./...
go vet ./...
CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -trimpath -ldflags="-s -w" -o duoplay .
```

For an ARM64 host change GOARCH to arm64. No frontend build step is required. Rebuild after changes to web/.

## Extend

Register game rules in game.go. The server owns turns, rolls and move checks. Add metadata in web/app.js and a board renderer in web/boards.js with the same game ID. Update the progress label and controls in web/app.js for any new actions. Add a cover at web/GAME_ID.webp, styles in web/style.css and rule tests in game_test.go. The existing games share the room protocol, scoring and reconnect logic.

The included covers are pre-rendered. The optional Blender 4.3 script in art/covers.py renders the originals to /tmp with the last argument ludo or snakes. Convert the PNG to WebP for the gallery. Outfit is distributed under the SIL Open Font License in web/OFL.txt.
