package pool

import (
	"duoplay/internal/engine"
	"duoplay/internal/engine/physics"
	"math"
	"time"
)

func setupPool(m *engine.Match) {
	t := &physics.Table{Balls: make([]physics.Disc, 16)}
	m.Table = t
	t.Balls[0] = physics.Disc{X: 300, Y: 700, Down: false}
	order := []int{1, 9, 2, 3, 8, 10, 11, 4, 12, 5, 6, 13, 7, 14, 15}
	for row := 0; row < 5; row++ {
		for col := 0; col <= row; col++ {
			t.Balls[order[0]] = physics.Disc{X: 300 + float64(2*col-row)*16.1, Y: 310 - float64(row)*28, Down: false}
			order = order[1:]
		}
	}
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
	sunk, first := m.Table.Run(dx*speed/length, dy*speed/length, 900)
	Result(m, i, sunk, first)
	return true
}
func group(n int) int {
	if n <= 0 || n == 8 {
		return 0
	}
	if n < 8 {
		return 1
	}
	return 2
}
func Result(m *engine.Match, i int, sunk []int, first int) {
	t := m.Table
	target := t.Groups[i]
	ready := m.Points[i] == 7
	foul := first < 0 || t.Balls[0].Down || ready && first != 8 || !ready && (first == 8 || target != 0 && group(first) != target)
	again := false
	for _, n := range sunk {
		if n == 8 {
			m.Winner = 1 - i
			if ready && !foul {
				m.Winner = i
			}
			m.Note = "Eight ball"
			return
		}
		if n == 0 {
			continue
		}
		if target == 0 && !foul {
			target = group(n)
			t.Groups[i] = target
			t.Groups[1-i] = 3 - target
		}
		if group(n) == target {
			again = true
		}
	}
	m.Points = [2]int{}
	for n, b := range t.Balls {
		if b.Down && group(n) > 0 {
			for j, g := range t.Groups {
				if g == group(n) {
					m.Points[j]++
				}
			}
		}
	}
	m.Note = "Turn passed"
	if foul {
		m.Note = "Foul · cue reset"
		t.Place(700)
	} else if again {
		m.Note = "Pocketed · go again"
		return
	}
	m.Pass()
}

var Game = engine.Rules{Setup: setupPool, Play: shot}
