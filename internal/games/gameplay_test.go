package games

import (
	"fmt"
	"strings"
	"testing"
)

func play(t *testing.T, m *Match, p int, action string, value int, text string, x, y int) {
	t.Helper()
	if !m.Action(p, Command{Action: action, Piece: value, Text: text, Stroke: Stroke{XY: [4]int{x, y}}}, 1) {
		t.Fatalf("%s refused %s at step %d", m.Game, action, m.Step)
	}
}
func TestSimultaneousGames(t *testing.T) {
	for _, id := range []string{"penalty", "cricket", "categories"} {
		m := Start(id, 0)
		for n := 0; n < 14 && m.Winner < 0; n++ {
			if m.Reveal {
				play(t, &m, 0, "next", 0, "", 0, 0)
			}
			for i := range 2 {
				var values []string
				for j := range 4 {
					values = append(values, fmt.Sprintf("%sword%d", m.Prompt, j))
				}
				play(t, &m, i, "answer", 1+i, strings.Join(values, "|"), 0, 0)
				if i == 0 && m.Action(0, Command{Action: "answer", Piece: 2}, 0) {
					t.Fatal("double submission")
				}
			}
		}
		if m.Winner < 0 {
			t.Fatal(id)
		}
	}
}
func TestCooperation(t *testing.T) {
	m := Start("city", 0)
	for n, kind := range []int{4, 4, 4, 4, 2, 2, 1, 1, 1, 1, 1, 1, 3, 3, 3} {
		play(t, &m, m.Turn, "build", n, "", kind, 0)
	}
	if m.Winner != Tie || m.City.Population != 30 {
		t.Fatal("city")
	}
	m = Start("mystery", 1)
	for i := range 2 {
		play(t, &m, m.Turn, "inspect", i, "", 0, 0)
	}
	play(t, &m, m.Turn, "accuse", m.Private.Deck[0], "", 0, 0)
	if m.Winner != Tie {
		t.Fatal("case")
	}
	m = Start("jigsaw", 0)
	for i := range m.Line {
		for m.Line[i] != i {
			play(t, &m, i%2, "swap", i, "", m.Line[i], 0)
		}
	}
	if m.Winner != Tie {
		t.Fatal("puzzle")
	}
	m = Start("charades", 0)
	for n := range 6 {
		play(t, &m, 1-m.Turn, "mime", 0, m.Private.Answer, 0, 0)
		if n < 5 {
			play(t, &m, 0, "next", 0, "", 0, 0)
		}
	}
	if m.Winner != Tie || m.Points[0] != 3 {
		t.Fatal("mime")
	}
}
func TestTableGames(t *testing.T) {
	m := Start("color", 0)
	m.Cards.Top = 5
	m.Private.Hands = [2][]int{{11, 6}, {23, 7}}
	play(t, &m, 0, "card", 11, "", 0, 0)
	play(t, &m, 1, "card", 23, "", 0, 0)
	if m.Cards.Debt != 4 {
		t.Fatal("stack")
	}
	play(t, &m, 0, "card", -1, "", 0, 0)
	if len(m.Private.Hands[0]) != 5 || m.Cards.Debt != 0 {
		t.Fatal("draw")
	}
	m = Start("mines", 0)
	for i, v := range m.Private.Deck {
		if v == 0 {
			play(t, &m, 0, "dig", i, "", 0, 0)
		}
	}
	if m.Winner != 0 || m.Points[0] != 30 {
		t.Fatal("mines")
	}
	m = Start("golf", 0)
	for n := 0; n < 48 && m.Winner < 0; n++ {
		play(t, &m, m.Turn, "putt", 0, "", 15, -70)
	}
	if m.Winner < 0 || m.Step != 2 {
		t.Fatal("golf")
	}
}
func TestArenas(t *testing.T) {
	for _, id := range []string{"archery", "snake", "blocks", "badminton", "racing"} {
		m := Start(id, 0)
		for i := range 2 {
			play(t, &m, i, "ready", 0, "", 0, 0)
		}
		for n := 0; n < 1800 && m.Winner < 0; n++ {
			if n == 45 && id == "archery" {
				m.Control(0, Command{Stroke: Stroke{XY: [4]int{int(m.Live.Ball.X), int(m.Live.Ball.Y)}}})
			}
			m.Tick()
		}
		if m.Winner < 0 || id == "archery" && m.Winner != 0 {
			t.Fatal(id, m.Points)
		}
	}
}
