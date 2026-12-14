package main

import (
	"math/rand/v2"
	"slices"
	"strings"
	"unicode"
)

const tie = 2
const rounds = 6

type Stroke struct {
	Color, Width int
	XY           [4]int
}
type Extra struct {
	Scans     [2][36]int
	Grid      [42]int
	Boxes     [16]int
	Points    [2]int
	Line      []int
	Step      int
	Prompt    string
	Options   []string
	Locked    [2]bool
	Reveal    bool
	LastGuess string
	Ink       []Stroke
}
type Secret struct {
	Fleets  [2][36]int
	Deck    []int
	Answer  string
	Choices [2]string
}

func setupGrid(m *Match) { m.Step = 0 }
func (m *Match) finish() {
	switch {
	case m.Points[0] > m.Points[1]:
		m.Winner = 0
	case m.Points[0] < m.Points[1]:
		m.Winner = 1
	default:
		m.Winner = tie
	}
}
func (m *Match) drop(col int) bool {
	if col < 0 || col >= 7 || m.Grid[col] != 0 {
		return false
	}
	row := 5
	for m.Grid[row*7+col] != 0 {
		row--
	}
	m.Grid[row*7+col] = m.Turn + 1
	for _, d := range [][2]int{{1, 0}, {0, 1}, {1, 1}, {1, -1}} {
		line := []int{row*7 + col}
		for _, dir := range []int{-1, 1} {
			for k := dir; ; k += dir {
				x, y := col+d[0]*k, row+d[1]*k
				if x < 0 || y < 0 || x >= 7 || y >= 6 || m.Grid[y*7+x] != m.Turn+1 {
					break
				}
				line = append(line, y*7+x)
			}
		}
		if len(line) >= 4 {
			m.Line = line
			m.Winner = m.Turn
			return true
		}
	}
	if !slices.Contains(m.Grid[:], 0) {
		m.Winner = tie
	} else {
		m.pass()
	}
	return true
}

// Edges 0–19 are horizontal. Edges 20–39 are vertical.
func (m *Match) edge(e int) bool {
	if e < 0 || e >= 40 || m.Grid[e] != 0 {
		return false
	}
	m.Grid[e] = m.Turn + 1
	scored := false
	for i, owner := range m.Boxes {
		left := 20 + i + i/4
		if owner == 0 && m.Grid[i] != 0 && m.Grid[i+4] != 0 && m.Grid[left] != 0 && m.Grid[left+1] != 0 {
			m.Boxes[i] = m.Turn + 1
			m.Points[m.Turn]++
			scored = true
		}
	}
	if !scored {
		m.pass()
	}
	if m.Points[0]+m.Points[1] == 16 {
		m.finish()
	}
	return true
}

func normalized(s string) string {
	return strings.Map(func(c rune) rune {
		if unicode.IsSpace(c) || unicode.IsPunct(c) {
			return -1
		}
		return unicode.ToLower(c)
	}, s)
}
func setupQuiz(m *Match) {
	m.Private.Deck = rand.Perm(len(decks[m.Game]))[:rounds]
	m.question()
}
func (m *Match) question() {
	m.Reveal = false
	m.Locked = [2]bool{}
	m.Private.Choices = [2]string{}
	m.Note = ""
	m.LastGuess = ""
	m.Ink = nil
	q := strings.Split(decks[m.Game][m.Private.Deck[m.Step]], "|")
	m.Prompt = q[0]
	m.Options = q[1:]
	switch m.Game {
	case "draw":
		m.Private.Answer = q[0]
		m.Prompt = "Guess the drawing"
	case "emoji":
		m.Private.Answer = q[1]
	}
	rand.Shuffle(len(m.Options), func(i, j int) { m.Options[i], m.Options[j] = m.Options[j], m.Options[i] })
}
func (m *Match) quiz(i int, c Command) bool {
	if m.Reveal {
		if c.Action != "next" {
			return false
		}
		m.Step++
		m.pass()
		m.question()
		return true
	}
	answer := strings.TrimSpace(c.Text)
	valid := len([]rune(answer)) <= 60 && normalized(answer) != ""
	if m.Game == "draw" {
		switch c.Action {
		case "clear":
			if i != m.Turn {
				return false
			}
			m.Ink = nil
			return true
		case "guess":
			if i == m.Turn || !valid {
				return false
			}
			if normalized(answer) != normalized(m.Private.Answer) {
				m.LastGuess = answer
				return true
			}
			m.Points[i]++
			m.Note = "Correct! "
		case "skip":
			m.Note = "Skipped · "
		default:
			return false
		}
		m.Note += m.Private.Answer
	} else {
		if c.Action != "answer" || m.Locked[i] || !valid || len(m.Options) > 0 && !slices.Contains(m.Options, answer) {
			return false
		}
		m.Locked[i] = true
		m.Private.Choices[i] = answer
		if !m.Locked[1-i] {
			return true
		}
		a := m.Private.Choices
		match := normalized(a[0]) == normalized(a[1])
		switch m.Game {
		case "emoji":
			m.Note = m.Private.Answer
			for j, v := range a {
				if v == m.Note {
					m.Points[j]++
				}
			}
		case "know":
			m.Note = "Different picks"
			if match {
				m.Note = "Correct prediction!"
				m.Points[1-m.Turn]++
			}
		case "mind":
			m.Note = "Different answers"
			if match {
				m.Note = "In sync!"
				m.Points[0]++
				m.Points[1]++
			}
		}
	}
	m.Reveal = true
	if m.Step == rounds-1 {
		m.finish()
	}
	return true
}
func (m *Match) action(i int, c Command, d int) bool {
	if m.Winner >= 0 {
		return false
	}
	switch m.Game {
	case "memory":
		return m.memory(i, c)
	case "fleet":
		return m.fleet(i, c)
	case "chain":
		return m.chain(i, c)
	case "song":
		return m.song(i, c)
	case "escape":
		return m.unlock(i, c)
	case "pool":
		return m.shot(i, c)
	case "carrom":
		return m.carrom(i, c)
	case "hockey":
		return m.readyHockey(i, c)
	case "ttt":
		return i == m.Turn && c.Action == "mark" && m.mark(c.Piece)
	case "reversi":
		return i == m.Turn && c.Action == "flip" && m.reversi(c.Piece)
	case "rps":
		return m.rps(i, c)
	case "connect":
		return i == m.Turn && c.Action == "drop" && m.drop(c.Piece)
	case "dots":
		return i == m.Turn && c.Action == "edge" && m.edge(c.Piece)
	case "ludo", "snakes":
		return m.act(i, c.Action, c.Piece, d)
	default:
		return m.quiz(i, c)
	}
}
