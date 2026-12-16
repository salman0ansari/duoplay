package rps

import (
	"duoplay/internal/engine"
	"fmt"
	"slices"
	"strings"
)

const RPSRounds = 5

var rpsOptions = []string{"Rock", "Paper", "Scissors"}

func setupRPS(m *engine.Match) {
	m.Prompt = "Pick a hand"
	m.Options = slices.Clone(rpsOptions)
}

func rps(m *engine.Match, player int, c engine.Command) bool {
	if m.Reveal {
		if c.Action != "next" || m.Step+1 >= RPSRounds {
			return false
		}
		m.Step++
		m.Note = ""
		m.Reveal = false
		m.Locked = [2]bool{}
		m.Private.Choices = [2]string{}
		return true
	}

	if c.Action != "answer" || m.Locked[player] {
		return false
	}
	pick := slices.IndexFunc(rpsOptions, func(option string) bool {
		return strings.EqualFold(option, strings.TrimSpace(c.Text))
	})
	if pick < 0 {
		return false
	}
	m.Locked[player] = true
	m.Private.Choices[player] = rpsOptions[pick]
	if !m.Locked[1-player] {
		return true
	}

	other := slices.Index(rpsOptions, m.Private.Choices[1-player])
	if other == pick {
		m.Note = "Round tied"
	} else {
		winner, winningHand, losingHand := player, pick, other
		// Paper beats Rock, Scissors beats Paper, Rock beats Scissors.
		if pick != (other+1)%len(rpsOptions) {
			winner, winningHand, losingHand = 1-player, other, pick
		}
		m.Points[winner]++
		m.Note = fmt.Sprintf("%s beats %s", rpsOptions[winningHand], strings.ToLower(rpsOptions[losingHand]))
	}
	m.Reveal = true
	if m.Points[0] == 3 || m.Points[1] == 3 || m.Step+1 == RPSRounds {
		m.Finish()
	}
	return true
}

var Game = engine.Rules{Setup: setupRPS, Play: rps}
