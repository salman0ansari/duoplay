package games

import (
	"math"
)

type Rink struct {
	Pads, Targets [2][2]float64
	X, Y, VX, VY  float64
	Delay         int
}

func setupHockey(m *Match) {
	pads := [2][2]float64{{300, 733}, {300, 107}}
	m.Rink = &Rink{Pads: pads, Targets: pads, X: 300, Y: 420, VX: 3.3, VY: 5.5, Delay: 75}
	if m.Turn == 1 {
		m.Rink.VY *= -1
	}
}
func (m *Match) readyHockey(i int, c Command) bool {
	if c.Action != "ready" || m.Locked[i] {
		return false
	}
	m.Locked[i] = true
	return true
}
func (h *Rink) Advance() int {
	for i, p := range h.Pads {
		dx, dy := h.Targets[i][0]-p[0], h.Targets[i][1]-p[1]
		f := max(1, math.Hypot(dx, dy)/18)
		dx /= f
		dy /= f
		p[0] += dx
		p[1] += dy
		h.Pads[i] = p
		if h.Delay > 0 {
			continue
		}
		x, y := h.X-p[0], h.Y-p[1]
		d := math.Hypot(x, y)
		if d < 69 && d > 0 {
			x /= d
			y /= d
			h.X = p[0] + 69*x
			h.Y = p[1] + 69*y
			dot := (h.VX-dx)*x + (h.VY-dy)*y
			if dot < 0 {
				h.VX -= 1.94 * dot * x
				h.VY -= 1.94 * dot * y
			}
		}
	}
	if h.Delay > 0 {
		h.Delay--
		return -1
	}
	speed := math.Hypot(h.VX, h.VY)
	if speed < 1 {
		h.VX = 2
		h.VY = 4
	}
	f := max(1.001, speed/16)
	h.VX /= f
	h.VY /= f
	h.X += h.VX
	h.Y += h.VY
	if h.X < 26 || h.X > 574 {
		h.X = max(26, min(574, h.X))
		h.VX *= -1
	}
	if h.Y < 26 || h.Y > 814 {
		if h.X > 194 && h.X < 406 {
			scorer := 0
			if h.Y > 420 {
				scorer = 1
			}
			h.X, h.Y, h.VX, h.VY, h.Delay = 300, 420, -3.4, 5.4*float64(2*scorer-1), 65
			return scorer
		}
		h.Y = max(26, min(814, h.Y))
		h.VY *= -1
	}
	return -1
}
