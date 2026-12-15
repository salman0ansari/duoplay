package games

import (
	"math"
	"math/rand/v2"
)

// Coordinates use a 100-unit square. Snake and blocks use integer cells.
type Arena struct {
	Frame              int
	Players            [2]Vec
	Ball, Velocity     Vec
	Trails             [2][]int
	Direction, Pending [2]int
	Fields             [2][]int
	Shape              [2]int
	Delay              int
	Boost              [2]int
}

func arena(m *Match) {
	a := &Arena{Delay: 40}
	m.Live = a
	switch m.Game {
	case "snake":
		a.Trails = [2][]int{{83, 82, 81}, {316, 317, 318}}
		a.Direction = [2]int{1, -1}
		a.Pending = a.Direction
		a.Ball = Vec{10, 10}
	case "racing":
		a.Players = [2]Vec{{1, 0}, {1, 0}}
	case "badminton":
		a.serve(0)
	case "blocks":
		for i := range 2 {
			a.Fields[i] = make([]int, 128)
			a.spawn(i)
		}
	case "archery":
		a.Ball = Vec{50, 50}
	}
}
func (m *Match) ready(i int, c Command) bool {
	if c.Action != "ready" || m.Locked[i] {
		return false
	}
	m.Locked[i] = true
	return true
}
func (m *Match) Control(i int, c Command) bool {
	a := m.Live
	if i < 0 || i > 1 || a == nil || m.Winner >= 0 || m.Locked != [2]bool{true, true} || a.Delay > 0 {
		return false
	}
	k := c.Piece
	switch m.Game {
	case "snake":
		if k != 1 && k != -1 && k != 20 && k != -20 || k == -a.Direction[i] {
			return false
		}
		a.Pending[i] = k
	case "racing":
		if k < 0 || k > 2 {
			return false
		}
		a.Players[i].X = float64(k)
	case "badminton":
		if k < 0 || k > 100 {
			return false
		}
		a.Pending[i] = k
	case "archery":
		if a.Boost[i] > 0 || k != 0 || c.Stroke.XY[0] < 0 || c.Stroke.XY[0] > 100 || c.Stroke.XY[1] < 0 || c.Stroke.XY[1] > 100 {
			return false
		}
		m.Points[i] += max(0, 10-int(math.Hypot(a.Ball.X-float64(c.Stroke.XY[0]), a.Ball.Y-float64(c.Stroke.XY[1]))/2))
		a.Boost[i] = 14
	case "blocks":
		return a.move(i, k)
	}
	return true
}
func (a *Arena) serve(i int) {
	a.Players = [2]Vec{{20, 80}, {80, 80}}
	a.Pending = [2]int{20, 80}
	a.Delay = 24
	a.Ball = Vec{a.Players[i].X, 65}
	a.Velocity = Vec{float64(2 - 4*i), -5}
}
func (m *Match) Tick() {
	a := m.Live
	if a.Delay > 0 {
		a.Delay--
		return
	}
	a.Frame++
	for i := range 2 {
		if a.Boost[i] > 0 {
			a.Boost[i]--
		}
	}
	switch m.Game {
	case "snake":
		if a.Frame%4 == 0 {
			m.crawl()
		}
	case "blocks":
		if a.Frame%10 == 0 {
			m.fall()
		}
	case "archery":
		t := float64(a.Frame)
		a.Ball = Vec{50 + 34*math.Sin(t*.063), 50 + 30*math.Cos(t*.094)}
		if a.Frame >= 900 {
			m.finish()
		}
	case "racing":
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
			m.finish()
		}
	case "badminton":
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
			a.serve(winner)
		}
	}
}
func (m *Match) eliminate(dead [2]bool) {
	if dead[0] && dead[1] {
		m.Winner = Tie
	} else if dead[0] {
		m.Winner = 1
	} else if dead[1] {
		m.Winner = 0
	}
}
func (m *Match) crawl() {
	a := m.Live
	var used [400]bool
	var dead [2]bool
	for _, body := range a.Trails {
		for _, v := range body {
			used[v] = true
		}
	}
	food := int(a.Ball.Y)*20 + int(a.Ball.X)
	eat := false
	for i, t := range a.Trails {
		d := a.Pending[i]
		a.Direction[i] = d
		h := t[0] + d
		if h < 0 || h >= 400 || used[h] || d == 1 && h%20 == 0 || d == -1 && h%20 == 19 {
			dead[i] = true
			continue
		}
		if h == food {
			m.Points[i]++
			eat = true
		} else {
			t = t[:len(t)-1]
		}
		a.Trails[i] = append([]int{h}, t...)
		used[h] = true
	}
	if a.Trails[0][0] == a.Trails[1][0] {
		dead = [2]bool{true, true}
	}
	m.eliminate(dead)
	if eat {
		for _, n := range rand.Perm(400) {
			if !used[n] {
				a.Ball = Vec{float64(n % 20), float64(n / 20)}
				return
			}
		}
		m.finish()
	}
}
