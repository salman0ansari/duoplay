package mystery

import (
	"duoplay/internal/engine"
	"math/rand/v2"
	"strings"
)

var suspects = []string{"Mira · red scarf · boots · violin", "Kabir · blue scarf · boots · piano", "Noor · red scarf · trainers · piano", "Dev · blue scarf · trainers · violin"}

func caseFile(m *engine.Match) {
	m.Prompt = []string{"Midnight murder on the hill train", "The last encore at the opera house", "Death at the winter festival"}[rand.IntN(3)]
	m.Options = suspects
	m.Private.Deck = []int{rand.IntN(4)}
	m.Line = rand.Perm(3)
}
func investigate(m *engine.Match, i int, c engine.Command) bool {
	if i != m.Turn {
		return false
	}
	k := m.Private.Deck[0]
	switch c.Action {
	case "inspect":
		n := c.Piece
		if n < 0 || n >= 3 || m.Grid[n] != 0 {
			return false
		}
		m.Grid[n] = 1
		m.Step++
		j := m.Line[n]
		m.Note = []string{"A witness saw a scarf · ", "Footprints match · ", "The victim recorded a sound · "}[j] + strings.Split(suspects[k], " · ")[j+1]
		m.LastGuess += m.Note + "\n"
	case "accuse":
		if c.Piece < 0 || c.Piece >= 4 || m.Step < 2 || m.Grid[3+c.Piece] != 0 {
			return false
		}
		if c.Piece == k {
			m.Winner = engine.Tie
			m.Note = "Case solved!"
		} else {
			m.Grid[3+c.Piece] = 1
			m.Note = "Alibi confirmed. Try again."
		}
	default:
		return false
	}
	m.Pass()
	return true
}

var Game = engine.Rules{Setup: caseFile, Play: investigate}
