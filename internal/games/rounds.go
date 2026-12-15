package games

import (
	"math/rand/v2"
	"slices"
	"strings"
	"unicode"
)

const Tie = 2
const Rounds = 6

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
	Hands   [2][]int `json:",omitempty"`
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
		m.Winner = Tie
	}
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
	m.Private.Deck = rand.Perm(len(decks[m.Game]))[:Rounds]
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
		m.Pass()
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
	if m.Step == Rounds-1 {
		m.finish()
	}
	return true
}
