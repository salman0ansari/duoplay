package charades

import (
	"duoplay/internal/engine"
	"math/rand/v2"
)

var films = []string{"Dangal", "Sholay", "3 Idiots", "Chak De India", "Don", "Lagaan", "Bajrangi Bhaijaan", "Pathaan", "Stree", "PK", "Animal", "Jawan", "Welcome", "Rockstar", "Barfi", "Dhoom"}

func movies(m *engine.Match) {
	m.Private.Deck = rand.Perm(len(films))[:6]
	m.Private.Answer = films[m.Private.Deck[0]]
}
func mime(m *engine.Match, i int, c engine.Command) bool {
	if m.Reveal {
		if c.Action != "next" {
			return false
		}
		m.Reveal = false
		m.Step++
		m.Pass()
		m.Private.Answer = films[m.Private.Deck[m.Step]]
		m.LastGuess = ""
		m.Note = ""
		return true
	}
	if c.Action == "mime" && i != m.Turn && len(c.Text) <= 100 && engine.Normalize(c.Text) != "" {
		m.LastGuess = c.Text
		if engine.Normalize(c.Text) != engine.Normalize(m.Private.Answer) {
			return true
		}
		m.Points[i]++
	} else if c.Action != "skip" {
		return false
	}
	m.Reveal = true
	m.Note = m.Private.Answer
	if m.Step == 5 {
		m.Finish()
	}
	return true
}

var Game = engine.Rules{Setup: movies, Play: mime}
