package song

import (
	"duoplay/internal/engine"
	"slices"
	"strings"
	"unicode"
)

func Key(text string) string {
	return strings.Map(func(r rune) rune {
		if unicode.IsLetter(r) {
			return unicode.ToLower(r)
		}
		return -1
	}, text)
}
func song(m *engine.Match, i int, c engine.Command) bool {
	if m.Reveal {
		if i == m.Turn {
			return false
		}
		switch c.Action {
		case "approve":
			m.Points[m.Turn]++
			m.Options = append(m.Options, m.Prompt)
			letters := []rune(Key(m.Prompt))
			m.LastGuess = string(letters[len(letters)-1])
			m.Note = "Accepted"
		case "reject":
			m.Note = "Rejected · next singer"
		default:
			return false
		}
		m.Prompt = ""
		m.Reveal = false
	} else {
		if i != m.Turn {
			return false
		}
		switch c.Action {
		case "song":
			text := strings.TrimSpace(c.Text)
			key := Key(text)
			if len([]rune(text)) > 90 || key == "" || !strings.HasPrefix(key, m.LastGuess) || slices.ContainsFunc(m.Options, func(t string) bool { return Key(t) == key }) {
				m.Note = "Check the letter or try a new title"
				return true
			}
			m.Prompt = text
			m.Reveal = true
			m.Note = "Partner decides"
			return true
		case "pass":
			m.Note = "Passed"
		default:
			return false
		}
	}
	m.Pass()
	m.Step++
	if m.Step == 10 {
		m.Finish()
	}
	return true
}

var Game = engine.Rules{Play: song}
