package fleet

import (
	"duoplay/internal/engine"
	"math/rand/v2"
)

func setupFleet(m *engine.Match) {
	for i := range 2 {
		for id, size := range []int{4, 3, 2} {
			for {
				x, y, d := rand.IntN(6), rand.IntN(6), 1
				if rand.IntN(2) == 0 {
					d = 6
					if y+size > 6 {
						continue
					}
				} else if x+size > 6 {
					continue
				}
				var cells []int
				for j := 0; j < size; j++ {
					p := y*6 + x + j*d
					if m.Private.Fleets[i][p] != 0 {
						break
					}
					cells = append(cells, p)
				}
				if len(cells) != size {
					continue
				}
				for _, p := range cells {
					m.Private.Fleets[i][p] = id + 1
				}
				break
			}
		}
	}
}
func fleet(m *engine.Match, i int, c engine.Command) bool {
	p := c.Piece
	if c.Action != "scan" || p < 0 || p >= 36 || m.Turn != i || m.Scans[i][p] != 0 {
		return false
	}
	fleet := m.Private.Fleets[1-i]
	id := fleet[p]
	if id == 0 {
		m.Scans[i][p] = -1
		m.Note = "Miss"
		m.Pass()
		return true
	}
	m.Scans[i][p] = id
	m.Points[i]++
	m.Note = "Hit · scan again"
	if m.Points[i] == 9 {
		m.Winner = i
	}
	for j, v := range fleet {
		if v == id && m.Scans[i][j] == 0 {
			return true
		}
	}
	m.Note = "Ship found · scan again"
	return true
}

var Game = engine.Rules{Setup: setupFleet, Play: fleet}
