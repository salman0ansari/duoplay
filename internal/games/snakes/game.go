package snakes

import (
	"duoplay/internal/engine"
	"fmt"
	"math/rand/v2"
)

func setupSnakes(m *engine.Match) {
	// Randomize within disjoint lanes so endpoints never overlap or chain.
	m.Jumps = map[int]int{}
	cell := func(x, y int) int {
		if y%2 == 1 {
			x = 9 - x
		}
		return y*10 + x + 1
	}
	for band := 0; band < 3; band++ {
		order := rand.Perm(4)
		for i, lane := range order {
			x := lane*2 + 1
			y := band * 3
			if band == 2 {
				y += rand.IntN(2)
			}
			a, b := cell(x+rand.IntN(2), y), cell(x+rand.IntN(2), y+2)
			if i < 2 {
				m.Jumps[a] = b
			} else {
				m.Jumps[b] = a
			}
		}
	}
}
func rollSnakes(m *engine.Match) {
	p := &m.Pieces[m.Turn][0]
	n := *p + m.Die
	if n > 100 {
		m.Note = "Exact roll needed"
	} else {
		*p = n
		if to := m.Jumps[n]; to != 0 {
			*p = to
			m.Note = fmt.Sprintf("%d → %d", n, to)
		}
		if *p == 100 {
			m.Winner = m.Turn
			return
		}
	}
	if m.Die != 6 {
		m.Pass()
	}
}

var Game = engine.Rules{Setup: setupSnakes, Roll: rollSnakes}
