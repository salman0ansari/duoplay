package hangman

import (
	"duoplay/internal/engine"
	"math/rand/v2"
	"strings"
)

var bank = []string{"BICYCLE", "UMBRELLA", "RICKSHAW", "PINEAPPLE", "SUNFLOWER", "KITCHEN", "JASMINE", "WATERFALL", "ELEPHANT", "CHOCOLATE", "RAINBOW", "LANTERN"}
var Game = engine.Rules{Setup: func(m *engine.Match) {
	m.Private.Answer = bank[rand.IntN(len(bank))]
	m.Prompt = strings.Repeat("_", len(m.Private.Answer))
}, Play: func(m *engine.Match, i int, c engine.Command) bool {
	v := strings.ToUpper(c.Text)
	if c.Action != "play" || i != m.Turn || len(v) != 1 || v[0] < 'A' || v[0] > 'Z' || strings.Contains(m.LastGuess, v) {
		return false
	}
	m.LastGuess += v
	p := []byte(m.Prompt)
	hit := false
	for n := range p {
		if m.Private.Answer[n] == v[0] {
			p[n] = v[0]
			hit = true
			m.Points[i]++
		}
	}
	m.Prompt = string(p)
	if !hit {
		m.Step++
	}
	m.Pass()
	if m.Prompt == m.Private.Answer || m.Step == 6 {
		m.Note = "Word · " + m.Private.Answer
		m.Finish()
	}
	return true
}}
