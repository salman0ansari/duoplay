package city

import (
	"duoplay/internal/engine"
)

func found(m *engine.Match) { m.City = &engine.City{Funds: 10} }
func build(m *engine.Match, i int, c engine.Command) bool {
	n, k := c.Piece, c.Stroke.XY[0]
	city := m.City
	if c.Action != "build" || i != m.Turn || n < 0 || n >= 25 || k < 1 || k > 4 || m.Grid[n] != 0 {
		return false
	}
	cost := []int{0, 2, 3, 2, 0}[k]
	if city.Funds < cost || k == 1 && city.Power < 1 {
		return false
	}
	city.Funds -= cost
	switch k {
	case 1:
		city.Population += 5
		city.Power--
	case 2:
		city.Power += 4
	case 3:
		city.Parks++
	case 4:
		city.Funds += 4
	}
	m.Grid[n] = k
	m.Step++
	m.Pass()
	if city.Population >= 30 && city.Parks >= 3 {
		m.Winner = engine.Tie
		m.Note = "engine.City thriving!"
	} else if m.Step == 25 {
		m.Winner = engine.Tie
		m.Note = "Out of land"
	}
	return true
}

var Game = engine.Rules{Setup: found, Play: build}
