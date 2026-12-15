package games

func turnAction(name string, apply func(*Match, int) bool) func(*Match, int, Command) bool {
	return func(m *Match, i int, c Command) bool {
		return i == m.Turn && c.Action == name && apply(m, c.Piece)
	}
}

func (m *Match) Action(i int, c Command, d int) bool {
	if i < 0 || i > 1 || m.Winner >= 0 {
		return false
	}
	rules := games[m.Game]
	if rules.play != nil {
		return rules.play(m, i, c)
	}
	return rules.roll != nil && m.Act(i, c.Action, c.Piece, d)
}
