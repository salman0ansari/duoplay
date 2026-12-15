package server

import (
	"duoplay/internal/games"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"reflect"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/gorilla/websocket"
)

func isolatedRooms(t *testing.T) {
	t.Helper()
	old, blocked, dir := rooms, unavailable, dataDir
	if err := loadRooms(t.TempDir()); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { rooms, unavailable, dataDir = old, blocked, dir })
}

func helloFor(game string) Command {
	return Command{Game: game, Name: "A", Key: strings.Repeat("a", 40), CreateID: "first-create"}
}
func pair(t *testing.T, game string) *Room {
	t.Helper()
	c := helloFor(game)
	r, _, msg := join(c)
	if msg != "" {
		t.Fatal(msg)
	}
	if _, i, e := join(Command{Code: r.Code, Key: strings.Repeat("b", 40), Name: "B"}); e != "" || i != 1 {
		t.Fatal("second seat", e)
	}
	r.Online = [2]bool{true, true}
	if err := save(r); err != nil {
		t.Fatal(err)
	}
	return r
}
func TestCreateIDSurvivesLostResponseAndRestart(t *testing.T) {
	isolatedRooms(t)
	c := helloFor("connect")
	first := pair(t, "connect")
	r, i, msg := join(c)
	if msg != "" || r != first || i != 0 || len(rooms) != 1 {
		t.Fatal("lost response duplicated room", msg)
	}
	if err := loadRooms(dataDir); err != nil {
		t.Fatal(err)
	}
	r, i, msg = join(c)
	if msg != "" || r.Code != first.Code || i != 0 || r.Online != [2]bool{} || len(rooms) != 1 {
		t.Fatal("retry after restart", msg)
	}
	c.CreateID = "second-create"
	if other, _, e := join(c); e != "" || other == r {
		t.Fatal("intentional new room not created", e)
	}
	c.Key = strings.Repeat("b", 40)
	if _, _, e := join(c); e != "" || len(rooms) != 3 {
		t.Fatal("creation tokens must be scoped to a seat", e)
	}
}

func TestPersistentProposalIdentity(t *testing.T) {
	isolatedRooms(t)
	r := pair(t, "connect")
	suggest := Command{Action: "switch", Game: "ludo"}
	if !r.handle(0, suggest) || r.ProposalID == 0 {
		t.Fatal("missing proposal")
	}
	first := r.ProposalID
	if !r.handle(0, Command{Action: "decline", ProposalID: first}) || !r.handle(0, suggest) {
		t.Fatal("replacement proposal")
	}
	second := r.ProposalID
	if second <= first {
		t.Fatal("proposal ID reused")
	}
	if err := loadRooms(dataDir); err != nil {
		t.Fatal(err)
	}
	r = rooms[r.Code]
	r.Online = [2]bool{true, true}
	if r.ProposalID != second || r.play(1, Command{Action: "decline", ProposalID: first}) ||
		r.play(1, Command{Action: "accept", Game: "ludo", ProposalID: first}) ||
		r.play(1, Command{Action: "accept", Game: "ludo"}) {
		t.Fatal("outdated decision applied")
	}
	if !r.handle(1, Command{Action: "accept", Game: "ludo", ProposalID: second}) || r.ProposalID != 0 || r.Game != "ludo" {
		t.Fatal("current decision not applied")
	}
}

func TestIsolateBrokenRoomAndRestoreOldSnapshots(t *testing.T) {
	isolatedRooms(t)
	r := pair(t, "mind")
	r.Proposal = "draw"
	// A pre-ID snapshot used just these three fields.
	data, err := json.Marshal(struct {
		Room    *Room
		Keys    [2]string
		Private Secret
	}{r, r.keys, r.Private})
	if err != nil {
		t.Fatal(err)
	}
	if err = os.WriteFile(filepath.Join(dataDir, r.Code+".json"), data, 0600); err != nil {
		t.Fatal(err)
	}
	broken := filepath.Join(dataDir, "EXAMPLE2.json")
	if err = os.WriteFile(broken, []byte("{"), 0600); err != nil {
		t.Fatal(err)
	}
	if err = loadRooms(dataDir); err != nil {
		t.Fatal(err)
	}
	if healthy := rooms[r.Code]; healthy == nil || healthy.Proposal != "draw" || healthy.ProposalID == 0 || healthy.keys != r.keys {
		t.Fatal("healthy room not recovered")
	}
	if data, err = os.ReadFile(broken); err != nil || string(data) != "{" {
		t.Fatal("bad file must remain recoverable")
	}
	if _, _, msg := join(Command{Code: "EXAMPLE2", Name: "A", Key: strings.Repeat("a", 40)}); !strings.Contains(msg, "temporarily unavailable") {
		t.Fatal(msg)
	}
}

