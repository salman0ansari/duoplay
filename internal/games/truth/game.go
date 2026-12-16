package truth

import (
	"duoplay/internal/engine"
	"math/rand/v2"
)

var deck = [2][]string{{"What small thing made you smile today?", "What was your funniest misunderstanding?", "What is a talent you rarely show?", "What would you tell your younger self?", "Which song do you secretly love?", "What is your most unusual habit?", "When did you feel proud of yourself?", "What was your first impression of me?"}, {"Describe your day using only emojis.", "Invent a nickname for a potato.", "Send a sentence without using the letter E.", "Make up a two-line poem about chai.", "Type your name backwards with your eyes closed.", "Write an ad for a missing sock.", "Describe a movie in exactly five words.", "Pretend to be a weather reporter in chat."}}
var Game = engine.Rules{Setup: func(m *engine.Match) { m.Private.Deck = rand.Perm(8); m.Prompt = "Truth or dare?" }, Play: func(m *engine.Match, i int, c engine.Command) bool {
	if c.Action != "play" || i != m.Turn {
		return false
	}
	if !m.Reveal {
		if c.Piece < 0 || c.Piece > 1 {
			return false
		}
		m.Prompt = deck[c.Piece][m.Private.Deck[m.Step]]
		m.Reveal = true
		return true
	}
	if c.Piece == 2 {
		m.Points[i]++
	} else if c.Piece != 3 {
		return false
	}
	if m.Step == 7 {
		m.Winner = engine.Tie
		m.Note = "Eight turns together"
	} else {
		m.Step++
		m.Pass()
		m.Reveal = false
		m.Prompt = "Truth or dare?"
	}
	return true
}}
