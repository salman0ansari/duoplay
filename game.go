package main

import "fmt"

type Match struct {
	Game                     string
	Turn, Die, Winner, Sixes int
	Pieces                   [2][4]int
	Legal                    []int
	Note                     string
	Jumps                    map[int]int
}
type rules struct {
	setup func(*Match)
	roll  func(*Match)
	move  func(*Match, int)
}

var games = map[string]rules{
	"ludo":   {setupLudo, rollLudo, moveLudo},
	"snakes": {setupSnakes, rollSnakes, nil},
}

func start(game string, first int) Match {
	m := Match{Game: game, Winner: -1, Turn: first}
	games[game].setup(&m)
	return m
}
func (m *Match) act(player int, action string, piece, d int) bool {
	if player != m.Turn || m.Winner >= 0 {
		return false
	}
	r := games[m.Game]
	if action == "roll" && len(m.Legal) == 0 {
		m.Die = d
		m.Note = ""
		r.roll(m)
		return true
	}
	if action == "move" {
		for _, i := range m.Legal {
			if i == piece {
				r.move(m, i)
				return true
			}
		}
	}
	return false
}
func (m *Match) pass() { m.Turn = 1 - m.Turn; m.Sixes = 0 }

func setupSnakes(m *Match) {
	m.Jumps = map[int]int{3: 22, 8: 29, 17: 37, 28: 55, 40: 59, 49: 72, 66: 87, 77: 96, 24: 5, 35: 13, 53: 32, 64: 42, 75: 54, 88: 68, 98: 79}
}
func rollSnakes(m *Match) {
	p := &m.Pieces[m.Turn][0]
	n := *p + m.Die
	if n > 100 {
		m.Note = "Exact roll needed"
	} else {
		*p = n
		if to := m.Jumps[n]; to != 0 {
			*p = to
			m.Note = fmt.Sprintf("%d → %d", n, to)
		}
		if *p == 100 {
			m.Winner = m.Turn
			return
		}
	}
	if m.Die != 6 {
		m.pass()
	}
}
func setupLudo(m *Match) {
	for p := range m.Pieces {
		for i := range m.Pieces[p] {
			m.Pieces[p][i] = -1
		}
	}
}
func rollLudo(m *Match) {
	if m.Die == 6 {
		m.Sixes++
	} else {
		m.Sixes = 0
	}
	if m.Sixes == 3 {
		m.Note = "Three sixes · turn over"
		m.pass()
		return
	}
	for i, v := range m.Pieces[m.Turn] {
		if (v >= 0 || m.Die == 6) && v+m.Die <= 56 {
			m.Legal = append(m.Legal, i)
		}
	}
	if len(m.Legal) == 0 {
		m.Note = "No move"
		if m.Die != 6 {
			m.pass()
		}
	}
}
func moveLudo(m *Match, i int) {
	m.Legal = nil
	p := &m.Pieces[m.Turn][i]
	if *p < 0 {
		*p = 0
	} else {
		*p += m.Die
	}
	bonus := m.Die == 6
	// Opposite starts are 26 cells apart. Starts and stars are safe.
	if *p < 51 && *p%13 != 0 && *p%13 != 8 {
		for j, v := range m.Pieces[1-m.Turn] {
			if v >= 0 && v < 51 && (v+26)%52 == *p {
				m.Pieces[1-m.Turn][j] = -1
				m.Note = "Captured!"
				bonus = true
			}
		}
	}
	if *p == 56 {
		m.Note = "Home!"
		bonus = true
		if m.Pieces[m.Turn] == [4]int{56, 56, 56, 56} {
			m.Winner = m.Turn
		}
	}
	if !bonus {
		m.pass()
	}
}
