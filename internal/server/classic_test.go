package server

import (
	"encoding/json"
	"math/rand/v2"
	"slices"
	"testing"
)

func TestTicTacToeMovesWinAndTie(t *testing.T) {
	m := start("ttt", 0)
	for _, bad := range []Command{{Action: "mark", Piece: -1}, {Action: "mark", Piece: 9}, {Action: "roll"}} {
		if m.Action(0, bad, 1) {
			t.Fatal("accepted invalid action:", bad)
		}
	}
	for step, cell := range []int{0, 1, 4, 2, 8} {
		turn := step % 2
		c := Command{Action: "mark", Piece: cell}
		if m.Action(1-turn, c, 1) || !m.Action(turn, c, 1) {
			t.Fatalf("wrong turn or move rejected at step %d", step)
		}
	}
	if m.Winner != 0 || !slices.Equal(m.Line, []int{0, 4, 8}) || m.Action(0, Command{Action: "mark", Piece: 5}, 1) {
		t.Fatalf("incorrect ending: winner=%d line=%v", m.Winner, m.Line)
	}
	m = start("ttt", 0)
	for step, cell := range []int{0, 1, 2, 4, 3, 5, 7, 6, 8} {
		if !m.Action(step%2, Command{Action: "mark", Piece: cell}, 1) {
			t.Fatal("valid draw sequence rejected")
		}
	}
	if m.Winner != tie {
		t.Fatalf("full board without a line is not a draw: %d", m.Winner)
	}
}

func TestReversiMoveAndPass(t *testing.T) {
	m := start("reversi", 0)
	if !slices.Equal(m.Legal, []int{8, 13, 22, 27}) {
		t.Fatalf("incorrect opening moves: %v", m.Legal)
	}
	if m.Action(0, Command{Action: "flip", Piece: 0}, 1) ||
		m.Action(1, Command{Action: "flip", Piece: 8}, 1) ||
		!m.Action(0, Command{Action: "flip", Piece: 8}, 1) {
		t.Fatal("invalid move accepted or legal move rejected")
	}
	if m.Grid[14] != 1 || m.Points != [2]int{4, 1} || m.Turn != 1 {
		t.Fatalf("opening flip not applied: grid=%v points=%v turn=%d", m.Grid, m.Points, m.Turn)
	}
	for cell := range reversiCells {
		m.Grid[cell] = 1
	}
	m.Grid[0], m.Grid[35] = 0, 0
	m.Grid[1], m.Grid[34] = 2, 2
	m.Turn, m.Points, m.Legal = 0, [2]int{32, 2}, []int{0, 35}
	if !m.Action(0, Command{Action: "flip", Piece: 0}, 1) || m.Turn != 0 || m.Note == "" || !slices.Equal(m.Legal, []int{35}) {
		t.Fatalf("blocked seat did not pass: turn=%d moves=%v note=%q", m.Turn, m.Legal, m.Note)
	}
	if !m.Action(0, Command{Action: "flip", Piece: 35}, 1) || m.Winner != 0 || m.Points != [2]int{36, 0} {
		t.Fatalf("incorrect ending: winner=%d points=%v", m.Winner, m.Points)
	}
}

func TestReversiFinishesAndCountsDiscs(t *testing.T) {
	rng := rand.New(rand.NewPCG(21, 9))
	for match := range 100 {
		m := start("reversi", match%2)
		for step := 0; m.Winner < 0; step++ {
			if step >= 32 || len(m.Legal) == 0 || !m.Action(m.Turn, Command{Action: "flip", Piece: m.Legal[rng.IntN(len(m.Legal))]}, 1) {
				t.Fatal("a seeded match failed to advance")
			}
			var counts [2]int
			for _, v := range m.Grid[:reversiCells] {
				if v != 0 {
					counts[v-1]++
				}
			}
			if m.Points != counts {
				t.Fatalf("incorrect disc totals %v; want %v", m.Points, counts)
			}
		}
	}
}

func TestRPSVisibilityScoringAndReplay(t *testing.T) {
	r := &Room{Match: start("rps", 0), Online: [2]bool{true, true}, Stats: map[string]Record{}}
	choose := func(p int, hand string, step int) bool {
		// Sending both picks from the same turn revision must work regardless of
		// network arrival order; the step and independent locks guard the picks.
		return r.play(p, Command{Action: "answer", Text: hand, Step: step})
	}
	currentChoices := func(p int) [2]string {
		var v struct{ Choices [2]string }
		data, err := json.Marshal(r.view(p))
		if err != nil {
			t.Fatal(err)
		}
		if err := json.Unmarshal(data, &v); err != nil {
			t.Fatal(err)
		}
		return v.Choices
	}
	for step := range 3 {
		if choose(1, "invalid", step) || !choose(1, " Paper ", step) || choose(1, "Scissors", step) {
			t.Fatal("invalid/duplicate hand accepted or valid hand rejected")
		}
		if r.Reveal || currentChoices(0) != [2]string{} || currentChoices(1) != [2]string{"", "Paper"} {
			t.Fatal("hand revealed to the other player before both picks")
		}
		if step > 0 && choose(0, "Scissors", step-1) {
			t.Fatal("earlier hand was accepted in a later round")
		}
		if !choose(0, "rock", step) || !r.Reveal || currentChoices(0) != [2]string{"Rock", "Paper"} {
			t.Fatal("missing resolved reveal")
		}
		if step < 2 && !r.play(1, Command{Action: "next", Step: step, Rev: r.Rev}) {
			t.Fatal("could not advance")
		}
	}
	if r.Winner != 1 || r.Points != [2]int{0, 3} || r.Stats["rps"].Wins != [2]int{0, 1} || r.Score[1] != 1 {
		t.Fatalf("incorrect RPS result, points=%v winner=%d", r.Points, r.Winner)
	}
	r.reset("rps")
	if r.Round != 1 || r.Game != "rps" || r.Winner != -1 || r.Reveal || r.Locked != [2]bool{} || r.Stats["rps"].Matches != 1 {
		t.Fatal("rematch did not clear the previous match without losing its record")
	}
}

func TestRPSFiveRoundDraw(t *testing.T) {
	m := start("rps", 0)
	for step := range rpsRounds {
		for player := range 2 {
			if !m.Action(player, Command{Action: "answer", Text: "Scissors"}, 1) {
				t.Fatal("hand rejected")
			}
		}
		if step < rpsRounds-1 && (!m.Reveal || m.Winner >= 0 || !m.Action(0, Command{Action: "next"}, 1)) {
			t.Fatal("drawn round did not advance")
		}
	}
	if m.Winner != tie || m.Step != rpsRounds-1 {
		t.Fatal("five drawn rounds did not end the match")
	}
}
