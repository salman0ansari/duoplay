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
	skating         bool
	PairVotes       [2]bool
	TimerSeconds    int
	Deadline        int64
	Remaining       int64
	clock           *time.Timer
	Avatars         [2]int
	Delivered, Seen [2]uint64
	// Serialize one room’s mutations and durable writes; never lock another room.
	update sync.Mutex
	Match
	Code                string
	Names               [2]string
	Online, Again       [2]bool
	Score               [2]int
	Rev, Round          int
	keys                [2]string
	peers               [2]map[*peer]struct{}
	creationHash        string
	proposalSeq, inkSeq uint64
	ProposalID          uint64
	Stats               map[string]Record
	Chat                []Message
	Proposal            string
	From                int
	Unsaved             bool `json:"-"`
}
type Quote struct {
	ID     uint64
	Player int
	Text   string
}
type Message struct {
	Reply  *Quote `json:",omitempty"`
	Hearts [2]bool
	ID     uint64
	SentAt int64
	Player int
	Text   string
}
type Command struct {
	MessageID                     uint64
	ChatUpdates                   bool
	Typing, SupportsTyping        bool
	Text                          string
	Stroke                        Stroke
	Round, Step                   int
	Game, Code, Name, Key, Action string
	Rev, Piece                    int
	CreateID, RequestID           string
	ProposalID                    uint64
}

var rooms = map[string]*Room{}

// mu protects the registry, immutable creation identities, and pair stats/keys.
// When both are needed, take Room.update first. Never hold mu during I/O.
var mu sync.RWMutex
var unavailable = map[string]bool{}
var upgrade = websocket.Upgrader{HandshakeTimeout: 5 * time.Second}

// Only the writer goroutine writes to a joined socket. A slow client gets
// disconnected rather than dropping a delta and silently diverging.
type peer struct {
	chatUpdates    bool
	supportsTyping bool
	ws             *websocket.Conn
	out            chan []byte
	done           chan struct{}
	once           sync.Once
}

func (p *peer) stop() { p.once.Do(func() { close(p.done) }) }
func (p *peer) send(data []byte) bool {
	select {
	case <-p.done:
		return false
	case p.out <- data:
		return true
	default:
		p.stop()
		return false
	}
}
func (p *peer) writeLoop() {
	defer p.ws.Close()
	defer p.stop()
	for {
		select {
		case <-p.done:
			return
		case b := <-p.out:
			p.ws.SetWriteDeadline(time.Now().Add(2 * time.Second))
			if err := p.ws.WriteMessage(websocket.TextMessage, b); err != nil {
				return
			}
		}
	}
}

func join(c Command) (*Room, int, string) { return admit(c, nil) }

func findRoom(c Command) (*Room, string) {
	mu.Lock()
	defer mu.Unlock()
	code := strings.ToUpper(c.Code)
	if code != "" {
		if unavailable[code] {
			return nil, "Room temporarily unavailable. Try again later"
		}
		if r := rooms[code]; r != nil {
			return r, ""
		}
		return nil, "Room not found or expired"
	}
	var id string
	if c.CreateID != "" {
		if len(c.CreateID) > 128 {
			return nil, "Invalid creation ID"
		}
		// Scope the idempotency key to this browser. Never expose it to peers.
		hash := sha256.Sum256([]byte(c.Key + ":" + c.CreateID))
		id = hex.EncodeToString(hash[:])
		for _, r := range rooms {
			if r.creationHash == id {
				return r, ""
			}
		}
	}
	if _, ok := games[c.Game]; !ok {
		return nil, "Choose a game"
	}
	if len(rooms) >= 1024 {
		return nil, "Room limit reached"
	}
	for {
		var b [5]byte
		rand.Read(b[:])
		code = base32.StdEncoding.EncodeToString(b[:])
		if rooms[code] == nil && !unavailable[code] {
			break
		}
	}
	r := &Room{Stats: map[string]Record{}, Code: code, Match: start(c.Game, 0), creationHash: id}
	r.keys[0], r.Names[0] = c.Key, c.Name
	rooms[code] = r
	return r, ""
}

