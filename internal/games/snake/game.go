package snake

import (
	"duoplay/internal/engine"
	"math/rand/v2"
)

func setup(m *engine.Match) {
	a := &engine.Arena{Delay: 40}
	m.Live = a
	a.Trails = [2][]int{{83, 82, 81}, {316, 317, 318}}
	a.Direction = [2]int{1, -1}
	a.Pending = a.Direction
	a.Ball = engine.Vec{X: 10, Y: 10}
}
func control(m *engine.Match, i int, c engine.Command) bool {
	a := m.Live
	k := c.Piece
	if k != 1 && k != -1 && k != 20 && k != -20 || k == -a.Direction[i] {
		return false
	}
	a.Pending[i] = k
	return true
}
func tick(m *engine.Match) {
	a := m.Live
	if a.Frame%4 == 0 {
		crawl(m)
	}
}
func crawl(m *engine.Match) {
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
	m.Eliminate(dead)
	if eat {
		for _, n := range rand.Perm(400) {
			if !used[n] {
				a.Ball = engine.Vec{X: float64(n % 20), Y: float64(n / 20)}
				return
			}
		}
		m.Finish()
	}
}

var Game = engine.LiveRules{Rules: engine.Rules{Setup: setup, Play: engine.Ready}, Input: control, Step: tick}
