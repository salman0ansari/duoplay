package archery

import (
	"duoplay/internal/engine"
	"math"
)

func setup(m *engine.Match) {
	a := &engine.Arena{Delay: 40}
	m.Live = a
	a.Ball = engine.Vec{X: 50, Y: 50}
}
func control(m *engine.Match, i int, c engine.Command) bool {
	a := m.Live
	k := c.Piece
	if a.Boost[i] > 0 || k != 0 || c.Stroke.XY[0] < 0 || c.Stroke.XY[0] > 100 || c.Stroke.XY[1] < 0 || c.Stroke.XY[1] > 100 {
		return false
	}
	m.Points[i] += max(0, 10-int(math.Hypot(a.Ball.X-float64(c.Stroke.XY[0]), a.Ball.Y-float64(c.Stroke.XY[1]))/2))
	a.Boost[i] = 14
	return true
}
func tick(m *engine.Match) {
	a := m.Live
	t := float64(a.Frame)
	a.Ball = engine.Vec{X: 50 + 34*math.Sin(t*.063), Y: 50 + 30*math.Cos(t*.094)}
	if a.Frame >= 900 {
		m.Finish()
	}
}

var Game = engine.LiveRules{Rules: engine.Rules{Setup: setup, Play: engine.Ready}, Input: control, Step: tick}
