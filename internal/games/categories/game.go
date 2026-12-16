package categories

import (
	"duoplay/internal/engine"
	"math/rand/v2"
	"strconv"
	"strings"
)

func setupLetters(m *engine.Match) {
	m.Private.Deck = rand.Perm(20)[:5]
	letter(m)
}
func letter(m *engine.Match) { m.Prompt = string("ABCDEFGHJKLMNPRSTUVW"[m.Private.Deck[m.Step]]) }

func duel(m *engine.Match, i int, c engine.Command) bool {
	if m.Reveal {
		if c.Action != "next" {
			return false
		}
		m.Step++
		m.Reveal = false
		m.Locked = [2]bool{}
		m.Private.Choices = [2]string{}
		m.Note = ""
		{
			letter(m)
		}
		return true
	}
	if c.Action != "answer" || m.Locked[i] {
		return false
	}
	v := strconv.Itoa(c.Piece)

	parts := strings.Split(c.Text, "|")
	if len(parts) != 4 {
		return false
	}
	seen := map[string]bool{}
	for _, a := range parts {
		k := engine.Normalize(a)
		if len(a) > 80 || len(k) < 2 || !strings.HasPrefix(strings.ToUpper(k), m.Prompt) || seen[k] {
			return false
		}
		seen[k] = true
	}
	v = c.Text
	if !m.Locked[1-i] {
		m.Points[i]++
	}
	m.Private.Choices[i] = v
	m.Locked[i] = true
	if !m.Locked[1-i] {
		return true
	}
	a := m.Private.Choices
	m.Reveal = true

	b := strings.Split(a[1], "|")
	for j, x := range strings.Split(a[0], "|") {
		points := 2
		if engine.Normalize(x) == engine.Normalize(b[j]) {
			points = 1
		}
		m.Points[0] += points
		m.Points[1] += points
	}
	if m.Step == 4 {
		m.Finish()
	}
	return true
}

var Game = engine.Rules{Setup: setupLetters, Play: duel}
