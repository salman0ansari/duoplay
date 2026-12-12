package main

import (
	"crypto/rand"
	"embed"
	"encoding/base32"
	"github.com/gorilla/websocket"
	"io/fs"
	"log"
	"math/big"
	"net/http"
	"os"
	"strings"
	"sync"
	"time"
)

//go:embed web
var assets embed.FS

type Room struct {
	Match
	Code          string
	Names         [2]string
	Online, Again [2]bool
	Score         [2]int
	Rev, Round    int
	keys          [2]string
	peers         [2]map[*websocket.Conn]bool
	idle          time.Time
}
type Command struct {
	Game, Code, Name, Key, Action string
	Rev, Piece                    int
}

var rooms = map[string]*Room{}
var mu sync.Mutex
var upgrade = websocket.Upgrader{HandshakeTimeout: 5 * time.Second}

func join(c Command) (*Room, int, string) {
	if len(c.Key) < 32 || len(c.Key) > 80 {
		return nil, 0, "Browser key missing"
	}
	name := strings.TrimSpace(c.Name)
	if len([]rune(name)) > 18 || name == "" {
		return nil, 0, "Enter a name up to 18 characters"
	}
	code := strings.ToUpper(c.Code)
	if code == "" {
		if _, ok := games[c.Game]; !ok {
			return nil, 0, "Choose a game"
		}
		if len(rooms) >= 1024 {
			return nil, 0, "Room limit reached"
		}
		for {
			var b [5]byte
			rand.Read(b[:])
			code = base32.StdEncoding.EncodeToString(b[:])
			if rooms[code] == nil {
				break
			}
		}
		rooms[code] = &Room{Code: code, Match: start(c.Game, 0)}
	}
	r := rooms[code]
	if r == nil {
		return nil, 0, "Room not found or expired"
	}
	for i, k := range r.keys {
		if k == c.Key || k == "" {
			if r.peers[i] == nil {
				r.peers[i] = make(map[*websocket.Conn]bool)
			}
			if len(r.peers[i]) >= 5 {
				return nil, 0, "Close another tab and retry"
			}
			r.keys[i] = c.Key
			r.Names[i] = name
			return r, i, ""
		}
	}
	return nil, 0, "Both seats are taken"
}
func (r *Room) broadcast() {
	for i, peers := range r.peers {
		for ws := range peers {
			ws.SetWriteDeadline(time.Now().Add(2 * time.Second))
			if ws.WriteJSON(struct {
				*Room
				You int
			}{r, i}) != nil {
				ws.Close()
			}
		}
	}
}
func (r *Room) play(i int, c Command) bool {
	if r.Rev != c.Rev || !r.Online[0] || !r.Online[1] {
		return false
	}
	if c.Action == "again" && r.Winner >= 0 && !r.Again[i] {
		r.Again[i] = true
		if r.Again[1-i] {
			r.Round++
			r.Match = start(r.Game, r.Round%2)
			r.Again = [2]bool{}
		}
	} else {
		d, err := rand.Int(rand.Reader, big.NewInt(6))
		if err != nil || !r.act(i, c.Action, c.Piece, 1+int(d.Int64())) {
			return false
		}
		if r.Winner >= 0 {
			r.Score[r.Winner]++
		}
	}
	r.Rev++
	return true
}
func live(w http.ResponseWriter, req *http.Request) {
	ws, err := upgrade.Upgrade(w, req, nil)
	if err != nil {
		return
	}
	defer ws.Close()
	ws.SetReadLimit(2048)
	ws.SetReadDeadline(time.Now().Add(10 * time.Second))
	var hello Command
	if ws.ReadJSON(&hello) != nil {
		return
	}
	mu.Lock()
	r, i, msg := join(hello)
	if msg != "" {
		mu.Unlock()
		ws.WriteJSON(map[string]string{"Error": msg})
		return
	}
	r.peers[i][ws] = true
	r.Online[i] = true
	r.broadcast()
	mu.Unlock()
	defer func() {
		mu.Lock()
		defer mu.Unlock()
		delete(r.peers[i], ws)
		r.Online[i] = len(r.peers[i]) > 0
		r.idle = time.Now()
		r.broadcast()
	}()
	for {
		ws.SetReadDeadline(time.Now().Add(50 * time.Second))
		var c Command
		if ws.ReadJSON(&c) != nil {
			return
		}
		if c.Action == "ping" {
			mu.Lock()
			ws.SetWriteDeadline(time.Now().Add(2 * time.Second))
			err := ws.WriteMessage(websocket.TextMessage, []byte("pong"))
			mu.Unlock()
			if err != nil {
				return
			}
			continue
		}
		mu.Lock()
		if r.play(i, c) {
			r.broadcast()
		}
		mu.Unlock()
	}
}
func main() {
	go func() {
		for now := range time.Tick(time.Minute) {
			mu.Lock()
			for id, r := range rooms {
				if !r.Online[0] && !r.Online[1] && now.Sub(r.idle) > 6*time.Hour {
					delete(rooms, id)
				}
			}
			mu.Unlock()
		}
	}()
	root, _ := fs.Sub(assets, "web")
	http.HandleFunc("/live", live)
	http.Handle("/", http.FileServer(http.FS(root)))
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	log.Print("DuoPlay listening on :" + port)
	server := http.Server{Addr: ":" + port, ReadHeaderTimeout: 5 * time.Second, IdleTimeout: 60 * time.Second}
	log.Fatal(server.ListenAndServe())
}
