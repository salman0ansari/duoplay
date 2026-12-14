package main

import (
	"encoding/json"
	"fmt"
	"math"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestPairLifecycle(t *testing.T) {
	isolatedRooms(t)
	r := pair(t, "ludo")
	list := func(ch string) string {
		req := httptest.NewRequest("POST", "/duos", strings.NewReader(fmt.Sprintf(`{"Key":%q}`, strings.Repeat(ch, 40))))
		w := httptest.NewRecorder()
		duos(w, req)
		return w.Body.String()
	}
	r.handle(0, Command{Action: "pair"})
	if strings.Contains(list("a"), r.Code) {
		t.Fatal("one-sided pairing")
	}
	r.handle(1, Command{Action: "pair"})
	if err := loadRooms(dataDir); err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(list("a"), r.Code) || !strings.Contains(list("b"), r.Code) || strings.Contains(list("c"), r.Code) {
		t.Fatal("wrong duo visibility")
	}
	rooms[r.Code].handle(1, Command{Action: "unpair"})
	if strings.Contains(list("a"), r.Code) {
		t.Fatal("unpair")
	}
}
func TestPrivateBoards(t *testing.T) {
	for _, game := range []string{"fleet", "memory", "escape"} {
		r := Room{Match: start(game, 0)}
		data, _ := json.Marshal(r.view(0))
		if strings.Contains(string(data), "Fleets") || strings.Contains(string(data), "Deck") || strings.Contains(string(data), "Answer") {
			t.Fatalf("private data in %s", game)
		}
		if game == "escape" && strings.Contains(string(data), r.Private.Choices[1]) {
			t.Fatal("leaked clue")
		}
	}
}
func TestArcadeRounds(t *testing.T) {
	m := start("memory", 0)
	for pair := 0; pair < 8; pair++ {
		for p, n := range m.Private.Deck {
			if n%8 == pair && !m.action(0, Command{Action: "flip", Piece: p}, 0) {
				t.Fatal(pair)
			}
		}
	}
	if m.Winner != 0 || m.Points[0] != 8 {
		t.Fatal("memory")
	}
	m = start("fleet", 1)
	for p, n := range m.Private.Fleets[0] {
		if n != 0 && !m.action(1, Command{Action: "scan", Piece: p}, 0) {
			t.Fatal("fleet scan")
		}
	}
	if m.Winner != 1 || m.Points[1] != 9 {
		t.Fatal("fleet")
	}
	m = start("chain", 0)
	for _, n := range []int{0, 1, 0} {
		if !m.action(m.Turn, Command{Action: "charge", Piece: n}, 0) {
			t.Fatal(n)
		}
	}
	if m.Winner != 0 {
		t.Fatal("cascade")
	}
	m = start("escape", 1)
	for i := range 3 {
		if !m.action(i%2, Command{Action: "unlock", Text: m.Private.Answer}, 0) {
			t.Fatal(i)
		}
	}
	if m.Winner != tie {
		t.Fatal("escape")
	}
	m = start("song", 0)
	m.action(0, Command{Action: "song", Text: "Dil Se"}, 0)
	if m.action(0, Command{Action: "approve"}, 0) || !m.action(1, Command{Action: "approve"}, 0) || m.LastGuess != "e" {
		t.Fatal("review")
	}
	m.action(1, Command{Action: "song", Text: "Bad title"}, 0)
	if m.Reveal {
		t.Fatal("wrong letter")
	}
	for m.Winner < 0 {
		if !m.action(m.Turn, Command{Action: "pass"}, 0) {
			t.Fatal("pass")
		}
	}
	if m.Winner != 0 {
		t.Fatal("song")
	}
}
func TestTables(t *testing.T) {
	for _, game := range []string{"pool", "carrom"} {
		m := start(game, 0)
		shot := Command{Action: "shoot", Stroke: Stroke{XY: [4]int{0, -1000}}}
		if m.action(1, shot, 0) || !m.action(0, shot, 0) || len(m.Table.Motion) < 5 || m.action(m.Turn, shot, 0) {
			t.Fatal(game)
		}
		for _, b := range m.Table.Balls {
			if math.IsNaN(b.X + b.Y) {
				t.Fatal(game)
			}
		}
	}
	m := start("pool", 0)
	m.poolResult(0, []int{8}, 8)
	if m.Winner != 1 {
		t.Fatal("early eight")
	}
	m = start("pool", 0)
	m.Points[0] = 7
	m.poolResult(0, []int{8}, 8)
	if m.Winner != 0 {
		t.Fatal("legal eight")
	}
	m = start("carrom", 0)
	for i := range m.Table.Balls {
		m.Table.Balls[i].Down = i != 0
	}
	m.carromResult(0, []int{1, 2})
	if m.Winner != 0 || m.Points[0] != 4 {
		t.Fatal("queen")
	}
}
func TestAirHockey(t *testing.T) {
	r := Room{Match: start("hockey", 0), Online: [2]bool{true, true}}
	if !r.skate(0, Command{Stroke: Stroke{XY: [4]int{10, 20}}}) || r.Rink.Targets[0][1] < 420 {
		t.Fatal("crossed center")
	}
	h := r.Rink
	h.Delay = 0
	h.X = 300
	h.Y = 27
	h.VY = -6
	if h.advance() != 0 || h.Delay == 0 {
		t.Fatal("goal")
	}
}
