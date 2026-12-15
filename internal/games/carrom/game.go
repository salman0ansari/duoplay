package carrom

import (
	"duoplay/internal/engine"
	"duoplay/internal/engine/physics"
	"math"
	"time"
)

func setupCarrom(m *engine.Match) {
	t := &physics.Table{Balls: []physics.Disc{{X: 300, Y: 510, Down: false}, {X: 300, Y: 300, Down: false}}}
	for ring := 1; ring <= 2; ring++ {
		for i := 0; i < 6*ring; i++ {
			angle := float64(i) * math.Pi / float64(3*ring)
			radius := float64(ring) * 33
			t.Balls = append(t.Balls, physics.Disc{X: 300 + radius*math.Cos(angle), Y: 300 + radius*math.Sin(angle), Down: false})
		}
	}
	m.Table = t
	if m.Turn == 1 {
		t.Place(90)
	}
}
func carrom(m *engine.Match, i int, c engine.Command) bool {
	if m.Turn != i {
		return false
	}
	if c.Action == "place" {
		if time.Now().UnixMilli() < m.Table.Until {
			return false
		}
		if c.Piece < 110 || c.Piece > 490 || !m.Table.Free(float64(c.Piece), m.Table.Balls[0].Y) {
			return false
		}
		m.Table.Balls[0].X = float64(c.Piece)
		return true
	}
	return shot(m, i, c)
}
func Result(m *engine.Match, i int, sunk []int) {
	coins := 0
	for _, n := range sunk {
		if n == 1 {
			coins += 3
		} else if n > 1 {
			coins++
		}
	}
	m.Points[i] += coins
	if m.Table.Balls[0].Down {
		m.Points[i] = max(0, m.Points[i]-1)
		m.Note = "Striker foul · minus one"
		m.Pass()
	} else if coins == 0 {
		m.Note = "Turn passed"
		m.Pass()
	} else {
		m.Note = "Pocketed · go again"
	}
	m.Table.Place(510 - 420*float64(m.Turn))
	for _, b := range m.Table.Balls[1:] {
		if !b.Down {
			return
		}
	}
	m.Finish()
}
func shot(m *engine.Match, i int, c engine.Command) bool {
	if c.Action != "shoot" || m.Turn != i || m.Table == nil || time.Now().UnixMilli() < m.Table.Until {
		return false
	}
	dx, dy := float64(c.Stroke.XY[0]), float64(c.Stroke.XY[1])
	length := math.Hypot(dx, dy)
	if length < 8 || length > 1002 {
		return false
	}
	speed := 1 + length*.0065
	sunk, _ := m.Table.Run(dx*speed/length, dy*speed/length, 600)
	Result(m, i, sunk)
	return true
}

var Game = engine.Rules{Setup: setupCarrom, Play: carrom}
