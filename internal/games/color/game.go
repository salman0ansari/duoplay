package color

import (
	"duoplay/internal/engine"
	"math/rand/v2"
	"slices"
)

func deal(m *engine.Match) {
	m.Cards = &engine.Discard{}
	m.Private.Deck = rand.Perm(48)
	for i := range 2 {
		drawCards(m, i, 7)
	}
	m.Cards.Top = m.Private.Deck[0]
	m.Private.Deck = m.Private.Deck[1:]
}
func drawCards(m *engine.Match, i, n int) {
	d := m.Cards
	for range n {
		if len(m.Private.Deck) == 0 {
			if len(d.Pile) == 0 {
				break
			}
			m.Private.Deck = d.Pile
			d.Pile = nil
			rand.Shuffle(len(m.Private.Deck), func(a, b int) { m.Private.Deck[a], m.Private.Deck[b] = m.Private.Deck[b], m.Private.Deck[a] })
		}
		m.Private.Hands[i] = append(m.Private.Hands[i], m.Private.Deck[0])
		m.Private.Deck = m.Private.Deck[1:]
	}
	d.Count[i] = len(m.Private.Hands[i])
}
func card(m *engine.Match, i int, c engine.Command) bool {
	if i != m.Turn || c.Action != "card" {
		return false
	}
	d := m.Cards
	n := c.Piece
	if n == -1 {
		drawCards(m, i, max(1, d.Debt))
		d.Debt = 0
		m.Pass()
		return true
	}
	j := slices.Index(m.Private.Hands[i], n)
	if j < 0 || d.Debt > 0 && n%12 != 11 || n/12 != d.Top/12 && n%12 != d.Top%12 {
		return false
	}
	d.Pile = append(d.Pile, d.Top)
	d.Top = n
	m.Private.Hands[i] = slices.Delete(m.Private.Hands[i], j, j+1)
	d.Count[i]--
	if d.Count[i] == 0 {
		m.Winner = i
	}
	if n%12 == 11 {
		d.Debt += 2
	}
	if n%12 != 10 {
		m.Pass()
	}
	return true
}

var Game = engine.Rules{Setup: deal, Play: card}
