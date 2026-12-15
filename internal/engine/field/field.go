// Package field shares ball integration and goal resets across the court games.
package field

import (
	"duoplay/internal/engine"
	"math"
)

func Serve(m *engine.Match) {
	m.Live = &engine.Arena{Delay: 30, Ball: engine.Vec{X: 50, Y: 50}, Velocity: engine.Vec{X: float64(1-2*m.Turn) * 1.9, Y: 1.2}, Players: [2]engine.Vec{{X: 15, Y: 50}, {X: 85, Y: 50}}, Pending: [2]int{50, 50}, Direction: [2]int{15, 85}}
}
func Input(m *engine.Match, i int, c engine.Command) bool {
	x, y := c.Stroke.XY[0], c.Stroke.XY[1]
	if x < 0 || x > 100 || y < 0 || y > 100 {
		return false
	}
	m.Live.Pending[i] = max(4, min(96, y))
	m.Live.Direction[i] = max(4, min(96, x))
	return true
}
func Move(p *float64, to int) { *p += max(-3, min(3, float64(to)-*p)) }
func Bounce(a *engine.Arena, i int, x, y, r float64) {
	b, v := &a.Ball, &a.Velocity
	if math.Abs(b.X-x) > 5 || math.Abs(b.Y-y) > r || v.X*float64(1-2*i) >= 0 {
		return
	}
	v.X = float64(1-2*i) * min(3.8, math.Abs(v.X)+.18)
	v.Y = 3 * (b.Y - y) / r
}
func Advance(m *engine.Match, halfGoal float64) {
	a := m.Live
	b, v := &a.Ball, &a.Velocity
	b.X += v.X
	b.Y += v.Y
	if b.Y < 2 || b.Y > 98 {
		v.Y *= -1
		b.Y = max(2, min(98, b.Y))
	}
	if b.X <= 1 || b.X >= 99 {
		if math.Abs(b.Y-50) > halfGoal {
			v.X *= -1
			b.X = max(2, min(98, b.X))
			return
		}
		i := 0
		if b.X <= 1 {
			i = 1
		}
		m.Points[i]++
		if m.Points[i] >= 5 {
			m.Winner = i
			return
		}
		m.Turn = 1 - i
		frame := a.Frame
		Serve(m)
		m.Live.Frame = frame
	}
	if a.Frame >= 2400 {
		m.Finish()
	}
}
