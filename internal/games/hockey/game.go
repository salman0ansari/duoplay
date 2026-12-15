package hockey

import (
	"duoplay/internal/engine"
	"duoplay/internal/engine/physics"
)

func setupHockey(m *engine.Match) {
	pads := [2][2]float64{{300, 733}, {300, 107}}
	m.Rink = &physics.Rink{Pads: pads, Targets: pads, X: 300, Y: 420, VX: 3.3, VY: 5.5, Delay: 75}
	if m.Turn == 1 {
		m.Rink.VY *= -1
	}
}
func readyHockey(m *engine.Match, i int, c engine.Command) bool {
	if c.Action != "ready" || m.Locked[i] {
		return false
	}
	m.Locked[i] = true
	return true
}

var Game = engine.Rules{Setup: setupHockey, Play: readyHockey}
