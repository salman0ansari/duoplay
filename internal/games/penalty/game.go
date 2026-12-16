package penalty

import (
	"duoplay/internal/engine"
	"strconv"
)

func duel(m *engine.Match, i int, c engine.Command) bool {
	if m.Reveal {
		if c.Action != "next" {
			return false
		}
		m.Step++
		m.Reveal = false
		m.Locked = [2]bool{}
		m.Private.Choices = [2]string{}
		m.Note = ""

		return true
	}
	if c.Action != "answer" || m.Locked[i] {
		return false
	}
	v := strconv.Itoa(c.Piece)

	if c.Piece < 0 || c.Piece > 2 {
		return false
	}

	m.Private.Choices[i] = v
	m.Locked[i] = true
	if !m.Locked[1-i] {
		return true
	}
	a := m.Private.Choices
	m.Reveal = true

	m.Note = "Saved!"
	if a[0] != a[1] {
		m.Points[m.Turn]++
		m.Note = "Goal!"
	}
	m.Pass()
	if m.Step == 9 {
		m.Finish()
	}
	return true
}

var Game = engine.Rules{Play: duel}
