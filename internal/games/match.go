package games

type LudoEvent struct {
	Player, Die, Pawn int
	Pieces            [2][4]int
	Note              string
}
type Match struct {
	Live  *Arena   `json:",omitempty"`
	Golf  *Course  `json:",omitempty"`
	Photo string   `json:",omitempty"`
	Cards *Discard `json:",omitempty"`
	City  *City    `json:",omitempty"`

	Rink       *Rink  `json:",omitempty"`
	Table      *Table `json:",omitempty"`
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
type rules struct {
	play  func(*Match, int, Command) bool
	setup func(*Match)
	roll  func(*Match)
	move  func(*Match, int)
}

var games = map[string]rules{
	"racing":     {setup: arena, play: (*Match).ready},
	"badminton":  {setup: arena, play: (*Match).ready},
	"blocks":     {setup: arena, play: (*Match).ready},
	"snake":      {setup: arena, play: (*Match).ready},
	"archery":    {setup: arena, play: (*Match).ready},
	"cricket":    {setup: setupGrid, play: (*Match).duel},
	"penalty":    {setup: setupGrid, play: (*Match).duel},
	"categories": {setup: setupLetters, play: (*Match).duel},
	"color":      {setup: deal, play: (*Match).card},
	"mines":      {setup: plant, play: (*Match).dig},
	"mystery":    {setup: caseFile, play: (*Match).investigate},
	"city":       {setup: found, play: (*Match).build},
	"jigsaw":     {setup: shufflePuzzle, play: (*Match).swap},
	"charades":   {setup: movies, play: (*Match).mime},
	"golf":       {setup: course, play: (*Match).putt},

	"hockey":  {setup: setupHockey, play: (*Match).readyHockey},
	"carrom":  {setup: setupCarrom, play: (*Match).carrom},
	"pool":    {setup: setupPool, play: (*Match).shot},
	"escape":  {setup: setupEscape, play: (*Match).unlock},
	"song":    {setup: setupGrid, play: (*Match).song},
	"chain":   {setup: setupGrid, play: (*Match).chain},
	"fleet":   {setup: setupFleet, play: (*Match).fleet},
	"memory":  {setup: setupMemory, play: (*Match).memory},
	"connect": {setup: setupGrid, play: turnAction("drop", (*Match).Drop)},
	"dots":    {setup: setupGrid, play: turnAction("edge", (*Match).Edge)},
	"know":    {setup: setupQuiz, play: (*Match).quiz},
	"mind":    {setup: setupQuiz, play: (*Match).quiz},
	"draw":    {setup: setupQuiz, play: (*Match).quiz},
	"emoji":   {setup: setupQuiz, play: (*Match).quiz},
	"ttt":     {setup: setupGrid, play: turnAction("mark", (*Match).mark)},
	"reversi": {setup: setupReversi, play: turnAction("flip", (*Match).reversi)},
	"rps":     {setup: setupRPS, play: (*Match).rps},
	"ludo":    {setup: setupLudo, roll: rollLudo, move: moveLudo},
	"snakes":  {setup: setupSnakes, roll: rollSnakes},
}

func Start(game string, first int) Match {
	m := Match{Game: game, Winner: -1, Turn: first}
	games[game].setup(&m)
	return m
}
func (m *Match) Act(player int, action string, piece, d int) bool {
	if player != m.Turn || m.Winner >= 0 {
		return false
	}
	r := games[m.Game]
	if action == "roll" && len(m.Legal) == 0 {
		m.Die = d
		m.Note = ""
		r.roll(m)
		if m.Game == "ludo" {
			m.LogLudo(player, -1)
		}
		return true
	}
	if action == "move" {
		for _, i := range m.Legal {
			if i == piece {
				r.move(m, i)
				m.LogLudo(player, i)
				return true
			}
		}
	}
	return false
}
func (m *Match) Pass() { m.Turn = 1 - m.Turn; m.Sixes = 0 }

func Has(id string) bool { _, ok := games[id]; return ok }
func IDs() []string {
	var ids []string
	for id := range games {
		ids = append(ids, id)
	}
	return ids
}