func TestRecoverUnflushedInkAndIncorrectGuess(t *testing.T) {
	isolatedRooms(t)
	r := pair(t, "draw")
	st := Stroke{Width: 4, XY: [4]int{100, 100, 105, 103}}
	if !r.handle(0, Command{Action: "stroke", Stroke: st}) {
		t.Fatal("stroke")
	}
	path := filepath.Join(dataDir, r.Code+".json")
	pending, err := os.ReadFile(path + ".ink")
	if err != nil {
		t.Fatal(err)
	}
	// No pointer-up, chat, save or disconnect before restoring the room.
	if err = loadRooms(dataDir); err != nil {
		t.Fatal(err)
	}
	r = rooms[r.Code]
	if len(r.Ink) != 1 || r.Ink[0] != st {
		t.Fatal("lost unflushed drawing")
	}
	r.Online = [2]bool{true, true}
	if !r.handle(1, Command{Action: "guess", Text: "unmatched guess"}) {
		t.Fatal("guess")
	}
	// Simulate termination after snapshot rename but before journal cleanup.
	if err = os.WriteFile(path+".ink", pending, 0600); err != nil {
		t.Fatal(err)
	}
	if err = loadRooms(dataDir); err != nil {
		t.Fatal(err)
	}
	r = rooms[r.Code]
	if len(r.Ink) != 1 || r.LastGuess != "unmatched guess" || r.Rev != 1 {
		t.Fatal("duplicated ink or lost guess")
	}
	r.Online = [2]bool{true, true}
	if !r.handle(0, Command{Action: "clear"}) {
		t.Fatal("clear")
	}
	if err = loadRooms(dataDir); err != nil || len(rooms[r.Code].Ink) != 0 {
		t.Fatal("cleared ink reappeared", err)
	}
}

func TestPeerQueueIsOrderedAndBounded(t *testing.T) {
	p := &peer{out: make(chan []byte, 2), done: make(chan struct{})}
	if !p.send([]byte("a")) || !p.send([]byte("b")) || p.send([]byte("c")) {
		t.Fatal("queue should stop the peer when full")
	}
	select {
	case <-p.done:
	default:
		t.Fatal("peer still active")
	}
	if string(<-p.out) != "a" || string(<-p.out) != "b" {
		t.Fatal("wrong queue order")
	}
}

type roomFrame struct {
	Code     string
	You, Rev int
	Online   [2]bool
	Ack      string
	Accepted bool
	Choices  [2]string
	Locked   [2]bool
	Error    string
}

