package games

import "math"

type Vec struct{ X, Y float64 }
type Course struct {
	Balls   [2]Vec
	Cup     Vec
	Bumpers []Vec
	Strokes [2]int
	Path    []Vec
	Player  int
}

func course(m *Match) {
	m.Golf = &Course{Balls: [2]Vec{{50, 88}, {50, 88}}, Cup: Vec{float64(20 + 30*m.Step), 12}, Bumpers: [][]Vec{{{42, 50}}, {{30, 38}, {70, 60}}, {{65, 30}, {42, 62}, {22, 34}}}[m.Step]}
}
func (m *Match) putt(i int, c Command) bool {
	if i != m.Turn || c.Action != "putt" {
		return false
	}
	x, y := c.Stroke.XY[0], c.Stroke.XY[1]
	v := Vec{float64(x) / 25, float64(y) / 25}
	speed := math.Hypot(v.X, v.Y)
	if speed < 0.04 || speed > 4.05 {
		return false
	}
	g := m.Golf
	b := g.Balls[i]
	g.Path = []Vec{b}
	g.Player = i
	g.Strokes[i]++
	sunk := false
	for n := 0; n < 180; n++ {
		b.X += v.X
		b.Y += v.Y
		if b.X < 2 || b.X > 98 {
			b.X = max(2, min(98, b.X))
			v.X *= -.83
		}
		if b.Y < 2 || b.Y > 98 {
			b.Y = max(2, min(98, b.Y))
			v.Y *= -.83
		}
		for _, o := range g.Bumpers {
			dx, dy := b.X-o.X, b.Y-o.Y
			d := math.Hypot(dx, dy)
			if d < 10 && d > 0 {
				dx /= d
				dy /= d
				b = Vec{o.X + 10*dx, o.Y + 10*dy}
				dot := v.X*dx + v.Y*dy
				v.X -= 1.9 * dot * dx
				v.Y -= 1.9 * dot * dy
			}
		}
		if math.Hypot(b.X-g.Cup.X, b.Y-g.Cup.Y) < 5 {
			b = g.Cup
			sunk = true
		}
		g.Path = append(g.Path, b)
		v.X *= .967
		v.Y *= .967
		if sunk || math.Hypot(v.X, v.Y) < .02 {
			break
		}
	}
	g.Balls[i] = b
	if sunk || g.Strokes[i] >= 8 {
		m.Locked[i] = true
		if sunk {
			m.Points[i] += 9 - g.Strokes[i]
		}
	}
	if !m.Locked[1-i] {
		m.Pass()
	}
	if m.Locked == [2]bool{true, true} {
		if m.Step == 2 {
			m.finish()
		} else {
			m.Step++
			course(m)
			m.Locked = [2]bool{}
			m.Turn = m.Step % 2
		}
	}
	return true
}
