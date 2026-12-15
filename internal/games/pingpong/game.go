package pingpong

import (
	"duoplay/internal/engine"
	"duoplay/internal/engine/field"
)

var Game = engine.LiveRules{Rules: engine.Rules{Setup: field.Serve, Play: engine.Ready}, Input: field.Input, Step: func(m *engine.Match) {
	a := m.Live
	for i := range 2 {
		p := &a.Players[i]
		p.X = float64(6 + 88*i)
		field.Move(&p.Y, a.Pending[i])
		field.Bounce(a, i, p.X, p.Y, 12)
	}
	field.Advance(m, 50)
}}
