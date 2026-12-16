package crossword

import (
	"duoplay/internal/engine"
	"math/rand/v2"
	"slices"
	"strings"
)

var Game = engine.Rules{Setup: setup, Play: play}
var squares = [][]string{
	{"BALLAREALEADLADY", "Round sports equipment", "Surface measure", "Guide the way", "Gentlewoman"},
	{"HEARTEMBERABUSERESINTREND", "Organ that pumps", "Glowing coal", "Misuse", "Sticky tree substance", "Fashion direction"},
}

func setup(m *engine.Match) {
	s := squares[rand.IntN(len(squares))]
	m.Private.Answer = s[0]
	m.Options = s[1:]
	m.Line = make([]int, len(s[0]))
}
func play(m *engine.Match, i int, c engine.Command) bool {
	n := c.Piece
	v := strings.ToUpper(strings.TrimSpace(c.Text))
	d := len(m.Options)
	if c.Action != "play" || n < 0 || n >= 2*d || len(v) != d {
		return false
	}
	pos := func(j int) int {
		if n >= d {
			return j*d + n - d
		}
		return n*d + j
	}
	for j := range d {
		if m.Private.Answer[pos(j)] != v[j] {
			m.Note = "Try another word"
			return true
		}
	}
	m.Note = ""
	for j := range d {
		k := pos(j)
		if m.Line[k] == 0 {
			m.Points[i]++
			m.Line[k] = int(v[j])
		}
	}
	if !slices.Contains(m.Line, 0) {
		m.Winner = engine.Tie
		m.Note = "Crossword solved!"
	}
	return true
}
