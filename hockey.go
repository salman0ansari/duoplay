package main

import (
	"math"
	"time"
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
func (r *Room) skate(i int, c Command) bool {
	if r.Game != "hockey" || r.Winner >= 0 || r.Round != c.Round || !r.Online[0] || !r.Online[1] {
		return false
	}
	x, y := float64(c.Stroke.XY[0]), float64(c.Stroke.XY[1])
	if x < 0 || x > 600 || y < 0 || y > 840 {
		return false
	}
	start := float64(420 * (1 - i))
	r.Rink.Targets[i] = [2]float64{max(43, min(557, x)), max(start+43, min(start+377, y))}
	return true
}
func (h *Rink) advance() int {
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

// One loop per active rink. Frames are transient. Only goals checkpoint to disk.
func (r *Room) hockeyActive() bool {
	return r.Game == "hockey" && r.Winner < 0 && r.Online == [2]bool{true, true} && r.Locked == [2]bool{true, true}
}
func (r *Room) startHockey() {
	if !r.hockeyActive() || r.skating {
		return
	}
	r.skating = true
	go func() {
		ticker := time.NewTicker(time.Second / 60)
		defer ticker.Stop()
		frame := 0
		for range ticker.C {
			r.update.Lock()
			if !r.hockeyActive() {
				r.skating = false
				r.update.Unlock()
				return
			}
			frame++
			if i := r.Rink.advance(); i >= 0 {
				r.Points[i]++
				r.Rev++
				if r.Points[i] >= 5 {
					r.Winner = i
					r.Score[i]++
					r.record()
				}
				r.persist()
				r.emit(nil)
			} else if frame%2 == 0 {
				r.emit(map[string]any{"Ice": r.Rink})
			}
			r.update.Unlock()
		}
	}()
}
