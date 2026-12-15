package games

import (
	"fmt"
	"math/rand/v2"
	"strings"
)

// One player sees the data, the other knows how to interpret it.
func setupEscape(m *Match) { m.Private.Deck = rand.Perm(9); m.puzzle() }
func (m *Match) puzzle() {
	d := m.Private.Deck
	a, b, c := d[0]+1, d[1]+1, d[2]+1
	var clue, rule, answer string
	switch m.Step {
	case 0:
		m.Prompt = "The station locker"
		clue = fmt.Sprintf("Key tags · amber %d, jade %d, ruby %d", a, b, c)
		rule = "Read the tags in this order: jade, ruby, amber."
		answer = fmt.Sprint(b*100 + c*10 + a)
	case 1:
		m.Prompt = "The signal box"
		clue = fmt.Sprintf("The lamps flash %d, %d, %d times.", d[3]+1, d[4]+1, d[5]+1)
		rule = "Reverse the flashes. Subtract one from each count."
		answer = fmt.Sprintf("%d%d%d", d[5], d[4], d[3])
	case 2:
		m.Prompt = "The last train"
		clue = fmt.Sprintf("Platform %d · coach %d · seat %d", d[6]+1, d[7]+1, d[8]+1)
		rule = "Add the platform and seat. Write that sum as two digits, then the coach."
		answer = fmt.Sprintf("%02d%d", d[6]+d[8]+2, d[7]+1)
	}
	m.Private.Choices[m.Step%2] = clue
	m.Private.Choices[1-m.Step%2] = rule
	m.Private.Answer = answer
}
func (m *Match) unlock(i int, c Command) bool {
	if c.Action != "unlock" || len(c.Text) != 3 {
		return false
	}
	if strings.TrimSpace(c.Text) != m.Private.Answer {
		m.Note = "Locked · compare your clues"
		return true
	}
	m.Step++
	m.Points[i]++
	m.Note = "Lock opened!"
	if m.Step == 3 {
		m.Winner = Tie
		m.Prompt = "You both escaped!"
		m.Private.Choices = [2]string{}
		return true
	}
	m.puzzle()
	return true
}
