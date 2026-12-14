package main

import (
	"fmt"
	"math/rand/v2"
)

type LudoEvent struct {
	Player, Die, Pawn int
	Pieces            [2][4]int
	Note              string
}
type Match struct {
	Rink       *Rink  `json:",omitempty"`
	Table      *Table `json:",omitempty"`
	PauseVotes [2]bool
	History    []LudoEvent `json:",omitempty"`
	Extra
	Private                  Secret `json:"-"`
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
	"hockey":  {setup: setupHockey},
	"carrom":  {setup: setupCarrom},
	"pool":    {setup: setupPool},
	"escape":  {setup: setupEscape},
	"song":    {setup: setupGrid},
	"chain":   {setup: setupGrid},
	"fleet":   {setup: setupFleet},
	"memory":  {setup: setupMemory},
	"connect": {setup: setupGrid}, "dots": {setup: setupGrid},
	"know": {setup: setupQuiz}, "mind": {setup: setupQuiz},
	"draw": {setup: setupQuiz}, "emoji": {setup: setupQuiz},
	"ttt": {setup: setupGrid}, "reversi": {setup: setupReversi},
	"rps":    {setup: setupRPS},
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
		if m.Game == "ludo" {
			m.logLudo(player, -1)
		}
		return true
	}
	if action == "move" {
		for _, i := range m.Legal {
			if i == piece {
				r.move(m, i)
				m.logLudo(player, i)
				return true
			}
		}
	}
	return false
}
func (m *Match) pass() { m.Turn = 1 - m.Turn; m.Sixes = 0 }

func setupSnakes(m *Match) {
	// Randomize within disjoint lanes so endpoints never overlap or chain.
	m.Jumps = map[int]int{}
	cell := func(x, y int) int {
		if y%2 == 1 {
			x = 9 - x
		}
		return y*10 + x + 1
	}
	for band := 0; band < 3; band++ {
		order := rand.Perm(4)
		for i, lane := range order {
			x := lane*2 + 1
			y := band * 3
			if band == 2 {
				y += rand.IntN(2)
			}
			a, b := cell(x+rand.IntN(2), y), cell(x+rand.IntN(2), y+2)
			if i < 2 {
				m.Jumps[a] = b
			} else {
				m.Jumps[b] = a
			}
		}
	}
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

func (m *Match) logLudo(player, pawn int) {
	m.History = append(m.History, LudoEvent{player, m.Die, pawn, m.Pieces, m.Note})
}
