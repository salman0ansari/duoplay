package main

import (
	"crypto/rand"
	"crypto/sha256"
	"embed"
	"encoding/base32"
	"encoding/hex"
	"encoding/json"
	"io/fs"
	"log"
	"math/big"
	"net/http"
	"os"
	"strings"
	"sync"
	"time"

	"github.com/gorilla/websocket"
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
	Stats         map[string]Record
	Chat          []Message
	Proposal      string
	From          int
	Unsaved       bool `json:"-"`
}
type Message struct {
	Player int
	Text   string
}
type Command struct {
	Text                          string
	Stroke                        Stroke
	Round, Step                   int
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
	digest := sha256.Sum256([]byte(c.Key))
	c.Key = hex.EncodeToString(digest[:])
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
		rooms[code] = &Room{Stats: map[string]Record{}, Code: code, Match: start(c.Game, 0)}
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

func (r *Room) view(i int) any {
	var choices [2]string
	word := ""
	if r.Reveal {
		choices = r.Private.Choices
	} else {
		choices[i] = r.Private.Choices[i]
	}
	if r.Game == "draw" && (i == r.Turn || r.Reveal) {
		word = r.Private.Answer
	}
	return struct {
		*Room
		You       int
		Choices   [2]string
		Word      string
		Totals    map[string]Record
		SaveError bool
	}{r, i, choices, word, r.totals(), r.Unsaved}
}
func (r *Room) emit(event any) {
	for i, peers := range r.peers {
		if len(peers) == 0 {
			continue
		}
		payload := event
		if payload == nil {
			payload = r.view(i)
		}
		data, err := json.Marshal(payload)
		if err != nil {
			log.Print(err)
			continue
		}
		for ws := range peers {
			ws.SetWriteDeadline(time.Now().Add(2 * time.Second))
			if ws.WriteMessage(websocket.TextMessage, data) != nil {
				ws.Close()
			}
		}
	}
}
func (r *Room) persist() {
	err := save(r)
	r.Unsaved = err != nil
	if err != nil {
		log.Print("Saving room: ", err)
	}
}
func (r *Room) reset(game string) {
	r.Round++
	r.Match = start(game, r.Round%2)
	r.Again = [2]bool{}
	r.Proposal = ""
}
func (r *Room) play(i int, c Command) bool {
	if c.Round != r.Round || c.Step != r.Step {
		return false
	}
	both := r.Online[0] && r.Online[1]
	if c.Action == "switch" {
		if _, ok := games[c.Game]; !ok || c.Game == r.Game || r.Proposal != "" {
			return false
		}
		if r.Names[1] == "" {
			r.reset(c.Game)
		} else {
			r.Proposal = c.Game
			r.From = i
		}
		return true
	}
	if c.Action == "decline" && r.Proposal != "" {
		r.Proposal = ""
		return true
	}
	if !both {
		return false
	}
	if c.Action == "accept" && r.Proposal != "" && r.From != i && r.Proposal == c.Game {
		r.reset(c.Game)
		r.Rev++
		return true
	}
	if c.Action == "again" && r.Winner >= 0 && !r.Again[i] {
		r.Again[i] = true
		if r.Again[1-i] {
			r.reset(r.Game)
		}
	} else {
		// Simultaneous answers and drawing guesses have their own question guard.
		if c.Rev != r.Rev && c.Action != "answer" && c.Action != "guess" && c.Action != "clear" {
			return false
		}
		d, err := rand.Int(rand.Reader, big.NewInt(6))
		if err != nil || !r.action(i, c, 1+int(d.Int64())) {
			return false
		}
		if r.Winner >= 0 {
			if r.Winner < tie {
				r.Score[r.Winner]++
			}
			r.record()
		}
	}
	r.Rev++
	return true
}
func (r *Room) handle(i int, c Command) {
	text := strings.TrimSpace(c.Text)
	switch c.Action {
	case "chat":
		if text == "" || len([]rune(text)) > 300 {
			return
		}
		msg := Message{i, text}
		r.Chat = append(r.Chat, msg)
		if len(r.Chat) > 80 {
			r.Chat = r.Chat[1:]
		}
		r.persist()
		r.emit(map[string]any{"Message": msg, "SaveError": r.Unsaved})
	case "react":
		switch text {
		case "❤️", "😂", "🔥", "👏", "😮", "😘":
			r.emit(map[string]any{"Reaction": Message{i, text}})
		}
	case "stroke":
		if r.Game != "draw" || r.Turn != i || r.Reveal || !r.Online[1-i] || r.Round != c.Round || r.Step != c.Step || len(r.Ink) >= 6000 {
			return
		}
		st := c.Stroke
		if st.Color < 0 || st.Color > 6 || st.Width < 1 || st.Width > 45 {
			return
		}
		for _, n := range st.XY {
			if n < 0 || n > 1000 {
				return
			}
		}
		r.Ink = append(r.Ink, st)
		r.emit(map[string]any{"Stroke": st})
		if len(r.Ink)%100 == 0 {
			r.persist()
		}
	case "flush":
		if r.Game == "draw" && i == r.Turn {
			r.persist()
		}
	default:
		if r.play(i, c) {
			// Avoid interrupting a live pointer stroke when the partner guesses.
			if c.Action == "guess" && !r.Reveal {
				r.emit(map[string]any{"Guess": r.LastGuess, "Rev": r.Rev})
				return
			}
			r.persist()
			r.emit(nil)
		}
	}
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
	r.persist()
	r.emit(nil)
	mu.Unlock()
	defer func() {
		mu.Lock()
		defer mu.Unlock()
		delete(r.peers[i], ws)
		r.Online[i] = len(r.peers[i]) > 0
		r.persist()
		r.emit(nil)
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
		r.handle(i, c)
		mu.Unlock()
	}
}
func main() {
	dir := os.Getenv("DUOPLAY_DATA")
	if dir == "" {
		dir = "duoplay-data"
	}
	if err := loadRooms(dir); err != nil {
		log.Fatal(err)
	}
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
