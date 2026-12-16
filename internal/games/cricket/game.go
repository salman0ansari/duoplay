package cricket

import (
	"duoplay/internal/engine"
	"fmt"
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

	if c.Piece < 1 || c.Piece > 6 {
		return false
	}

	m.Private.Choices[i] = v
	m.Locked[i] = true
	if !m.Locked[1-i] {
		return true
	}
	a := m.Private.Choices
	m.Reveal = true

	m.Grid[0]++
	if a[0] == a[1] {
		m.Note = "Out!"
	} else {
		runs, _ := strconv.Atoi(a[m.Turn])
		m.Points[m.Turn] += runs
		m.Note = fmt.Sprintf("%d runs", runs)
	}
	if m.Grid[1] == 1 && m.Points[m.Turn] > m.Points[1-m.Turn] {
		m.Finish()
	} else if a[0] == a[1] || m.Grid[0] == 6 {
		if m.Grid[1] == 1 {
			m.Finish()
		} else {
			m.Pass()
			m.Grid[1] = 1
			m.Grid[0] = 0
			m.Note += " · Change innings"
		}
	}
	return true
}

var Game = engine.Rules{Play: duel}
