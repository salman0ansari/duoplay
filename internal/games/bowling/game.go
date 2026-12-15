package bowling

import (
	"duoplay/internal/engine"
	"fmt"
	"math"
)

var Game = engine.Rules{Play: play}

// Five frames, two deliveries per frame. A strike earns two bonus points.
func play(m *engine.Match, i int, c engine.Command) bool {
	if c.Action != "play" || m.Turn != i || c.Piece < 0 || c.Piece > 100 || c.Stroke.XY[0] < 0 || c.Stroke.XY[0] > 100 {
		return false
	}
	aim, power := float64(c.Piece), float64(c.Stroke.XY[0])
	m.Line = []int{c.Piece, c.Stroke.XY[0]}
	hit, n := 0, 0
	for row := range 4 {
		for j := 0; j <= row; j++ {
			x := 50 + float64(2*j-row)*8
			if m.Grid[n] == 0 && math.Abs(x-aim) < 8+power*.046+float64(row)*power*.076 {
				hit++
				m.Grid[n] = 1
			}
			n++
		}
	}
	m.Points[i] += hit
	m.Note = fmt.Sprintf("%d pins", hit)
	if hit == 10 {
		m.Points[i] += 2
		m.Note = "Strike! +12"
	}
	left := 0
	for _, v := range m.Grid[:10] {
		left += 1 - v
	}
	if left == 0 || m.Grid[10] == 1 {
		m.Step++
		m.Pass()
		m.Grid = [42]int{}
		if m.Step == 10 {
			m.Finish()
		}
	} else {
		m.Grid[10] = 1
	}
	return true
}
