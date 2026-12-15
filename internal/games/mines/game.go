package mines

import (
	"duoplay/internal/engine"
	"math/rand/v2"
)

func plant(m *engine.Match) {
	m.Private.Deck = make([]int, 36)
	for _, v := range rand.Perm(36)[:6] {
		m.Private.Deck[v] = 1
	}
}
func dig(m *engine.Match, i int, c engine.Command) bool {
	n := c.Piece
	if c.Action != "dig" || n < 0 || n >= 36 || m.Grid[n] != 0 {
		return false
	}
	if m.Private.Deck[n] == 1 {
		m.Grid[n] = -1
		m.Points[i] -= 3
	} else {
		count := 0
		for y := max(0, n/6-1); y <= min(5, n/6+1); y++ {
			for x := max(0, n%6-1); x <= min(5, n%6+1); x++ {
				count += m.Private.Deck[y*6+x]
			}
		}
		m.Grid[n] = count + 1
		m.Points[i]++
		m.Step++
		if m.Step == 30 {
			m.Finish()
		}
	}
	return true
}

var Game = engine.Rules{Setup: plant, Play: dig}
