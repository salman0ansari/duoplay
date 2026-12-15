package games

import (
	"math"
	"time"
)

func setupCarrom(m *Match) {
	t := &Table{Balls: []Disc{{300, 510, false}, {300, 300, false}}}
	for ring := 1; ring <= 2; ring++ {
		for i := 0; i < 6*ring; i++ {
			angle := float64(i) * math.Pi / float64(3*ring)
			radius := float64(ring) * 33
			t.Balls = append(t.Balls, Disc{300 + radius*math.Cos(angle), 300 + radius*math.Sin(angle), false})
		}
	}
	m.Table = t
	if m.Turn == 1 {
		t.place(90)
	}
}
func (m *Match) carrom(i int, c Command) bool {
	if m.Turn != i {
		return false
	}
	if c.Action == "place" {
		if time.Now().UnixMilli() < m.Table.Until {
			return false
		}
		if c.Piece < 110 || c.Piece > 490 || !m.Table.free(float64(c.Piece), m.Table.Balls[0].Y) {
			return false
		}
		m.Table.Balls[0].X = float64(c.Piece)
		return true
	}
	return m.shot(i, c)
}
func (m *Match) carromResult(i int, sunk []int) {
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
	m.Table.place(510 - 420*float64(m.Turn))
	for _, b := range m.Table.Balls[1:] {
		if !b.Down {
			return
		}
	}
	m.finish()
}
