package games

import (
	"duoplay/internal/games/carrom"
	"duoplay/internal/games/pool"
	"math"
	"testing"
)

func TestTables(t *testing.T) {
	for _, game := range []string{"pool", "carrom"} {
		m := Start(game, 0)
		shot := Command{Action: "shoot", Stroke: Stroke{XY: [4]int{0, -1000}}}
		if m.Action(1, shot, 0) || !m.Action(0, shot, 0) || len(m.Table.Motion) < 5 || m.Action(m.Turn, shot, 0) {
			t.Fatal(game)
		}
		for _, b := range m.Table.Balls {
			if math.IsNaN(b.X + b.Y) {
				t.Fatal(game)
			}
		}
	}
	m := Start("pool", 0)
	pool.Result(&m, 0, []int{8}, 8)
	if m.Winner != 1 {
		t.Fatal("early eight")
	}
	m = Start("pool", 0)
	m.Points[0] = 7
	pool.Result(&m, 0, []int{8}, 8)
	if m.Winner != 0 {
		t.Fatal("legal eight")
	}
	m = Start("carrom", 0)
	for i := range m.Table.Balls {
		m.Table.Balls[i].Down = i != 0
	}
	carrom.Result(&m, 0, []int{1, 2})
	if m.Winner != 0 || m.Points[0] != 4 {
		t.Fatal("queen")
	}
}
