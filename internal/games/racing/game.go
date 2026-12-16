package racing

import (
	"duoplay/internal/engine"
)

func setup(m *engine.Match) {
	a := &engine.Arena{Delay: 40}
	m.Live = a
	a.Players = [2]engine.Vec{{X: 1, Y: 0}, {X: 1, Y: 0}}
}
func control(m *engine.Match, i int, c engine.Command) bool {
	a := m.Live
	k := c.Piece
	if k < 0 || k > 2 {
		return false
	}
	a.Players[i].X = float64(k)
	return true
}
func tick(m *engine.Match) {
	a := m.Live
	for i := range 2 {
		p := &a.Players[i]
		speed := 1.
		if a.Boost[i] > 0 {
			speed = 1.7
		}
		old := int(p.Y) / 50
		p.Y += speed
		gate := int(p.Y) / 50
		if gate > old {
			lane := (gate*gate + gate/3 + 1) % 3
			if int(p.X) == lane {
				a.Boost[i] = 0
				a.Direction[i] = 12
			} else if gate%3 == 0 && int(p.X) == (lane+1)%3 {
				a.Boost[i] = 40
			}
		}
		if a.Direction[i] > 0 {
			a.Direction[i]--
			p.Y -= speed
			if gate > old {
				p.Y = float64(gate * 50)
			}
		}
		m.Points[i] = int(p.Y)
	}
	if max(m.Points[0], m.Points[1]) >= 1000 {
		m.Finish()
	}
}

var Game = engine.LiveRules{Rules: engine.Rules{Setup: setup, Play: engine.Ready}, Input: control, Step: tick}
