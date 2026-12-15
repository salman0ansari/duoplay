package games

import (
	"fmt"
	"math/rand/v2"
	"strconv"
	"strings"
)

func setupLetters(m *Match) {
	m.Private.Deck = rand.Perm(20)[:5]
	m.letter()
}
func (m *Match) letter() { m.Prompt = string("ABCDEFGHJKLMNPRSTUVW"[m.Private.Deck[m.Step]]) }

func (m *Match) duel(i int, c Command) bool {
	if m.Reveal {
		if c.Action != "next" {
			return false
		}
		m.Step++
		m.Reveal = false
		m.Locked = [2]bool{}
		m.Private.Choices = [2]string{}
		m.Note = ""
		if m.Game == "categories" {
			m.letter()
		}
		return true
	}
	if c.Action != "answer" || m.Locked[i] {
		return false
	}
	v := strconv.Itoa(c.Piece)
	switch m.Game {
	case "categories":
		parts := strings.Split(c.Text, "|")
		if len(parts) != 4 {
			return false
		}
		seen := map[string]bool{}
		for _, a := range parts {
			k := normalized(a)
			if len(a) > 80 || len(k) < 2 || !strings.HasPrefix(strings.ToUpper(k), m.Prompt) || seen[k] {
				return false
			}
			seen[k] = true
		}
		v = c.Text
	case "penalty":
		if c.Piece < 0 || c.Piece > 2 {
			return false
		}
	case "cricket":
		if c.Piece < 1 || c.Piece > 6 {
			return false
		}
	}
	if m.Game == "categories" && !m.Locked[1-i] {
		m.Points[i]++
	}
	m.Private.Choices[i] = v
	m.Locked[i] = true
	if !m.Locked[1-i] {
		return true
	}
	a := m.Private.Choices
	m.Reveal = true
	switch m.Game {
	case "categories":
		b := strings.Split(a[1], "|")
		for j, x := range strings.Split(a[0], "|") {
			points := 2
			if normalized(x) == normalized(b[j]) {
				points = 1
			}
			m.Points[0] += points
			m.Points[1] += points
		}
		if m.Step == 4 {
			m.finish()
		}
	case "penalty":
		m.Note = "Saved!"
		if a[0] != a[1] {
			m.Points[m.Turn]++
			m.Note = "Goal!"
		}
		m.Pass()
		if m.Step == 9 {
			m.finish()
		}
	case "cricket":
		m.Grid[0]++
		if a[0] == a[1] {
			m.Note = "Out!"
		} else {
			runs, _ := strconv.Atoi(a[m.Turn])
			m.Points[m.Turn] += runs
			m.Note = fmt.Sprintf("%d runs", runs)
		}
		if m.Grid[1] == 1 && m.Points[m.Turn] > m.Points[1-m.Turn] {
			m.finish()
		} else if a[0] == a[1] || m.Grid[0] == 6 {
			if m.Grid[1] == 1 {
				m.finish()
			} else {
				m.Pass()
				m.Grid[1] = 1
				m.Grid[0] = 0
				m.Note += " · Change innings"
			}
		}
	}
	return true
}
