package foosball

import (
	"duoplay/internal/engine"
	"duoplay/internal/engine/field"
)

var Game = engine.LiveRules{Rules: engine.Rules{Setup: field.Serve, Play: engine.Ready}, Input: field.Input, Step: func(m *engine.Match) {
	a := m.Live
	for i := range 2 {
		p := &a.Players[i]
		field.Move(&p.Y, max(32, min(68, a.Pending[i])))
		for _, x := range []float64{10, 58} {
			if i == 1 {
				x = 100 - x
			}
			for j := -1; j <= 1; j++ {
				field.Bounce(a, i, x, p.Y+float64(j*28), 6)
			}
		}
	}
	field.Advance(m, 19)
}}
