package blink

import (
	"duoplay/internal/engine"
	"math/rand/v2"
	"time"
)

func flash(m *engine.Match) {
	m.Line = append(m.Line, rand.IntN(4))
	m.Locked = [2]bool{}
	m.Grid[0] = 0
	m.Grid[1] = 0
	m.Reveal = false
	m.Until = time.Now().UnixMilli() + int64(600+len(m.Line)*640)
}

var Game = engine.Rules{Setup: func(m *engine.Match) { m.Reveal = true; m.Line = []int{rand.IntN(4), rand.IntN(4)} }, Play: func(m *engine.Match, i int, c engine.Command) bool {
	if m.Reveal {
		if c.Action != "next" {
			return false
		}
		flash(m)
		return true
	}
	if c.Action != "answer" || m.Locked[i] || c.Piece < 0 || c.Piece >= 4 || time.Now().UnixMilli() < m.Until {
		return false
	}
	if m.Line[m.Grid[i]] != c.Piece {
		m.Locked[i] = true
	} else {
		m.Grid[i]++
		if m.Grid[i] == len(m.Line) {
			m.Locked[i] = true
			m.Points[i]++
		}
	}
	if m.Locked[0] && m.Locked[1] {
		m.Step++
		m.Reveal = true
		if m.Step >= 6 {
			m.Finish()
		}
	}
	return true
}}
