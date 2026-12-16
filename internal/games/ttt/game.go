package ttt

import (
	"duoplay/internal/engine"
	"slices"
)

var winningMarks = [8][3]int{
	{0, 1, 2}, {3, 4, 5}, {6, 7, 8},
	{0, 3, 6}, {1, 4, 7}, {2, 5, 8},
	{0, 4, 8}, {2, 4, 6},
}

func mark(m *engine.Match, cell int) bool {
	if cell < 0 || cell >= 9 || m.Grid[cell] != 0 {
		return false
	}
	piece := m.Turn + 1
	m.Grid[cell] = piece
	for _, line := range winningMarks {
		if m.Grid[line[0]] == piece && m.Grid[line[1]] == piece && m.Grid[line[2]] == piece {
			m.Line = slices.Clone(line[:])
			m.Winner = m.Turn
			return true
		}
	}
	if slices.Contains(m.Grid[:9], 0) {
		m.Pass()
	} else {
		m.Winner = engine.Tie
	}
	return true
}

func play(m *engine.Match, i int, c engine.Command) bool {
	return i == m.Turn && c.Action == "mark" && mark(m, c.Piece)
}

var Game = engine.Rules{Play: play}
