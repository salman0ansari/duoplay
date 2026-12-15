package quiz

import (
	"duoplay/internal/engine"
	"math/rand/v2"
	"slices"
	"strings"
)

func Setup(m *engine.Match) {
	m.Private.Deck = rand.Perm(len(Decks[m.Game]))[:engine.Rounds]
	question(m)
}
func question(m *engine.Match) {
	m.Reveal = false
	m.Locked = [2]bool{}
	m.Private.Choices = [2]string{}
	m.Note = ""
	m.LastGuess = ""
	m.Ink = nil
	q := strings.Split(Decks[m.Game][m.Private.Deck[m.Step]], "|")
	m.Prompt = q[0]
	m.Options = q[1:]
	switch m.Game {
	case "draw":
		m.Private.Answer = q[0]
		m.Prompt = "Guess the drawing"
	case "emoji":
		m.Private.Answer = q[1]
	}
	rand.Shuffle(len(m.Options), func(i, j int) { m.Options[i], m.Options[j] = m.Options[j], m.Options[i] })
}
func Play(m *engine.Match, i int, c engine.Command) bool {
	if m.Reveal {
		if c.Action != "next" {
			return false
		}
		m.Step++
		m.Pass()
		question(m)
		return true
	}
	answer := strings.TrimSpace(c.Text)
	valid := len([]rune(answer)) <= 60 && engine.Normalize(answer) != ""
	if m.Game == "draw" {
		switch c.Action {
		case "clear":
			if i != m.Turn {
				return false
			}
			m.Ink = nil
			return true
		case "guess":
			if i == m.Turn || !valid {
				return false
			}
			if engine.Normalize(answer) != engine.Normalize(m.Private.Answer) {
				m.LastGuess = answer
				return true
			}
			m.Points[i]++
			m.Note = "Correct! "
		case "skip":
			m.Note = "Skipped · "
		default:
			return false
		}
		m.Note += m.Private.Answer
	} else {
		if c.Action != "answer" || m.Locked[i] || !valid || len(m.Options) > 0 && !slices.Contains(m.Options, answer) {
			return false
		}
		m.Locked[i] = true
		m.Private.Choices[i] = answer
		if !m.Locked[1-i] {
			return true
		}
		a := m.Private.Choices
		match := engine.Normalize(a[0]) == engine.Normalize(a[1])
		switch m.Game {
		case "emoji":
			m.Note = m.Private.Answer
			for j, v := range a {
				if v == m.Note {
					m.Points[j]++
				}
			}
		case "know":
			m.Note = "Different picks"
			if match {
				m.Note = "Correct prediction!"
				m.Points[1-m.Turn]++
			}
		case "mind":
			m.Note = "Different answers"
			if match {
				m.Note = "In sync!"
				m.Points[0]++
				m.Points[1]++
			}
		}
	}
	m.Reveal = true
	if m.Step == engine.Rounds-1 {
		m.Finish()
	}
	return true
}
