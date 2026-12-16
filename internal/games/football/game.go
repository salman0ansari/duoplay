package football

import (
	"duoplay/internal/engine"
	"duoplay/internal/engine/field"
	"math"
)

var Game = engine.LiveRules{Rules: engine.Rules{Setup: field.Serve, Play: engine.Ready}, Input: field.Input, Step: func(m *engine.Match) {
	a := m.Live
	for i := range 2 {
		p := &a.Players[i]
		field.Move(&p.Y, a.Pending[i])
		field.Move(&p.X, a.Direction[i])
		dx, dy := a.Ball.X-p.X, a.Ball.Y-p.Y
		d := math.Hypot(dx, dy)
		if d > 0 && d < 9 {
			a.Velocity = engine.Vec{X: dx / d * 3.7, Y: dy / d * 3.7}
			a.Ball = engine.Vec{X: p.X + dx/d*9, Y: p.Y + dy/d*9}
		}
	}
	field.Advance(m, 19)
}}
