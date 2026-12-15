package connect

import (
	"duoplay/internal/engine"
	"slices"
)

func Drop(m *engine.Match, col int) bool {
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
		m.Winner = engine.Tie
	} else {
		m.Pass()
	}
	return true
}

func play(m *engine.Match, i int, c engine.Command) bool {
	return i == m.Turn && c.Action == "drop" && Drop(m, c.Piece)
}

var Game = engine.Rules{Play: play}
