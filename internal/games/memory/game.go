package memory

import (
	"duoplay/internal/engine"
	"math/rand/v2"
)

func setupMemory(m *engine.Match) {
	m.Private.Deck = rand.Perm(16)
}
func memory(m *engine.Match, i int, c engine.Command) bool {
	if i != m.Turn {
		return false
	}
	if m.Reveal {
		if c.Action != "hide" {
			return false
		}
		for _, p := range m.Line {
			m.Grid[p] = 0
		}
		m.Reveal = false
		m.Line = nil
		m.Pass()
		m.Note = ""
		return true
	}
	p := c.Piece
	if c.Action != "flip" || p < 0 || p >= 16 || m.Grid[p] != 0 {
		return false
	}
	m.Grid[p] = m.Private.Deck[p]%8 + 1
	m.Line = append(m.Line, p)
	if len(m.Line) == 2 {
		if m.Grid[m.Line[0]] == m.Grid[p] {
			for _, j := range m.Line {
				m.Boxes[j] = i + 1
			}
			m.Points[i]++
			m.Line = nil
			m.Note = "A match! Go again"
			if m.Points[0]+m.Points[1] == 8 {
				m.Finish()
			}
		} else {
			m.Note = "Different cards"
			m.Reveal = true
		}
	}
	return true
}

var Game = engine.Rules{Setup: setupMemory, Play: memory}
