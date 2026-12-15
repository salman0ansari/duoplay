package tower

import "duoplay/internal/engine"

var Game = engine.Rules{Setup: func(m *engine.Match) { m.Line = []int{50} }, Play: play}

// Each new block must balance on the one below and keep the centre of mass
// of every upper sub-stack inside its contact area.
func play(m *engine.Match, i int, c engine.Command) bool {
	x := c.Piece
	if i != m.Turn || c.Action != "play" || x < 15 || x > 85 {
		return false
	}
	m.Line = append(m.Line, x)
	sum := 0
	for j := len(m.Line) - 1; j > 0; j-- {
		sum += m.Line[j]
		n := len(m.Line) - j
		if sum < n*(max(m.Line[j-1], m.Line[j])-15) || sum > n*(min(m.Line[j-1], m.Line[j])+15) {
			m.Winner = 1 - i
			m.Note = "The tower fell"
			return true
		}
	}
	m.Points[i]++
	m.Pass()
	if len(m.Line) >= 25 {
		m.Winner = engine.Tie
		m.Note = "Tower complete"
	}
	return true
}
