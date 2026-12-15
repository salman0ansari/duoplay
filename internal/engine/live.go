package engine

type LiveRules struct {
	Rules
	Input func(*Match, int, Command) bool
	Step  func(*Match)
}

func (g LiveRules) Control(m *Match, i int, c Command) bool { return g.Input(m, i, c) }
func (g LiveRules) Tick(m *Match) {
	a := m.Live
	if a.Delay > 0 {
		a.Delay--
		return
	}
	a.Frame++
	for i := range 2 {
		if a.Boost[i] > 0 {
			a.Boost[i]--
		}
	}
	g.Step(m)
}
func Ready(m *Match, i int, c Command) bool {
	if c.Action != "ready" || m.Locked[i] {
		return false
	}
	m.Locked[i] = true
	return true
}
