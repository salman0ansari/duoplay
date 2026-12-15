package ludo

import (
	"duoplay/internal/engine"
)

func setupLudo(m *engine.Match) {
	for p := range m.Pieces {
		for i := range m.Pieces[p] {
			m.Pieces[p][i] = -1
		}
	}
}
func rollLudo(m *engine.Match) {
	if m.Die == 6 {
		m.Sixes++
	} else {
		m.Sixes = 0
	}
	if m.Sixes == 3 {
		m.Note = "Three sixes · turn over"
		m.Pass()
		return
	}
	for i, v := range m.Pieces[m.Turn] {
		if (v >= 0 || m.Die == 6) && v+m.Die <= 56 {
			m.Legal = append(m.Legal, i)
		}
	}
	if len(m.Legal) == 0 {
		m.Note = "No move"
		if m.Die != 6 {
			m.Pass()
		}
	}
}
func moveLudo(m *engine.Match, i int) {
	m.Legal = nil
	p := &m.Pieces[m.Turn][i]
	if *p < 0 {
		*p = 0
	} else {
		*p += m.Die
	}
	bonus := m.Die == 6
	// Opposite starts are 26 cells apart. Starts and stars are safe.
	if *p < 51 && *p%13 != 0 && *p%13 != 8 {
		for j, v := range m.Pieces[1-m.Turn] {
			if v >= 0 && v < 51 && (v+26)%52 == *p {
				m.Pieces[1-m.Turn][j] = -1
				m.Note = "Captured!"
				bonus = true
			}
		}
	}
	if *p == 56 {
		m.Note = "Home!"
		bonus = true
		if m.Pieces[m.Turn] == [4]int{56, 56, 56, 56} {
			m.Winner = m.Turn
		}
	}
	if !bonus {
		m.Pass()
	}
}

var Game = engine.Rules{Setup: setupLudo, Roll: rollLudo, Move: moveLudo}
