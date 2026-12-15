package server

import (
	"math/rand/v2"
	"strings"
	"testing"
)

func TestLudo(t *testing.T) {
	m := start("ludo", 0)
	if m.Act(1, "roll", 0, 6) || !m.Act(0, "roll", 0, 6) || m.Act(0, "roll", 0, 6) || m.Act(0, "move", 4, 0) {
		t.Fatal("invalid turn or pawn accepted")
	}
	m.Act(0, "move", 0, 0)
	if m.Pieces[0][0] != 0 || m.Turn != 0 {
		t.Fatal("entry")
	}
	m.Act(0, "roll", 0, 6)
	m.Act(0, "move", 0, 0)
	m.Act(0, "roll", 0, 6)
	if m.Turn != 1 || len(m.Legal) > 0 {
		t.Fatal("third six")
	}
	for _, v := range []int{7, 8, 13} {
		m = start("ludo", 0)
		m.Pieces[0][0] = v - 1
		m.Pieces[1][0] = v + 26
		m.Act(0, "roll", 0, 1)
		m.Act(0, "move", 0, 0)
		if (m.Pieces[1][0] < 0) != (v == 7) {
			t.Fatalf("capture at %d", v)
		}
	}
}
func TestSnakes(t *testing.T) {
	for _, tc := range [][3]int{{0, 3, 22}, {23, 2, 5}, {99, 2, 99}, {99, 1, 100}} {
		m := start("snakes", 0)
		m.Jumps = map[int]int{3: 22, 25: 5}
		m.Pieces[0][0] = tc[0]
		m.Act(0, "roll", 0, tc[1])
		if m.Pieces[0][0] != tc[2] || (m.Winner == 0) != (tc[2] == 100) {
			t.Fatal(tc)
		}
	}
}
func TestRooms(t *testing.T) {
	c := Command{Name: "A", Key: strings.Repeat("a", 32), Game: "ludo"}
	r, _, _ := join(c)
	defer delete(rooms, r.Code)
	c.Code = r.Code
	c.Key = strings.Repeat("b", 32)
	if _, i, e := join(c); e != "" || i != 1 {
		t.Fatal("join")
	}
	if _, i, e := join(c); e != "" || i != 1 {
		t.Fatal("resume")
	}
	c.Key = strings.Repeat("c", 32)
	if _, _, e := join(c); e == "" {
		t.Fatal("third seat")
	}
	c.Action = "roll"
	if r.play(0, c) {
		t.Fatal("offline move")
	}
	r.Online = [2]bool{true, true}
	if !r.play(0, c) || r.play(r.Turn, c) {
		t.Fatal("revision")
	}
	r.Winner = 0
	c.Action = "again"
	c.Rev = r.Rev
	if !r.play(0, c) || r.Winner < 0 {
		t.Fatal("single vote")
	}
	c.Rev = r.Rev
	if !r.play(1, c) || r.Winner != -1 || r.Turn != 1 {
		t.Fatal("rematch")
	}
}
func TestFullMatches(t *testing.T) {
	for _, id := range []string{"ludo", "snakes"} {
		rng := rand.New(rand.NewPCG(123, 9))
		for n := range 500 {
			m := start(id, n%2)
			for step := 0; step < 3000 && m.Winner < 0; step++ {
				if !m.Act(m.Turn, "roll", 0, 1+rng.IntN(6)) {
					t.Fatal(id, "roll")
				}
				if len(m.Legal) > 0 && !m.Act(m.Turn, "move", m.Legal[rng.IntN(len(m.Legal))], 0) {
					t.Fatal(id, "move")
				}
			}
			if m.Winner < 0 || m.Act(m.Turn, "roll", 0, 2) {
				t.Fatal(id, "finish")
			}
		}
	}
}
