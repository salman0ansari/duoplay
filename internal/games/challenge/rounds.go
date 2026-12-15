// Package challenge coordinates first-correct races and simultaneous reveals.
package challenge

import (
	"duoplay/internal/engine"
	"math/rand/v2"
	"slices"
	"strings"
)

func Race(bank []string, scramble bool) engine.Rules {
	setup := func(m *engine.Match) { m.Private.Deck = rand.Perm(len(bank))[:5] }
	question := func(m *engine.Match) {
		m.Private.Answer = bank[m.Private.Deck[m.Step]]
		m.Prompt = m.Private.Answer
		if scramble {
			letters := []rune(m.Prompt)
			for m.Prompt == m.Private.Answer {
				rand.Shuffle(len(letters), func(i, j int) { letters[i], letters[j] = letters[j], letters[i] })
				m.Prompt = string(letters)
			}
		}
	}
	return engine.Rules{Setup: func(m *engine.Match) { setup(m); question(m) }, Play: func(m *engine.Match, i int, c engine.Command) bool {
		if c.Action != "answer" || len(c.Text) > 200 {
			return false
		}
		if scramble {
			if engine.Normalize(c.Text) != m.Private.Answer {
				return false
			}
		} else if strings.TrimSpace(c.Text) != m.Private.Answer {
			return false
		}
		m.Note = "Last answer · " + m.Private.Answer
		m.Points[i]++
		if m.Step == 4 {
			m.Finish()
		} else {
			m.Step++
			question(m)
		}
		return true
	}}
}
func Choices(bank []string, trivia bool) engine.Rules {
	next := func(m *engine.Match) {
		q := strings.Split(bank[m.Private.Deck[m.Step]], "|")
		m.Prompt = q[0]
		m.Options = q[1:]
		m.Private.Answer = q[1]
		m.Private.Choices = [2]string{}
		m.Locked = [2]bool{}
		m.Reveal = false
		m.Note = ""
		rand.Shuffle(len(m.Options), func(i, j int) { m.Options[i], m.Options[j] = m.Options[j], m.Options[i] })
	}
	return engine.Rules{Setup: func(m *engine.Match) { m.Private.Deck = rand.Perm(len(bank))[:6]; next(m) }, Play: func(m *engine.Match, i int, c engine.Command) bool {
		if m.Reveal {
			if c.Action != "next" {
				return false
			}
			m.Step++
			next(m)
			return true
		}
		if c.Action != "answer" || m.Locked[i] || !slices.Contains(m.Options, c.Text) {
			return false
		}
		m.Private.Choices[i] = c.Text
		m.Locked[i] = true
		if m.Locked[1-i] {
			m.Reveal = true
			if trivia {
				m.Note = m.Private.Answer
				for p, v := range m.Private.Choices {
					if v == m.Note {
						m.Points[p]++
					}
				}
			} else if m.Private.Choices[0] == m.Private.Choices[1] {
				m.Points[0]++
				m.Points[1]++
				m.Note = "Same pick!"
			} else {
				m.Note = "Different picks"
			}
			if m.Step == 5 {
				m.Finish()
				if !trivia {
					m.Note = string(rune('0'+m.Points[0])) + " / 6 shared picks"
				}
			}
		}
		return true
	}}
}
