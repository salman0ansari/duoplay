package games

import (
	"slices"
)

func (m *Match) Drop(col int) bool {
	if col < 0 || col >= 7 || m.Grid[col] != 0 {
		return false
	}
	row := 5
	for m.Grid[row*7+col] != 0 {
		row--
	}
	m.Grid[row*7+col] = m.Turn + 1
	for _, d := range [][2]int{{1, 0}, {0, 1}, {1, 1}, {1, -1}} {
		line := []int{row*7 + col}
		for _, dir := range []int{-1, 1} {
			for k := dir; ; k += dir {
				x, y := col+d[0]*k, row+d[1]*k
				if x < 0 || y < 0 || x >= 7 || y >= 6 || m.Grid[y*7+x] != m.Turn+1 {
					break
				}
				line = append(line, y*7+x)
			}
		}
		if len(line) >= 4 {
			m.Line = line
			m.Winner = m.Turn
			return true
		}
	}
	if !slices.Contains(m.Grid[:], 0) {
		m.Winner = Tie
	} else {
		m.Pass()
	}
	return true
}

// Edges 0–19 are horizontal. Edges 20–39 are vertical.
func (m *Match) Edge(e int) bool {
	if e < 0 || e >= 40 || m.Grid[e] != 0 {
		return false
	}
	m.Grid[e] = m.Turn + 1
	scored := false
	for i, owner := range m.Boxes {
		left := 20 + i + i/4
		if owner == 0 && m.Grid[i] != 0 && m.Grid[i+4] != 0 && m.Grid[left] != 0 && m.Grid[left+1] != 0 {
			m.Boxes[i] = m.Turn + 1
			m.Points[m.Turn]++
			scored = true
		}
	}
	if !scored {
		m.Pass()
	}
	if m.Points[0]+m.Points[1] == 16 {
		m.finish()
	}
	return true
}
