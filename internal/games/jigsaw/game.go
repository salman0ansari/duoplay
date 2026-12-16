package jigsaw

import (
	"bytes"
	"duoplay/internal/engine"
	"encoding/base64"
	"image/jpeg"
	"math/rand/v2"
)

func shufflePuzzle(m *engine.Match) {
	m.Line = rand.Perm(16)
	if solved(m.Line) {
		m.Line[0], m.Line[1] = 1, 0
	}
}
func solved(a []int) bool {
	for i, v := range a {
		if i != v {
			return false
		}
	}
	return true
}
func swap(m *engine.Match, i int, c engine.Command) bool {
	if c.Action == "photo" && m.Step == 0 && m.Photo == "" && len(c.Text) < 64000 {
		data, err := base64.StdEncoding.DecodeString(c.Text)
		if err != nil {
			return false
		}
		cfg, err := jpeg.DecodeConfig(bytes.NewReader(data))
		if err != nil || cfg.Width != cfg.Height || cfg.Width > 640 {
			return false
		}
		m.Photo = c.Text
		return true
	}
	a, b := c.Piece, c.Stroke.XY[0]
	if c.Action != "swap" || a < 0 || a >= 16 || b < 0 || b >= 16 || a == b {
		return false
	}
	m.Line[a], m.Line[b] = m.Line[b], m.Line[a]
	m.Step++
	if solved(m.Line) {
		m.Winner = engine.Tie
		m.Note = "Puzzle complete!"
	}
	return true
}

var Game = engine.Rules{Setup: shufflePuzzle, Play: swap}
