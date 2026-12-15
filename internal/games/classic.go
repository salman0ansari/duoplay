package games

import (
	"fmt"
	"slices"
	"strings"
)

var winningMarks = [8][3]int{
	{0, 1, 2}, {3, 4, 5}, {6, 7, 8},
	{0, 3, 6}, {1, 4, 7}, {2, 5, 8},
	{0, 4, 8}, {2, 4, 6},
}

func (m *Match) mark(cell int) bool {
	if cell < 0 || cell >= 9 || m.Grid[cell] != 0 {
		return false
	}
	piece := m.Turn + 1
	m.Grid[cell] = piece
	for _, line := range winningMarks {
		if m.Grid[line[0]] == piece && m.Grid[line[1]] == piece && m.Grid[line[2]] == piece {
			m.Line = slices.Clone(line[:])
			m.Winner = m.Turn
			return true
		}
	}
	if slices.Contains(m.Grid[:9], 0) {
		m.Pass()
	} else {
		m.Winner = Tie
	}
	return true
}

const reversiSize = 6
const ReversiCells = reversiSize * reversiSize

func setupReversi(m *Match) {
	m.Grid[14], m.Grid[15], m.Grid[20], m.Grid[21] = 2, 1, 1, 2
	m.Points = [2]int{2, 2}
	m.Legal = m.reversiMoves(m.Turn)
}

func (m *Match) reversiFlips(cell, player int) []int {
	if cell < 0 || cell >= ReversiCells || m.Grid[cell] != 0 {
		return nil
	}
	x, y := cell%reversiSize, cell/reversiSize
	var flips []int
	for dy := -1; dy <= 1; dy++ {
		for dx := -1; dx <= 1; dx++ {
			if dx == 0 && dy == 0 {
				continue
			}
			var bracket []int
			for nx, ny := x+dx, y+dy; nx >= 0 && nx < reversiSize && ny >= 0 && ny < reversiSize; nx, ny = nx+dx, ny+dy {
				next := ny*reversiSize + nx
				piece := m.Grid[next]
				if piece == 0 {
					break
				}
				if piece == player+1 {
					flips = append(flips, bracket...)
					break
				}
				bracket = append(bracket, next)
			}
		}
	}
	return flips
}

func (m *Match) reversiMoves(player int) []int {
	var legal []int
	for cell := range ReversiCells {
		if len(m.reversiFlips(cell, player)) != 0 {
			legal = append(legal, cell)
		}
	}
	return legal
}

func (m *Match) reversi(cell int) bool {
	flips := m.reversiFlips(cell, m.Turn)
	if len(flips) == 0 {
		return false
	}
	player := m.Turn
	m.Grid[cell] = player + 1
	for _, flip := range flips {
		m.Grid[flip] = player + 1
	}
	m.Points[player] += len(flips) + 1
	m.Points[1-player] -= len(flips)
	m.Note = ""
	if legal := m.reversiMoves(1 - player); len(legal) > 0 {
		m.Pass()
		m.Legal = legal
	} else if legal := m.reversiMoves(player); len(legal) > 0 {
		m.Note = "Opponent has no move; turn passes back"
		m.Legal = legal
	} else {
		m.Legal = nil
		m.finish()
	}
	return true
}

const RPSRounds = 5

var rpsOptions = []string{"Rock", "Paper", "Scissors"}

func setupRPS(m *Match) {
	m.Prompt = "Pick a hand"
	m.Options = slices.Clone(rpsOptions)
}

func (m *Match) rps(player int, c Command) bool {
	if m.Reveal {
		if c.Action != "next" || m.Step+1 >= RPSRounds {
			return false
		}
		m.Step++
		m.Note = ""
		m.Reveal = false
		m.Locked = [2]bool{}
		m.Private.Choices = [2]string{}
		return true
	}

	if c.Action != "answer" || m.Locked[player] {
		return false
	}
	pick := slices.IndexFunc(rpsOptions, func(option string) bool {
		return strings.EqualFold(option, strings.TrimSpace(c.Text))
	})
	if pick < 0 {
		return false
	}
	m.Locked[player] = true
	m.Private.Choices[player] = rpsOptions[pick]
	if !m.Locked[1-player] {
		return true
	}

	other := slices.Index(rpsOptions, m.Private.Choices[1-player])
	if other == pick {
		m.Note = "Round tied"
	} else {
		winner, winningHand, losingHand := player, pick, other
		// Paper beats Rock, Scissors beats Paper, Rock beats Scissors.
		if pick != (other+1)%len(rpsOptions) {
			winner, winningHand, losingHand = 1-player, other, pick
		}
		m.Points[winner]++
		m.Note = fmt.Sprintf("%s beats %s", rpsOptions[winningHand], strings.ToLower(rpsOptions[losingHand]))
	}
	m.Reveal = true
	if m.Points[0] == 3 || m.Points[1] == 3 || m.Step+1 == RPSRounds {
		m.finish()
	}
	return true
}