func TestLiveReconnectAndAcknowledgements(t *testing.T) {
	isolatedRooms(t)
	var handlers sync.WaitGroup
	mux := http.NewServeMux()
	mux.HandleFunc("/live", func(w http.ResponseWriter, req *http.Request) { handlers.Add(1); defer handlers.Done(); live(w, req) })
	server := httptest.NewServer(mux)
	var sockets []*websocket.Conn
	t.Cleanup(func() {
		for _, s := range sockets {
			s.Close()
		}
		server.Close()
		handlers.Wait()
	})
	write := func(s *websocket.Conn, c Command) {
		t.Helper()
		if err := s.WriteJSON(c); err != nil {
			t.Fatal(err)
		}
	}
	read := func(s *websocket.Conn) (out roomFrame) {
		t.Helper()
		s.SetReadDeadline(time.Now().Add(3 * time.Second))
		if err := s.ReadJSON(&out); err != nil {
			t.Fatal(err)
		}
		if out.Error != "" {
			t.Fatal(out.Error)
		}
		return
	}
	dial := func(c Command) *websocket.Conn {
		t.Helper()
		s, _, err := websocket.DefaultDialer.Dial("ws"+strings.TrimPrefix(server.URL, "http")+"/live", nil)
		if err != nil {
			t.Fatal(err)
		}
		sockets = append(sockets, s)
		write(s, c)
		return s
	}
	hello := helloFor("mind")
	a := dial(hello)
	code := read(a).Code
	b := dial(Command{Code: code, Name: "B", Key: strings.Repeat("b", 40)})
	read(a)
	read(b)
	write(a, Command{Action: "answer", Text: "Tea", RequestID: "a1"})
	if own := read(a); own.Choices[0] != "Tea" || !own.Locked[0] {
		t.Fatal("missing accepted choice")
	}
	if ack := read(a); ack.Ack != "a1" || !ack.Accepted {
		t.Fatal("missing acknowledgement")
	}
	if other := read(b); other.Choices[0] != "" || !other.Locked[0] {
		t.Fatal("partner must not see private choice")
	}
	write(a, Command{Action: "answer", Text: "Coffee", RequestID: "a2"})
	if ack := read(a); ack.Ack != "a2" || ack.Accepted {
		t.Fatal("duplicate answer should be rejected")
	}
	resumed := dial(hello)
	if state := read(resumed); state.Code != code || state.You != 0 || state.Rev != 1 || state.Choices[0] != "Tea" {
		t.Fatal("authoritative state missing on rejoin")
	}
	read(b)
	a.Close()
	if !read(b).Online[0] {
		t.Fatal("closing old socket removed replacement")
	}
	resumed.Close()
	if read(b).Online[0] {
		t.Fatal("last socket presence was retained")
	}
	hello.Code = code
	if state := read(dial(hello)); state.Online != [2]bool{true, true} || state.Rev != 1 || state.Choices[0] != "Tea" {
		t.Fatal("offline rejoin")
	}
}

func TestEveryGameResumesOpeningPosition(t *testing.T) {
	for _, id := range games.IDs() {
		t.Run(id, func(t *testing.T) {
			isolatedRooms(t)
			r := pair(t, id)
			if err := loadRooms(dataDir); err != nil {
				t.Fatal(err)
			}
			reopened := rooms[r.Code]
			if reopened == nil || reopened.Game != id || reopened.Online != [2]bool{} || !reflect.DeepEqual(reopened.Match, r.Match) {
				t.Fatal("cannot resume opening position")
			}
		})
	}
}
func TestRoomIsolationAndSaveFailureWarning(t *testing.T) {
	isolatedRooms(t)
	a := pair(t, "mind")
	c := helloFor("connect")
	c.CreateID = "independent-room"
	// While one room owns its update lock, an unrelated join can still save
	// and produce a snapshot, including head-to-head totals.
	a.update.Lock()
	joined := make(chan string, 1)
	go func() {
		p := &peer{out: make(chan []byte, 1), done: make(chan struct{})}
		_, _, e := admit(c, p)
		joined <- e
	}()
	select {
	case e := <-joined:
		a.update.Unlock()
		if e != "" {
			t.Fatal(e)
		}
	case <-time.After(3 * time.Second):
		a.update.Unlock()
		<-joined
		t.Fatal("unrelated room stalled")
	}

	// A temporary storage outage does not roll back an in-memory answer.
	// The sender must be told it was accepted but is not yet durable.
	valid := dataDir
	dataDir = filepath.Join(valid, "temporarily-missing")
	p := &peer{out: make(chan []byte, 2), done: make(chan struct{})}
	a.peers[0] = map[*peer]struct{}{p: {}}
	if !a.dispatch(0, p, Command{Action: "answer", Text: "Chai", RequestID: "answer"}) {
		t.Fatal("submission")
	}
	for i := range 2 {
		var frame struct {
			SaveError, Accepted bool
			Ack                 string
		}
		if err := json.Unmarshal(<-p.out, &frame); err != nil || !frame.SaveError || i == 1 && (!frame.Accepted || frame.Ack != "answer") {
			t.Fatal("missing save failure warning", i, frame, err)
		}
	}
	dataDir = valid
	a.persist()
	if err := loadRooms(dataDir); err != nil || a.Unsaved || rooms[a.Code].Private.Choices[0] != "Chai" {
		t.Fatal("recovery failed", err)
	}
}
