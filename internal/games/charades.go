package games

import "math/rand/v2"

var films = []string{"Dangal", "Sholay", "3 Idiots", "Chak De India", "Don", "Lagaan", "Bajrangi Bhaijaan", "Pathaan", "Stree", "PK", "Animal", "Jawan", "Welcome", "Rockstar", "Barfi", "Dhoom"}

func movies(m *Match) {
	m.Private.Deck = rand.Perm(len(films))[:6]
	m.Private.Answer = films[m.Private.Deck[0]]
}
func (m *Match) mime(i int, c Command) bool {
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
	if c.Action == "mime" && i != m.Turn && len(c.Text) <= 100 && normalized(c.Text) != "" {
		m.LastGuess = c.Text
		if normalized(c.Text) != normalized(m.Private.Answer) {
			return true
		}
		m.Points[i]++
	} else if c.Action != "skip" {
		return false
	}
	m.Reveal = true
	m.Note = m.Private.Answer
	if m.Step == 5 {
		m.finish()
	}
	return true
}
