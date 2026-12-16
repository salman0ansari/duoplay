package dots

import (
	"duoplay/internal/engine"
)

// Edges 0–19 are horizontal. Edges 20–39 are vertical.
func Edge(m *engine.Match, e int) bool {
	if e < 0 || e >= 40 || m.Grid[e] != 0 {
		return false
	}
	m.Grid[e] = m.Turn + 1
	scored := false
	for i, owner := range m.Boxes {
		left := 20 + i + i/4
		if owner == 0 && m.Grid[i] != 0 && m.Grid[i+4] != 0 && m.Grid[left] != 0 && m.Grid[left+1] != 0 {
			m.Boxes[i] = m.Turn + 1
			m.Points[m.Turn]++
			scored = true
		}
	}
	if !scored {
		m.Pass()
	}
	if m.Points[0]+m.Points[1] == 16 {
		m.Finish()
	}
	return true
}

func play(m *engine.Match, i int, c engine.Command) bool {
	return i == m.Turn && c.Action == "edge" && Edge(m, c.Piece)
}

var Game = engine.Rules{Play: play}
