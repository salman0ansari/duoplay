package checkers

import (
	"duoplay/internal/engine"
	"slices"
)

var Game = engine.Rules{Setup: setup, Play: play}

func setup(m *engine.Match) {
	m.Line = make([]int, 64)
	for i := range 64 {
		if (i/8+i%8)%2 != 0 {
			if i < 24 {
				m.Line[i] = 2
			} else if i >= 40 {
				m.Line[i] = 1
			}
		}
	}
	moves(m, -1)
}

// A move is encoded as origin*64 + destination. A capture chain locks its origin.
func moves(m *engine.Match, forced int) {
	var steps, jumps []int
	for n, v := range m.Line {
		if v == 0 || (v-1)%2 != m.Turn || forced >= 0 && n != forced {
			continue
		}
		for _, dy := range []int{-1, 1} {
			if v < 3 && dy != 2*m.Turn-1 {
				continue
			}
			for _, dx := range []int{-1, 1} {
				x, y := n%8+dx, n/8+dy
				if x < 0 || x > 7 || y < 0 || y > 7 {
					continue
				}
				q := y*8 + x
				other := m.Line[q]
				if other == 0 {
					steps = append(steps, n*64+q)
					continue
				}
				x += dx
				y += dy
				if (other-1)%2 != m.Turn && x >= 0 && x < 8 && y >= 0 && y < 8 && m.Line[y*8+x] == 0 {
					jumps = append(jumps, n*64+y*8+x)
				}
			}
		}
	}
	m.Boxes[0] = len(jumps)
	m.Moves = jumps
	if forced < 0 && len(jumps) == 0 {
		m.Moves = steps
	}
}
func play(m *engine.Match, i int, c engine.Command) bool {
	if i != m.Turn || c.Action != "play" || !slices.Contains(m.Moves, c.Piece) {
		return false
	}
	a, b := c.Piece/64, c.Piece%64
	v := m.Line[a]
	m.Line[a] = 0
	crown := v <= 2 && (b/8 == 0 || b/8 == 7)
	if crown {
		v += 2
	}
	m.Line[b] = v
	m.Note = ""
	m.Step++
	if m.Boxes[0] > 0 {
		m.Line[(a+b)/2] = 0
		m.Points[i]++
		m.Step = 0
		moves(m, b)
		if !crown && len(m.Moves) > 0 {
			m.Note = "Continue the jump"
			return true
		}
	}
	m.Pass()
	moves(m, -1)
	if len(m.Moves) == 0 {
		m.Winner = i
	} else if m.Step >= 80 {
		m.Winner = engine.Tie
	}
	return true
}
