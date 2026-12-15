package platform

import "duoplay/internal/engine"

var Game = engine.LiveRules{Rules: engine.Rules{Setup: func(m *engine.Match) {
	m.Live = &engine.Arena{Delay: 30, Players: [2]engine.Vec{{X: 7, Y: 90}, {X: 14, Y: 90}}}
	m.Line = []int{0, 28, 90, 26, 49, 73, 52, 75, 56, 75, 100, 39}
}, Play: engine.Ready}, Input: func(m *engine.Match, i int, c engine.Command) bool {
	a := m.Live
	switch c.Piece {
	case -1, 0, 1:
		a.Direction[i] = c.Piece
	case 2:
		if a.Pending[i] != 0 {
			return false
		}
		a.Pending[i] = -7
	default:
		return false
	}
	return true
}, Step: func(m *engine.Match) {
	a := m.Live
	for i := range 2 {
		p := &a.Players[i]
		p.X = max(2, min(98, p.X+float64(a.Direction[i])*1.6))
		before := p.Y
		p.Y += float64(a.Pending[i])
		a.Pending[i]++
		for j := 0; j < len(m.Line); j += 3 {
			y := float64(m.Line[j+2])
			if before <= y && p.Y >= y && p.X >= float64(m.Line[j]) && p.X <= float64(m.Line[j+1]) {
				p.Y = y
				a.Pending[i] = 0
			}
		}
		if p.Y > 104 {
			*p = engine.Vec{X: 8, Y: 90}
			a.Pending[i] = 0
			a.Direction[i] = 0
		}
		m.Points[i] = 0
		if p.Y == 39 && p.X >= 82 {
			m.Points[i] = 1
		}
	}
	if m.Points[0]+m.Points[1] == 2 {
		m.Winner = engine.Tie
		m.Note = "Both home!"
	}
}}
