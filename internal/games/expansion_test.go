package games

import "testing"

func TestStrategy(t *testing.T) {
	m := Start("chess", 0)
	for _, move := range []string{"f2f3", "e7e5", "g2g4", "d8h4"} {
		play(t, &m, m.Turn, "play", 0, move, 0, 0)
	}
	if m.Winner != 1 {
		t.Fatalf("expected checkmate, got %v", m.Winner)
	}
	m = Start("checkers", 0)
	for n := 0; n < 30 && m.Winner < 0; n++ {
		play(t, &m, m.Turn, "play", m.Moves[0], "", 0, 0)
	}
	m = Start("dominoes", 0)
	play(t, &m, 0, "play", m.Private.Hands[0][0], "left", 0, 0)
	if len(m.Line) != 1 || len(m.Private.Hands[0]) != 6 {
		t.Fatal("tile count")
	}
}
func TestPuzzleSolutions(t *testing.T) {
	m := Start("sudoku", 0)
	for i, v := range m.Line {
		if v == 0 {
			play(t, &m, i%2, "play", i, "", m.Private.Deck[i], 0)
		}
	}
	if m.Winner != Tie {
		t.Fatal("grid")
	}
	m = Start("crossword", 1)
	n := len(m.Options)
	for i := range n {
		play(t, &m, i%2, "play", n+i, m.Private.Answer[i*n:i*n+n], 0, 0)
	}
	if m.Winner != Tie {
		t.Fatal("word square")
	}
	m = Start("maze", 0)
	visited := map[int]bool{}
	var visit func(int)
	visit = func(n int) {
		if n < 0 || n >= 121 || m.Line[n] == 0 || visited[n] {
			return
		}
		visited[n] = true
		visit(n - 11)
		visit(n + 11)
		if n%11 != 0 {
			visit(n - 1)
		}
		if n%11 != 10 {
			visit(n + 1)
		}
	}
	visit(0)
	if !visited[120] {
		t.Fatal("no path")
	}
}
func TestChallenges(t *testing.T) {
	for _, id := range []string{"typing", "word", "bollywood", "would", "truth", "blink", "hangman"} {
		m := Start(id, 0)
		for n := 0; n < 150 && m.Winner < 0; n++ {
			switch id {
			case "hangman":
				play(t, &m, m.Turn, "play", 0, string(rune('A'+n)), 0, 0)
			case "truth":
				v := 0
				if m.Reveal {
					v = 2
				}
				play(t, &m, m.Turn, "play", v, "", 0, 0)
			default:
				if m.Reveal {
					play(t, &m, 0, "next", 0, "", 0, 0)
					continue
				}
				i := 0
				if m.Locked[0] {
					i = 1
				}
				v := 0
				if id == "blink" {
					m.Until = 0
					v = m.Line[m.Grid[i]]
				}
				play(t, &m, i, "answer", v, m.Private.Answer, 0, 0)
			}
		}
		if m.Winner < 0 {
			t.Fatal(id)
		}
	}
}
func TestSports(t *testing.T) {
	for _, id := range []string{"tower", "bowling", "paper"} {
		m := Start(id, 0)
		for n := 0; n < 30 && m.Winner < 0; n++ {
			x := 50
			if id == "paper" {
				x = (97 + m.Grid[0]) * 4 / 5
			}
			play(t, &m, m.Turn, "play", x, "", 90, 0)
		}
		if m.Winner < 0 {
			t.Fatal(id)
		}
	}
	for _, id := range []string{"pingpong", "foosball", "football", "platform"} {
		m := Start(id, 0)
		for i := range 2 {
			play(t, &m, i, "ready", 0, "", 0, 0)
		}
		for n := 0; n < 3500 && m.Winner < 0; n++ {
			m.Tick()
		}
		if id != "platform" && m.Winner < 0 {
			t.Fatal(id)
		}
	}
}
