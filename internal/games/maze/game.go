package maze

import (
	"duoplay/internal/engine"
	"math/rand/v2"
)

var Game = engine.Rules{Setup: setup, Play: play}

func setup(m *engine.Match) {
	m.Line = make([]int, 121)
	m.Grid[0] = 0
	m.Grid[1] = 120
	var carve func(int)
	carve = func(p int) {
		m.Line[p] = 1
		for _, j := range rand.Perm(4) {
			d := []int{1, -1, 11, -11}[j]
			n := p + 2*d
			if n < 0 || n >= 121 || d == 1 && p%11 == 10 || d == -1 && p%11 == 0 || m.Line[n] != 0 {
				continue
			}
			m.Line[p+d] = 1
			carve(n)
		}
	}
	carve(0)
}
func play(m *engine.Match, i int, c engine.Command) bool {
	d := c.Piece
	p := m.Grid[i]
	q := p + d
	if c.Action != "walk" || d != 1 && d != -1 && d != 11 && d != -11 || q < 0 || q >= 121 || d == 1 && p%11 == 10 || d == -1 && p%11 == 0 || m.Line[q] == 0 {
		return false
	}
	m.Grid[i] = q
	m.Points[i]++
	if m.Grid[0] == m.Grid[1] {
		m.Winner = engine.Tie
		m.Note = "You found each other!"
	}
	return true
}
