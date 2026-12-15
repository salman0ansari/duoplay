package blocks

import (
	"duoplay/internal/engine"
	"math/rand/v2"
)

func setup(m *engine.Match) {
	a := &engine.Arena{Delay: 40}
	m.Live = a
	for i := range 2 {
		a.Fields[i] = make([]int, 128)
		spawn(a, i)
	}
}
func control(m *engine.Match, i int, c engine.Command) bool {
	a := m.Live
	k := c.Piece
	return move(a, i, k)
}
func tick(m *engine.Match) {
	a := m.Live
	if a.Frame%10 == 0 {
		fall(m)
	}
}

// The same shape offsets are sent to both clients for the active piece.
var Shapes = [][]int{{0, 1, 2, 3}, {0, 8, 16, 24}, {0, 1, 8, 9}, {0, 1, 2, 9}, {0, 8, 9, 16}, {1, 8, 9, 10}, {1, 8, 9, 17}}

func spawn(a *engine.Arena, i int) {
	a.Players[i] = engine.Vec{X: 2, Y: 0}
	a.Shape[i] = rand.IntN(len(Shapes))
	a.Trails[i] = Shapes[a.Shape[i]]
}
func fits(a *engine.Arena, i, x, y, k int) bool {
	for _, p := range Shapes[k] {
		if x < 0 || x+p%8 >= 8 || y+p/8 >= 16 || a.Fields[i][y*8+x+p] != 0 {
			return false
		}
	}
	return true
}
func move(a *engine.Arena, i, n int) bool {
	x, y, k := int(a.Players[i].X), int(a.Players[i].Y), a.Shape[i]
	switch n {
	case -1, 1:
		x += n
	case 0:
		if k < 2 {
			k = 1 - k
		} else if k >= 3 {
			k = 3 + (k-2)%4
		}
	case 2:
		for fits(a, i, x, y+1, k) {
			y++
		}
	default:
		return false
	}
	if !fits(a, i, x, y, k) {
		return false
	}
	a.Players[i] = engine.Vec{X: float64(x), Y: float64(y)}
	a.Shape[i] = k
	a.Trails[i] = Shapes[k]
	return true
}
func fall(m *engine.Match) {
	a := m.Live
	var dead [2]bool
	var cleared [2]int
	for i, f := range a.Fields {
		x, y := int(a.Players[i].X), int(a.Players[i].Y)
		if fits(a, i, x, y+1, a.Shape[i]) {
			a.Players[i].Y++
			continue
		}
		for _, p := range a.Trails[i] {
			f[y*8+x+p] = 1
		}
		for row := 15; row >= 0; row-- {
			full := true
			for _, v := range f[row*8 : row*8+8] {
				if v == 0 {
					full = false
				}
			}
			if full {
				copy(f[8:], f[:row*8])
				clear(f[:8])
				row++
				m.Points[i]++
				cleared[i]++
			}
		}
		spawn(a, i)
	}
	for i, f := range a.Fields {
		for range cleared[1-i] {
			for _, v := range f[:8] {
				if v != 0 {
					dead[i] = true
				}
			}
			copy(f, f[8:])
			hole := rand.IntN(8)
			for j := range 8 {
				f[120+j] = 2
			}
			f[120+hole] = 0
		}
		if !fits(a, i, int(a.Players[i].X), int(a.Players[i].Y), a.Shape[i]) {
			dead[i] = true
		}
	}
	m.Eliminate(dead)
}

var Game = engine.LiveRules{Rules: engine.Rules{Setup: setup, Play: engine.Ready}, Input: control, Step: tick}
