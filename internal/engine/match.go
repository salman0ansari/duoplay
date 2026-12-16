package engine

import (
	"duoplay/internal/engine/physics"
	"strings"
	"unicode"
)

type LudoEvent struct {
	Player, Die, Pawn int
	Pieces            [2][4]int
	Note              string
}
type Match struct {
	Until int64    `json:",omitempty"`
	Moves []int    `json:",omitempty"`
	Live  *Arena   `json:",omitempty"`
	Golf  *Course  `json:",omitempty"`
	Photo string   `json:",omitempty"`
	Cards *Discard `json:",omitempty"`
	City  *City    `json:",omitempty"`

	Rink       *physics.Rink  `json:",omitempty"`
	Table      *physics.Table `json:",omitempty"`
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
func (m *Match) Finish() {
	switch {
	case m.Points[0] > m.Points[1]:
		m.Winner = 0
	case m.Points[0] < m.Points[1]:
		m.Winner = 1
	default:
		m.Winner = Tie
	}
}

func Normalize(s string) string {
	return strings.Map(func(c rune) rune {
		if unicode.IsSpace(c) || unicode.IsPunct(c) {
			return -1
		}
		return unicode.ToLower(c)
	}, s)
}
func (m *Match) LogLudo(player, pawn int) {
	m.History = append(m.History, LudoEvent{player, m.Die, pawn, m.Pieces, m.Note})
}

type Command struct {
	MessageID                     uint64
	ChatUpdates                   bool
	Typing, SupportsTyping        bool
	Text                          string
	Stroke                        Stroke
	Round, Step                   int
	Game, Code, Name, Key, Action string
	Rev, Piece                    int
	CreateID, RequestID           string
	ProposalID                    uint64
}

func (m *Match) Pass() { m.Turn = 1 - m.Turn; m.Sixes = 0 }

type City struct{ Funds, Population, Power, Parks int }

type Vec struct{ X, Y float64 }
type Course struct {
	Balls   [2]Vec
	Cup     Vec
	Bumpers []Vec
	Strokes [2]int
	Path    []Vec
	Player  int
}

type Discard struct {
	Top, Debt int
	Count     [2]int
	Pile      []int
}

// Coordinates use a 100-unit square. Snake and blocks use integer cells.
type Arena struct {
	Frame              int
	Players            [2]Vec
	Ball, Velocity     Vec
	Trails             [2][]int
	Direction, Pending [2]int
	Fields             [2][]int
	Shape              [2]int
	Delay              int
	Boost              [2]int
}

func (m *Match) Eliminate(dead [2]bool) {
	if dead[0] && dead[1] {
		m.Winner = Tie
	} else if dead[0] {
		m.Winner = 1
	} else if dead[1] {
		m.Winner = 0
	}
}
