package games

import "math/rand/v2"

func setupMemory(m *Match) {
	m.Private.Deck = rand.Perm(16)
}
func (m *Match) memory(i int, c Command) bool {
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
				m.finish()
			}
		} else {
			m.Note = "Different cards"
			m.Reveal = true
		}
	}
	return true
}
