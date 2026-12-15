package server

import (
	"strings"
	"time"
)

func (r *Room) handle(i int, c Command) bool {
	text := strings.TrimSpace(c.Text)
	switch c.Action {
	case "signal":
		return r.signal(i, c)
	case "control":
		return r.activeArena() && c.Round == r.Round && r.Control(i, c)
	case "skate":
		return r.skate(i, c)
	case "pair", "unpair":
		if r.Names[1] == "" {
			return false
		}
		if c.Action == "unpair" {
			r.PairVotes = [2]bool{}
		} else {
			r.PairVotes[i] = true
		}
		r.persist()
		r.emit(nil)
	case "pause":
		if r.Game != "ludo" || r.Winner >= 0 || r.Round != c.Round || !r.Online[0] || !r.Online[1] {
			return false
		}
		was := r.paused()
		if was {
			r.PauseVotes = [2]bool{}
		} else {
			r.PauseVotes[i] = !r.PauseVotes[i]
		}
		if was != r.paused() {
			r.Rev++
			r.syncClock(false)
		}
		r.persist()
		r.emit(nil)
	case "timer":
		if r.Game != "ludo" || i != 0 || len(r.History) > 0 || r.Round != c.Round || r.Die != 0 {
			return false
		}
		switch c.Piece {
		case -1, 15, 30, 60:
			r.TimerSeconds = c.Piece
		default:
			return false
		}
		r.syncClock(true)
		r.persist()
		r.emit(nil)
	case "avatar":
		if r.Game != "ludo" || c.Piece < 0 || c.Piece >= 8 {
			return false
		}
		r.Avatars[i] = c.Piece
		r.persist()
		r.emit(nil)
	case "heart":
		msg := r.message(c.MessageID)
		if msg == nil {
			return false
		}
		msg.Hearts[i] = !msg.Hearts[i]
		r.chatUpdate(msg)
	case "delivered", "seen":
		msg := r.message(c.MessageID)
		if msg == nil || msg.Player == i {
			return false
		}
		if c.Action == "seen" {
			if r.Seen[i] >= msg.ID {
				return false
			}
			r.Seen[i] = msg.ID
		} else if r.Delivered[i] >= msg.ID {
			return false
		}
		r.Delivered[i] = max(msg.ID, r.Delivered[i])
		r.chatUpdate(nil)
	case "chat":
		if text == "" || len([]rune(text)) > 300 {
			return false
		}
		id := uint64(1)
		if n := len(r.Chat); n > 0 {
			id = r.Chat[n-1].ID + 1
		}
		msg := Message{Player: i, Text: text, ID: id, SentAt: time.Now().UnixMilli()}
		if original := r.message(c.MessageID); original != nil {
			msg.Reply = &Quote{original.ID, original.Player, original.Text}
		}
		r.Chat = append(r.Chat, msg)
		if len(r.Chat) > 80 {
			r.Chat = r.Chat[1:]
		}
		r.persist()
		r.emit(map[string]any{"Message": msg, "SaveError": r.Unsaved})
	case "react":
		switch text {
		case "❤️", "😂", "🔥", "👏", "😮", "😘":
			r.emit(map[string]any{"Reaction": Message{Player: i, Text: text}})
		default:
			return false
		}
	case "stroke":
		if r.Game != "draw" || r.Turn != i || r.Reveal || !r.Online[1-i] || r.Round != c.Round || r.Step != c.Step || len(r.Ink) >= 6000 || !validStroke(c.Stroke) {
			return false
		}
		r.Ink = append(r.Ink, c.Stroke)
		r.inkSeq++
		// Keep individual segments cheap: append one record, not an entire canvas.
		// A full checkpoint on pen-up (or any other save) compacts the journal.
		if r.Unsaved || appendInk(r, c.Stroke) != nil {
			r.persist()
		}
		r.emit(map[string]any{"Stroke": c.Stroke, "SaveError": r.Unsaved})
	case "flush":
		if r.Game != "draw" || i != r.Turn || c.Round != r.Round || c.Step != r.Step {
			return false
		}
		r.persist()
	default:
		before := r.Round
		if !r.play(i, c) {
			return false
		}
		r.startHockey()
		r.startArena()
		if r.Round != before || c.Action == "move" || (c.Action == "roll" && len(r.Legal) == 0) {
			r.syncClock(true)
		}
		r.persist()
		if r.Table != nil {
			defer func() { r.Table.Motion = nil }()
		}
		// Avoid interrupting a live pointer stroke when the partner guesses.
		if c.Action == "guess" && !r.Reveal {
			r.emit(map[string]any{"Guess": r.LastGuess, "Rev": r.Rev, "SaveError": r.Unsaved})
		} else {
			r.emit(nil)
		}
	}
	return true
}
