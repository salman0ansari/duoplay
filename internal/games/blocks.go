package games

import "math/rand/v2"

// The same shape offsets are sent to both clients for the active piece.
var shapes = [][]int{{0, 1, 2, 3}, {0, 8, 16, 24}, {0, 1, 8, 9}, {0, 1, 2, 9}, {0, 8, 9, 16}, {1, 8, 9, 10}, {1, 8, 9, 17}}

func (a *Arena) spawn(i int) {
	a.Players[i] = Vec{2, 0}
	a.Shape[i] = rand.IntN(len(shapes))
	a.Trails[i] = shapes[a.Shape[i]]
}
func (a *Arena) fits(i, x, y, k int) bool {
	for _, p := range shapes[k] {
		if x < 0 || x+p%8 >= 8 || y+p/8 >= 16 || a.Fields[i][y*8+x+p] != 0 {
			return false
		}
	}
	return true
}
func (a *Arena) move(i, n int) bool {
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
		for a.fits(i, x, y+1, k) {
			y++
		}
	default:
		return false
	}
	if !a.fits(i, x, y, k) {
		return false
	}
	a.Players[i] = Vec{float64(x), float64(y)}
	a.Shape[i] = k
	a.Trails[i] = shapes[k]
	return true
}
func (m *Match) fall() {
	a := m.Live
	var dead [2]bool
	var cleared [2]int
	for i, f := range a.Fields {
		x, y := int(a.Players[i].X), int(a.Players[i].Y)
		if a.fits(i, x, y+1, a.Shape[i]) {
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
		a.spawn(i)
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
		if !a.fits(i, int(a.Players[i].X), int(a.Players[i].Y), a.Shape[i]) {
			dead[i] = true
		}
	}
	m.eliminate(dead)
}
