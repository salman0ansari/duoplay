package games

import (
	"errors"
)
import (
	"duoplay/internal/games/blocks"
	"duoplay/internal/games/quiz"
	"duoplay/internal/games/song"
)

func Validate(r *Match) error {
	switch r.Game {
	case "paper", "tower":
		if len(r.Line) == 0 {
			return errors.New("missing position")
		}
	case "blink":
		if len(r.Line) < 2 || r.Step > 6 {
			return errors.New("invalid sequence")
		}
	case "truth", "typing", "word", "bollywood", "would":
		if r.Step >= len(r.Private.Deck) {
			return errors.New("invalid round")
		}
	case "sudoku":
		if len(r.Line) != 81 || len(r.Private.Deck) != 81 {
			return errors.New("invalid sudoku")
		}
	case "crossword":
		if len(r.Options) == 0 || len(r.Line) != len(r.Options)*len(r.Options) || len(r.Private.Answer) != len(r.Line) {
			return errors.New("invalid crossword")
		}
	case "maze":
		if len(r.Line) != 121 {
			return errors.New("invalid maze")
		}
	case "checkers":
		if len(r.Line) != 64 {
			return errors.New("invalid checkers board")
		}
	case "dominoes":
		if r.Cards == nil {
			return errors.New("missing tiles")
		}
	case "categories":
		if len(r.Private.Deck) != 5 || r.Step >= 5 {
			return errors.New("invalid letters")
		}
	case "golf":
		if r.Golf == nil || r.Step > 2 {
			return errors.New("invalid course")
		}
	case "city":
		if r.City == nil {
			return errors.New("missing city")
		}
	case "color":
		if r.Cards == nil {
			return errors.New("missing deck")
		}
	case "mystery":
		if len(r.Private.Deck) != 1 || len(r.Line) != 3 || len(r.Options) != 4 {
			return errors.New("invalid case")
		}
	case "mines":
		if len(r.Private.Deck) != 36 {
			return errors.New("invalid mines")
		}
	case "jigsaw":
		if len(r.Line) != 16 {
			return errors.New("invalid puzzle")
		}
	case "charades":
		if len(r.Private.Deck) != 6 || r.Step > 5 {
			return errors.New("invalid movies")
		}
	case "pingpong", "foosball", "football", "platform", "racing", "archery", "badminton", "snake", "blocks":
		if r.Live == nil {
			return errors.New("missing arena")
		}
		for i := range 2 {
			if r.Game == "blocks" && (len(r.Live.Fields[i]) != 128 || r.Live.Shape[i] < 0 || r.Live.Shape[i] >= len(blocks.Shapes)) {
				return errors.New("invalid blocks")
			}
			if r.Game == "snake" {
				if len(r.Live.Trails[i]) == 0 {
					return errors.New("missing snake")
				}
				for _, n := range r.Live.Trails[i] {
					if n < 0 || n >= 400 {
						return errors.New("invalid snake")
					}
				}
			}
		}

	case "memory":
		if len(r.Private.Deck) != 16 || len(r.Line) > 2 {
			return errors.New("invalid memory deck")
		}
		for _, p := range r.Line {
			if p < 0 || p >= 16 {
				return errors.New("invalid flipped card")
			}
		}
	case "song":
		if r.Step > 10 || r.Reveal && song.Key(r.Prompt) == "" {
			return errors.New("invalid song round")
		}
	case "escape":
		if len(r.Private.Deck) != 9 || r.Step > 3 || r.Step == 3 && r.Winner < 0 {
			return errors.New("invalid escape puzzle")
		}
	case "carrom", "pool":
		count := 16
		if r.Game == "carrom" {
			count = 20
		}
		if r.Table == nil || len(r.Table.Balls) != count {
			return errors.New("invalid table")
		}
	case "hockey":
		if r.Rink == nil {
			return errors.New("missing rink")
		}
	}
	limit := len(r.Grid)
	if r.Game == "ludo" {
		limit = len(r.Pieces[0])
	}
	for _, p := range r.Legal {
		if p < 0 || p >= limit {
			return errors.New("invalid move index")
		}
	}
	if deck, ok := quiz.Decks[r.Game]; ok {
		if r.Step >= Rounds || len(r.Private.Deck) != Rounds {
			return errors.New("invalid question state")
		}
		for _, index := range r.Private.Deck {
			if index < 0 || index >= len(deck) {
				return errors.New("invalid question index")
			}
		}
	}
	return nil
}
