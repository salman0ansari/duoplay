package chain

import (
	"duoplay/internal/engine"
)

func neighbors(p int) []int {
	var out []int
	if p >= 6 {
		out = append(out, p-6)
	}
	if p < 30 {
		out = append(out, p+6)
	}
	if p%6 > 0 {
		out = append(out, p-1)
	}
	if p%6 < 5 {
		out = append(out, p+1)
	}
	return out
}
func chain(m *engine.Match, i int, c engine.Command) bool {
	p := c.Piece
	sign := 1 - 2*i
	if c.Action != "charge" || i != m.Turn || p < 0 || p >= 36 || m.Grid[p]*sign < 0 {
		return false
	}
	q := []int{p}
	m.Line = nil
	for len(q) > 0 {
		p, q = q[0], q[1:]
		n := m.Grid[p] * sign
		if n < 0 {
			n = -n
		}
		n++
		adjacent := neighbors(p)
		if n >= len(adjacent) {
			n -= len(adjacent)
			q = append(q, adjacent...)
			m.Line = append(m.Line, p)
		}
		m.Grid[p] = sign * n
		m.Points = [2]int{}
		for _, v := range m.Grid {
			if v > 0 {
				m.Points[0] += v
			} else {
				m.Points[1] -= v
			}
		}
		if m.Step >= 2 && m.Points[1-i] == 0 {
			m.Winner = i
			break
		}
		// Resolve a saturated, repeating configuration without looping forever.
		if len(m.Line) > 512 {
			m.Points[i] += len(q)
			m.Finish()
			break
		}
	}
	m.Step++
	m.Pass()
	return true
}

var Game = engine.Rules{Play: chain}
