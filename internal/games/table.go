package games

import (
	"math"
	"time"
)

type Disc struct {
	X, Y float64
	Down bool
}
type Table struct {
	Balls  []Disc
	Groups [2]int
	Motion [][][2]int `json:"-"`
	Until  int64      `json:"-"`
}
type velocity struct{ x, y float64 }

func setupPool(m *Match) {
	t := &Table{Balls: make([]Disc, 16)}
	m.Table = t
	t.Balls[0] = Disc{300, 700, false}
	order := []int{1, 9, 2, 3, 8, 10, 11, 4, 12, 5, 6, 13, 7, 14, 15}
	for row := 0; row < 5; row++ {
		for col := 0; col <= row; col++ {
			t.Balls[order[0]] = Disc{300 + float64(2*col-row)*16.1, 310 - float64(row)*28, false}
			order = order[1:]
		}
	}
}
func (t *Table) frame() {
	positions := make([][2]int, len(t.Balls))
	for i, b := range t.Balls {
		if b.Down {
			positions[i] = [2]int{-1, -1}
		} else {
			positions[i] = [2]int{int(math.Round(b.X)), int(math.Round(b.Y))}
		}
	}
	t.Motion = append(t.Motion, positions)
}
func (t *Table) free(x, y float64) bool {
	for _, b := range t.Balls[1:] {
		if !b.Down && math.Hypot(b.X-x, b.Y-y) < 32 {
			return false
		}
	}
	return true
}
func (t *Table) place(y float64) {
	for row := 0; row < 12; row++ {
		for j := 0; j <= 16; j++ {
			x := 300 + float64((j+1)/2)*33*float64(1-2*(j%2))
			if t.free(x, y) {
				t.Balls[0] = Disc{x, y, false}
				return
			}
		}
		if y > 300 {
			y -= 33
		} else {
			y += 33
		}
	}
}

// Fixed substeps keep even a full-power break below half a ball radius per tick.
func (t *Table) run(dx, dy, height float64) ([]int, int) {
	t.Motion = nil
	t.frame()
	v := make([]velocity, len(t.Balls))
	v[0] = velocity{dx, dy}
	first := -1
	var sunk []int
	for step := 0; step < 720; step++ {
		moving := false
		for j := range t.Balls {
			b := &t.Balls[j]
			if b.Down {
				continue
			}
			u := &v[j]
			b.X += u.x
			b.Y += u.y
			edge := min(b.X, 600-b.X)
			if math.Hypot(edge, min(b.Y, height-b.Y)) < 36 || height > 600 && math.Hypot(edge, b.Y-height/2) < 32 {
				b.Down = true
				sunk = append(sunk, j)
				continue
			}
			if b.X < 16 || b.X > 584 {
				u.x *= -.86
				b.X = max(16, min(b.X, 584))
			}
			if b.Y < 16 || b.Y > height-16 {
				u.y *= -.86
				b.Y = max(16, min(b.Y, height-16))
			}
			speed := math.Hypot(u.x, u.y)
			if speed < .035 {
				*u = velocity{}
			} else {
				f := .995 - .018/speed
				u.x *= f
				u.y *= f
				moving = true
			}
		}
		for j := range t.Balls {
			a := &t.Balls[j]
			if a.Down {
				continue
			}
			for k := j + 1; k < len(t.Balls); k++ {
				b := &t.Balls[k]
				if b.Down {
					continue
				}
				x, y := b.X-a.X, b.Y-a.Y
				d := math.Hypot(x, y)
				if d >= 32 || d == 0 {
					continue
				}
				x /= d
				y /= d
				overlap := (32 - d) / 2
				a.X -= x * overlap
				a.Y -= y * overlap
				b.X += x * overlap
				b.Y += y * overlap
				impulse := .98 * ((v[j].x-v[k].x)*x + (v[j].y-v[k].y)*y)
				if impulse <= 0 {
					continue
				}
				if j == 0 && first < 0 {
					first = k
				}
				v[j].x -= impulse * x
				v[j].y -= impulse * y
				v[k].x += impulse * x
				v[k].y += impulse * y
			}
		}
		if step%5 == 0 {
			t.frame()
		}
		if !moving {
			break
		}
	}
	t.frame()
	t.Until = time.Now().UnixMilli() + int64(len(t.Motion))*23
	return sunk, first
}
func (m *Match) shot(i int, c Command) bool {
	if c.Action != "shoot" || m.Turn != i || m.Table == nil || time.Now().UnixMilli() < m.Table.Until {
		return false
	}
	dx, dy := float64(c.Stroke.XY[0]), float64(c.Stroke.XY[1])
	length := math.Hypot(dx, dy)
	if length < 8 || length > 1002 {
		return false
	}
	speed := 1 + length*.0065
	if m.Game == "carrom" {
		sunk, _ := m.Table.run(dx*speed/length, dy*speed/length, 600)
		m.carromResult(i, sunk)
		return true
	}
	sunk, first := m.Table.run(dx*speed/length, dy*speed/length, 900)
	m.poolResult(i, sunk, first)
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
func (m *Match) poolResult(i int, sunk []int, first int) {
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
		t.place(700)
	} else if again {
		m.Note = "Pocketed · go again"
		return
	}
	m.Pass()
}
