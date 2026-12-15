package room

import (
	"duoplay/internal/games/connect"
	"duoplay/internal/games/dots"
	"encoding/json"
	"math/rand/v2"
	"reflect"
	"strings"
	"testing"
)

func TestConnect(t *testing.T) {
	for _, moves := range [][]int{{0, 1, 0, 1, 0, 1, 0}, {0, 0, 1, 1, 2, 2, 3}, {0, 1, 1, 2, 3, 2, 2, 3, 4, 3, 3}} {
		m := start("connect", 0)
		for _, c := range moves {
			if !connect.Drop(&m, c) {
				t.Fatal(moves)
			}
		}
		if m.Winner != 0 || len(m.Line) != 4 {
			t.Fatal(moves, m.Winner, m.Line)
		}
	}
	m := start("connect", 0)
	for range 6 {
		connect.Drop(&m, 0)
	}
	if connect.Drop(&m, 0) || connect.Drop(&m, -1) || connect.Drop(&m, 7) {
		t.Fatal("invalid column")
	}
}
func TestDoubleBox(t *testing.T) {
	m := start("dots", 0)
	for _, e := range []int{0, 1, 4, 5, 20, 22, 21} {
		dots.Edge(&m, e)
	}
	if m.Points[0] != 2 || m.Turn != 0 || dots.Edge(&m, 21) {
		t.Fatal("double box")
	}
	for e := range 40 {
		dots.Edge(&m, e)
	}
	if m.Winner < 0 || m.Points[0]+m.Points[1] != 16 {
		t.Fatal("incomplete")
	}
}
func TestPrivateRounds(t *testing.T) {
	for _, id := range []string{"mind", "know", "emoji", "draw"} {
		r := &Room{Match: start(id, 0), Online: [2]bool{true, true}, Stats: map[string]Record{}}
		for n := range rounds {
			c := Command{Action: "answer", Step: n, Rev: r.Rev, Text: "Secret Tea"}
			switch id {
			case "draw":
				data, _ := json.Marshal(r.view(1 - r.Turn))
				if strings.Contains(string(data), `"Word":"`+r.Private.Answer+`"`) {
					t.Fatal("leaked word")
				}
				c.Action = "guess"
				c.Text = r.Private.Answer
				if r.play(r.Turn, c) || !r.play(1-r.Turn, c) {
					t.Fatal("drawing roles")
				}
			default:
				if id == "emoji" {
					c.Text = r.Private.Answer
				} else if id == "know" {
					c.Text = r.Options[0]
				}
				if !r.play(0, c) || r.play(0, c) {
					t.Fatal("double answer")
				}
				data, _ := json.Marshal(r.view(1))
				if strings.Contains(string(data), "Secret Tea") || strings.Contains(string(data), "Private") || strings.Contains(string(data), `"Deck"`) {
					t.Fatal("leaked answer")
				}
				if id == "mind" {
					c.Text = "secret TEA!"
				}
				if !r.play(1, c) {
					t.Fatal("simultaneous answer")
				}
			}
			if !r.Reveal {
				t.Fatal("missing reveal")
			}
			if n < rounds-1 && !r.play(1, Command{Action: "next", Step: n, Rev: r.Rev}) {
				t.Fatal("advance")
			}
		}
		if r.Winner != tie || r.Stats[id].Matches != 1 {
			t.Fatal(id, r.Points)
		}
		if id == "mind" && r.Stats[id].Together != 6 {
			t.Fatal("shared score")
		}
	}
}
func TestPersistenceAndSwitch(t *testing.T) {
	old, dir := rooms, dataDir
	defer func() { rooms = old; dataDir = dir }()
	rooms = map[string]*Room{}
	if err := LoadRooms(t.TempDir()); err != nil {
		t.Fatal(err)
	}
	c := Command{Game: "draw", Name: "A", Key: strings.Repeat("x", 40)}
	r, _, _ := join(c)
	c.Code = r.Code
	c.Key = strings.Repeat("y", 40)
	c.Name = "B"
	join(c)
	r.Online = [2]bool{true, true}
	r.handle(0, Command{Action: "stroke", Stroke: Stroke{Width: 5}})
	r.handle(0, Command{Action: "chat", Text: "hello"})
	rooms = map[string]*Room{}
	if err := LoadRooms(dataDir); err != nil {
		t.Fatal(err)
	}
	p, i, msg := join(c)
	if i != 1 || msg != "" || p.Online[0] || !reflect.DeepEqual(p.Match, r.Match) || len(p.Chat) != 1 {
		t.Fatal("resume", msg)
	}
	p.Online = [2]bool{true, true}
	if !p.play(0, Command{Action: "switch", Game: "connect"}) || p.Game != "draw" {
		t.Fatal("vote")
	}
	accept := Command{Action: "accept", Game: "connect", ProposalID: p.ProposalID}
	if p.play(0, accept) || !p.play(1, accept) || p.Game != "connect" || p.Code != c.Code || len(p.Chat) != 1 {
		t.Fatal("switch")
	}
	p.Stats["connect"] = Record{Matches: 1, Wins: [2]int{1, 0}}
	other := &Room{keys: [2]string{p.keys[1], p.keys[0]}, Stats: map[string]Record{"connect": {Matches: 2, Wins: [2]int{2, 0}}}}
	rooms["other"] = other
	if p.totals()["connect"].Wins != [2]int{1, 2} {
		t.Fatal("pair aggregation")
	}
}
func TestBoards(t *testing.T) {
	rng := rand.New(rand.NewPCG(2, 5))
	for range 100 {
		m := start("snakes", 0)
		used := map[int]bool{1: true, 100: true}
		for from, to := range m.Jumps {
			if used[from] || used[to] || from == to {
				t.Fatal("overlap")
			}
			used[from] = true
			used[to] = true
		}
		for _, id := range []string{"connect", "dots"} {
			m = start(id, 0)
			for _, idx := range rng.Perm(42) {
				if m.Winner >= 0 {
					break
				}
				if id == "connect" {
					connect.Drop(&m, idx%7)
				} else {
					dots.Edge(&m, idx)
				}
			}
			if m.Winner < 0 {
				t.Fatal("no result", id)
			}
		}
	}
}
