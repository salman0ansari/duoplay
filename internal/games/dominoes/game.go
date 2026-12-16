package dominoes

import (
	"duoplay/internal/engine"
	"math/rand/v2"
	"slices"
)

var Game = engine.Rules{Setup: setup, Play: play}

func setup(m *engine.Match) {
	var deck []int
	for a := range 7 {
		for b := a; b <= 6; b++ {
			deck = append(deck, 10*a+b)
		}
	}
	rand.Shuffle(len(deck), func(i, j int) { deck[i], deck[j] = deck[j], deck[i] })
	m.Cards = &engine.Discard{Count: [2]int{7, 7}}
	for i := range 2 {
		m.Private.Hands[i] = slices.Clone(deck[i*7 : i*7+7])
	}
	m.Private.Deck = deck[14:]
}
func fits(n, v int) bool { return n/10 == v || n%10 == v }
func play(m *engine.Match, i int, c engine.Command) bool {
	if i != m.Turn || c.Action != "play" {
		return false
	}
	n := c.Piece
	hand := m.Private.Hands[i]
	a, b := -1, -1
	if len(m.Line) > 0 {
		a = m.Line[0] / 10
		b = m.Line[len(m.Line)-1] % 10
	}
	if n < 0 {
		if a < 0 {
			return false
		}
		for _, h := range hand {
			if fits(h, a) || fits(h, b) {
				return false
			}
		}
		if len(m.Private.Deck) > 0 {
			m.Private.Hands[i] = append(hand, m.Private.Deck[0])
			m.Private.Deck = m.Private.Deck[1:]
			m.Cards.Count[i]++
			return true
		}
		m.Step++
		m.Pass()
		if m.Step == 2 {
			for j, h := range m.Private.Hands {
				for _, v := range h {
					m.Points[1-j] += v/10 + v%10
				}
			}
			m.Finish()
		}
		return true
	}
	j := slices.Index(hand, n)
	if j < 0 {
		return false
	}
	if a < 0 {
		m.Line = []int{n}
	} else if c.Text == "left" && fits(n, a) {
		if n%10 != a {
			n = n%10*10 + n/10
		}
		m.Line = append([]int{n}, m.Line...)
	} else if c.Text == "right" && fits(n, b) {
		if n/10 != b {
			n = n%10*10 + n/10
		}
		m.Line = append(m.Line, n)
	} else {
		return false
	}
	m.Private.Hands[i] = slices.Delete(hand, j, j+1)
	m.Cards.Count[i]--
	m.Step = 0
	if len(hand) == 1 {
		m.Winner = i
	}
	m.Pass()
	return true
}
