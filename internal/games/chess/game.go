package chess

import (
	"duoplay/internal/engine"
	rules "github.com/corentings/chess/v2"
	"slices"
	"strings"
)

func syncPosition(m *engine.Match, g *rules.Game) {
	m.Prompt = g.FEN()
	m.Options = nil
	for _, v := range g.ValidMoves() {
		m.Options = append(m.Options, rules.UCINotation{}.Encode(g.Position(), &v))
	}
}

var Game = engine.Rules{Setup: func(m *engine.Match) { syncPosition(m, rules.NewGame()) }, Play: play}

func play(m *engine.Match, i int, c engine.Command) bool {
	if i != m.Turn || c.Action != "play" || !slices.Contains(m.Options, c.Text) {
		return false
	}
	g := rules.NewGame()
	for _, s := range append(strings.Fields(m.LastGuess), c.Text) {
		if g.PushNotationMove(s, rules.UCINotation{}, nil) != nil {
			return false
		}
	}
	m.LastGuess = strings.TrimSpace(m.LastGuess + " " + c.Text)
	syncPosition(m, g)
	m.Note = c.Text
	switch g.Outcome() {
	case rules.Draw:
		m.Winner = engine.Tie
	case rules.NoOutcome:
		m.Pass()
	default:
		m.Winner = i
	}
	return true
}