func admit(c Command, p *peer) (*Room, int, string) {
	if len(c.Key) < 32 || len(c.Key) > 80 {
		return nil, 0, "Browser key missing"
	}
	digest := sha256.Sum256([]byte(c.Key))
	c.Key = hex.EncodeToString(digest[:])
	c.Name = strings.TrimSpace(c.Name)
	if len([]rune(c.Name)) > 18 || c.Name == "" {
		return nil, 0, "Enter a name up to 18 characters"
	}
	r, err := findRoom(c)
	if err != "" {
		return nil, 0, err
	}
	r.update.Lock()
	defer r.update.Unlock()
	for i, k := range r.keys {
		if k != c.Key && k != "" {
			continue
		}
		if len(r.peers[i]) >= 5 {
			return nil, 0, "Close another tab and retry"
		}
		if k == "" {
			mu.Lock()
			r.keys[i] = c.Key
			mu.Unlock()
		}
		r.Names[i] = c.Name
		if p != nil {
			if r.peers[i] == nil {
				r.peers[i] = make(map[*peer]struct{})
			}
			r.peers[i][p] = struct{}{}
			r.Online[i] = true
			r.startHockey()
			r.syncClock(false)
			r.persist()
			r.emit(nil)
		}
		return r, i, ""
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
	var frames [][][2]int
	if r.Table != nil {
		frames = r.Table.Motion
	}
	return struct {
		*Room
		Motion     [][][2]int `json:",omitempty"`
		Fleet      [36]int
		ServerTime int64
		You        int
		Choices    [2]string
		Word       string
		Totals     map[string]Record
		SaveError  bool
	}{r, frames, r.Private.Fleets[i], time.Now().UnixMilli(), i, choices, word, r.totals(), r.Unsaved}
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
		for p := range peers {
			p.send(data)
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
	r.ProposalID = 0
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
			r.Rev++
		} else {
			r.proposalSeq++
			r.ProposalID = r.proposalSeq
			r.Proposal = c.Game
			r.From = i
		}
		return true
	}
	if c.Action == "decline" && r.Proposal != "" && c.ProposalID == r.ProposalID {
		r.Proposal = ""
		r.ProposalID = 0
		return true
	}
	if !both {
		return false
	}
	if c.Action == "accept" && r.Proposal != "" && c.ProposalID == r.ProposalID && r.From != i && r.Proposal == c.Game {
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
		if r.Game == "ludo" && r.paused() {
			return false
		}
		// Simultaneous answers and drawing guesses have their own question guard.
		if c.Rev != r.Rev && !(r.Game == "hockey" && c.Action == "ready") && c.Action != "answer" && c.Action != "guess" && c.Action != "clear" {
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
func (r *Room) handle(i int, c Command) bool {
	text := strings.TrimSpace(c.Text)
	switch c.Action {
	case "skate":
		return r.skate(i, c)
	case "pair", "unpair":
		if r.Names[1] == "" {
			return false
		}
		if c.Action == "unpair" {
			r.PairVotes = [2]bool{}
		} else {
			r.PairVotes[i] = true
		}
		r.persist()
		r.emit(nil)
	case "pause":
		if r.Game != "ludo" || r.Winner >= 0 || r.Round != c.Round || !r.Online[0] || !r.Online[1] {
			return false
		}
		was := r.paused()
		if was {
			r.PauseVotes = [2]bool{}
		} else {
			r.PauseVotes[i] = !r.PauseVotes[i]
		}
		if was != r.paused() {
			r.Rev++
			r.syncClock(false)
		}
		r.persist()
		r.emit(nil)
	case "timer":
		if r.Game != "ludo" || i != 0 || len(r.History) > 0 || r.Round != c.Round || r.Die != 0 {
			return false
		}
		switch c.Piece {
		case -1, 15, 30, 60:
			r.TimerSeconds = c.Piece
		default:
			return false
		}
		r.syncClock(true)
		r.persist()
		r.emit(nil)
	case "avatar":
		if r.Game != "ludo" || c.Piece < 0 || c.Piece >= 8 {
			return false
		}
		r.Avatars[i] = c.Piece
		r.persist()
		r.emit(nil)
	case "heart":
		msg := r.message(c.MessageID)
		if msg == nil {
			return false
		}
		msg.Hearts[i] = !msg.Hearts[i]
		r.chatUpdate(msg)
	case "delivered", "seen":
		msg := r.message(c.MessageID)
		if msg == nil || msg.Player == i {
			return false
		}
		if c.Action == "seen" {
			if r.Seen[i] >= msg.ID {
				return false
			}
			r.Seen[i] = msg.ID
		} else if r.Delivered[i] >= msg.ID {
			return false
		}
		r.Delivered[i] = max(msg.ID, r.Delivered[i])
		r.chatUpdate(nil)
	case "chat":
		if text == "" || len([]rune(text)) > 300 {
			return false
		}
		id := uint64(1)
		if n := len(r.Chat); n > 0 {
			id = r.Chat[n-1].ID + 1
		}
		msg := Message{Player: i, Text: text, ID: id, SentAt: time.Now().UnixMilli()}
		if original := r.message(c.MessageID); original != nil {
			msg.Reply = &Quote{original.ID, original.Player, original.Text}
		}
		r.Chat = append(r.Chat, msg)
		if len(r.Chat) > 80 {
			r.Chat = r.Chat[1:]
		}
		r.persist()
		r.emit(map[string]any{"Message": msg, "SaveError": r.Unsaved})
	case "react":
		switch text {
		case "❤️", "😂", "🔥", "👏", "😮", "😘":
			r.emit(map[string]any{"Reaction": Message{Player: i, Text: text}})
		default:
			return false
		}
	case "stroke":
		if r.Game != "draw" || r.Turn != i || r.Reveal || !r.Online[1-i] || r.Round != c.Round || r.Step != c.Step || len(r.Ink) >= 6000 || !validStroke(c.Stroke) {
			return false
		}
		r.Ink = append(r.Ink, c.Stroke)
		r.inkSeq++
		// Keep individual segments cheap: append one record, not an entire canvas.
		// A full checkpoint on pen-up (or any other save) compacts the journal.
		if r.Unsaved || appendInk(r, c.Stroke) != nil {
			r.persist()
		}
		r.emit(map[string]any{"Stroke": c.Stroke, "SaveError": r.Unsaved})
	case "flush":
		if r.Game != "draw" || i != r.Turn || c.Round != r.Round || c.Step != r.Step {
			return false
		}
		r.persist()
	default:
		before := r.Round
		if !r.play(i, c) {
			return false
		}
		r.startHockey()
		if r.Round != before || c.Action == "move" || (c.Action == "roll" && len(r.Legal) == 0) {
			r.syncClock(true)
		}
		r.persist()
		if r.Table != nil {
			defer func() { r.Table.Motion = nil }()
		}
		// Avoid interrupting a live pointer stroke when the partner guesses.
		if c.Action == "guess" && !r.Reveal {
			r.emit(map[string]any{"Guess": r.LastGuess, "Rev": r.Rev, "SaveError": r.Unsaved})
		} else {
			r.emit(nil)
		}
	}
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
	p := &peer{chatUpdates: hello.ChatUpdates, supportsTyping: hello.SupportsTyping, ws: ws, out: make(chan []byte, 64), done: make(chan struct{})}
	r, i, msg := admit(hello, p)
	if msg != "" {
		ws.SetWriteDeadline(time.Now().Add(2 * time.Second))
		ws.WriteJSON(map[string]string{"Error": msg})
		return
	}
	go p.writeLoop()
	defer func() {
		p.stop()
		r.update.Lock()
		defer r.update.Unlock()
		delete(r.peers[i], p)
		r.Online[i] = len(r.peers[i]) > 0
		r.syncClock(false)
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
			if !p.send([]byte("pong")) {
				return
			}
			continue
		}
		if !r.dispatch(i, p, c) {
			return
		}
	}
}

func (r *Room) dispatch(i int, p *peer, c Command) bool {
	r.update.Lock()
	defer r.update.Unlock()
	select {
	case <-p.done:
		return false
	default:
	}
	// Typing is ephemeral. Only the other seat needs the update.
	if c.Action == "typing" {
		data, _ := json.Marshal(struct{ Typing bool }{c.Typing})
		for partner := range r.peers[1-i] {
			if partner.supportsTyping {
				partner.send(data)
			}
		}
		return true
	}
	r.expire(time.Now().UnixMilli())
	accepted := r.handle(i, c)
	if (c.Action == "answer" || c.Action == "guess") && c.RequestID != "" && len(c.RequestID) <= 128 {
		// Accepted is server acceptance, not a durability guarantee: a failed
		// write is flagged separately on both the update and this response.
		b, _ := json.Marshal(struct {
			Ack                 string
			Accepted, SaveError bool
		}{c.RequestID, accepted, r.Unsaved})
		return p.send(b)
	}
	return true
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
	http.HandleFunc("/duos", duos)
	http.Handle("/", http.FileServer(http.FS(root)))
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	log.Print("DuoPlay listening on :" + port)
	server := http.Server{Addr: ":" + port, ReadHeaderTimeout: 5 * time.Second, IdleTimeout: 60 * time.Second}
	log.Fatal(server.ListenAndServe())
}

func (r *Room) message(id uint64) *Message {
	for j := range r.Chat {
		if id != 0 && r.Chat[j].ID == id {
			return &r.Chat[j]
		}
	}
	return nil
}
func (r *Room) chatUpdate(msg *Message) {
	r.persist()
	data, _ := json.Marshal(map[string]any{"Receipt": true, "Seen": r.Seen, "Delivered": r.Delivered, "Update": msg, "SaveError": r.Unsaved})
	for _, peers := range r.peers {
		for p := range peers {
			if p.chatUpdates {
				p.send(data)
			}
		}
	}
}

// Recover the mutually paired rooms of this browser, even if its recent list
// has rolled over. Never send the other player's credential to the client.
func duos(w http.ResponseWriter, req *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("Content-Type", "application/json")
	var input struct{ Key string }
	if req.Method != "POST" || json.NewDecoder(http.MaxBytesReader(w, req.Body, 512)).Decode(&input) != nil || len(input.Key) < 32 || len(input.Key) > 80 {
		w.WriteHeader(400)
		return
	}
	digest := sha256.Sum256([]byte(input.Key))
	key := hex.EncodeToString(digest[:])
	mu.RLock()
	var candidates []*Room
	for _, r := range rooms {
		if r.keys[0] == key || r.keys[1] == key {
			candidates = append(candidates, r)
		}
	}
	mu.RUnlock()
	type duo struct{ Code, Name, Partner, Game string }
	result := []duo{}
	for _, r := range candidates {
		r.update.Lock()
		if r.PairVotes == [2]bool{true, true} {
			i := 0
			if r.keys[1] == key {
				i = 1
			}
			result = append(result, duo{r.Code, r.Names[i], r.Names[1-i], r.Game})
		}
		r.update.Unlock()
	}
	json.NewEncoder(w).Encode(result)
}
