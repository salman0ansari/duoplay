package paper

import "duoplay/internal/engine"

var Game = engine.Rules{Setup: func(m *engine.Match) { m.Line = []int{0}; m.Grid[0] = 17 }, Play: play}

// Slide to the far edge without overshooting. The next player sees the reverse distance.
func play(m *engine.Match, i int, c engine.Command) bool {
	if i != m.Turn || c.Action != "play" || c.Piece < 1 || c.Piece > 100 {
		return false
	}
	x := m.Line[0] + c.Piece*125/100 - m.Grid[0]
	x = max(0, x)
	if x >= 94 && x <= 100 {
		m.Points[i]++
		m.Note = "Touchdown!"
		x = 100
	} else if x > 100 {
		m.Note = "Over the edge"
		x = 100
	} else {
		m.Note = "Short of the line"
	}
	m.Line[0] = 100 - x
	m.Step++
	m.Grid[0] = 7 + (13*m.Step)%23
	m.Pass()
	if m.Points[i] == 3 {
		m.Winner = i
	}
	return true
}
