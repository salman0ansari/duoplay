package engine

type Game interface {
	Init(*Match)
	Apply(*Match, int, Command, int) bool
}
type RealtimeGame interface {
	Game
	Control(*Match, int, Command) bool
	Tick(*Match)
}
type Rules struct {
	Setup func(*Match)
	Play  func(*Match, int, Command) bool
	Roll  func(*Match)
	Move  func(*Match, int)
}

func (r Rules) Init(m *Match) {
	if r.Setup != nil {
		r.Setup(m)
	}
}
func (r Rules) Apply(m *Match, i int, c Command, d int) bool {
	if r.Play != nil {
		return r.Play(m, i, c)
	}
	player, action, piece := i, c.Action, c.Piece

	if player != m.Turn || m.Winner >= 0 {
		return false
	}

	if r.Roll != nil && action == "roll" && len(m.Legal) == 0 {
		m.Die = d
		m.Note = ""
		r.Roll(m)
		if m.Game == "ludo" {
			m.LogLudo(player, -1)
		}
		return true
	}
	if r.Move != nil && action == "move" {
		for _, i := range m.Legal {
			if i == piece {
				r.Move(m, i)
				m.LogLudo(player, i)
				return true
			}
		}
	}
	return false
}

var rules = map[string]Game{}

func Register(id string, g Game) {
	if rules[id] != nil {
		panic(id)
	}
	rules[id] = g
}
func Start(game string, first int) Match {
	m := Match{Game: game, Turn: first, Winner: -1}
	rules[game].Init(&m)
	return m
}
func (m *Match) Action(i int, c Command, d int) bool {
	g := rules[m.Game]
	return g != nil && i >= 0 && i < 2 && m.Winner < 0 && g.Apply(m, i, c, d)
}
func (m *Match) Act(i int, action string, piece, d int) bool {
	return m.Action(i, Command{Action: action, Piece: piece}, d)
}
func (m *Match) Control(i int, c Command) bool {
	g, ok := rules[m.Game].(RealtimeGame)
	return ok && i >= 0 && i < 2 && m.Winner < 0 && m.Locked == [2]bool{true, true} && m.Live != nil && m.Live.Delay == 0 && g.Control(m, i, c)
}
func (m *Match) Tick() {
	if g, ok := rules[m.Game].(RealtimeGame); ok && m.Winner < 0 {
		g.Tick(m)
	}
}
func Has(id string) bool { return rules[id] != nil }
func IDs() []string {
	ids := make([]string, 0, len(rules))
	for id := range rules {
		ids = append(ids, id)
	}
	return ids
}
