package badminton

import (
	"duoplay/internal/engine"
	"math"
)

func setup(m *engine.Match) {
	a := &engine.Arena{Delay: 40}
	m.Live = a
	serve(a, 0)
}
func control(m *engine.Match, i int, c engine.Command) bool {
	a := m.Live
	k := c.Piece
	if k < 0 || k > 100 {
		return false
	}
	a.Pending[i] = k
	return true
}
func tick(m *engine.Match) {
	a := m.Live
	for i := range 2 {
		p := &a.Players[i]
		p.X += max(-3, min(3, float64(a.Pending[i])-p.X))
		p.X = max(5+50*float64(i), min(45+50*float64(i), p.X))
	}
	b, v := &a.Ball, &a.Velocity
	b.X += v.X
	b.Y += v.Y
	v.Y += .28
	if b.X < 2 || b.X > 98 {
		v.X *= -1
	}
	side := 0
	if b.X >= 50 {
		side = 1
	}
	if b.Y >= 65 && b.Y <= 80 && v.Y > 0 && math.Abs(b.X-a.Players[side].X) < 9 {
		v.Y = -5
		v.X = float64(1-2*side) * (1.25 + math.Abs(b.X-a.Players[side].X)*.18)
	}
	if b.Y > 88 || math.Abs(b.X-50) < 1.6 && b.Y > 57 {
		winner := 1 - side
		m.Points[winner]++
		if m.Points[winner] == 5 {
			m.Winner = winner
		}
		serve(a, winner)
	}
}
func serve(a *engine.Arena, i int) {
	a.Players = [2]engine.Vec{{X: 20, Y: 80}, {X: 80, Y: 80}}
	a.Pending = [2]int{20, 80}
	a.Delay = 24
	a.Ball = engine.Vec{X: a.Players[i].X, Y: 65}
	a.Velocity = engine.Vec{X: float64(2 - 4*i), Y: -5}
}

var Game = engine.LiveRules{Rules: engine.Rules{Setup: setup, Play: engine.Ready}, Input: control, Step: tick}
