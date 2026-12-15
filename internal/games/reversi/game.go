package reversi

import (
	"duoplay/internal/engine"
)

const reversiSize = 6
const ReversiCells = reversiSize * reversiSize

func setupReversi(m *engine.Match) {
	m.Grid[14], m.Grid[15], m.Grid[20], m.Grid[21] = 2, 1, 1, 2
	m.Points = [2]int{2, 2}
	m.Legal = reversiMoves(m, m.Turn)
}

func reversiFlips(m *engine.Match, cell, player int) []int {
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

func reversiMoves(m *engine.Match, player int) []int {
	var legal []int
	for cell := range ReversiCells {
		if len(reversiFlips(m, cell, player)) != 0 {
			legal = append(legal, cell)
		}
	}
	return legal
}

func reversi(m *engine.Match, cell int) bool {
	flips := reversiFlips(m, cell, m.Turn)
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
	if legal := reversiMoves(m, 1-player); len(legal) > 0 {
		m.Pass()
		m.Legal = legal
	} else if legal := reversiMoves(m, player); len(legal) > 0 {
		m.Note = "Opponent has no move; turn passes back"
		m.Legal = legal
	} else {
		m.Legal = nil
		m.Finish()
	}
	return true
}

func play(m *engine.Match, i int, c engine.Command) bool {
	return i == m.Turn && c.Action == "flip" && reversi(m, c.Piece)
}

var Game = engine.Rules{Setup: setupReversi, Play: play}
