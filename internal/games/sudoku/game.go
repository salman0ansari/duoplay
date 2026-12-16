package sudoku

import (
	"duoplay/internal/engine"
	"math/rand/v2"
	"slices"
)

var Game = engine.Rules{Setup: setup, Play: play}

func setup(m *engine.Match) {
	const puzzle = "530070000600195000098000060800060003400803001700020006060000280000419005000080079"
	const answer = "534678912672195348198342567859761423426853791713924856961537284287419635345286179"
	digits := rand.Perm(9)
	for i := range len(puzzle) {
		v := digits[answer[i]-'1'] + 1
		m.Private.Deck = append(m.Private.Deck, v)
		if puzzle[i] == '0' {
			v = 0
		}
		m.Line = append(m.Line, v)
	}
}
func play(m *engine.Match, i int, c engine.Command) bool {
	n := c.Piece
	if c.Action != "play" || n < 0 || n >= 81 || m.Line[n] != 0 {
		return false
	}
	if c.Stroke.XY[0] != m.Private.Deck[n] {
		m.Note = "Try another digit"
		return true
	}
	m.Line[n] = m.Private.Deck[n]
	m.Points[i]++
	m.Note = ""
	if !slices.Contains(m.Line, 0) {
		m.Winner = engine.Tie
		m.Note = "Grid complete!"
	}
	return true
}
