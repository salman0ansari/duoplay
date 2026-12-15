package server

import (
	"encoding/json"
	"time"
)

func (r *Room) activeArena() bool {
	return r.Live != nil && r.Locked == [2]bool{true, true} && r.Winner < 0 && r.Online == [2]bool{true, true}
}
func (r *Room) startArena() {
	if r.ticking || !r.activeArena() {
		return
	}
	r.ticking = true
	go func() {
		ticker := time.NewTicker(time.Second / 20)
		defer ticker.Stop()
		for range ticker.C {
			r.update.Lock()
			if !r.activeArena() {
				r.ticking = false
				r.update.Unlock()
				return
			}
			r.Tick()
			if r.Winner >= 0 {
				if r.Winner < tie {
					r.Score[r.Winner]++
				}
				r.Rev++
				r.record()
				r.persist()
				r.emit(nil)
			} else {
				if r.Live.Frame > 0 && r.Live.Frame%100 == 0 {
					r.persist()
				}
				r.emit(map[string]any{"Frame": r.Live, "Points": r.Points, "Round": r.Round})
			}
			r.update.Unlock()
		}
	}()
}

// Camera negotiation stays between the two seats, outside snapshots and chat.
func (r *Room) signal(i int, c Command) bool {
	if r.Game != "charades" || c.Round != r.Round || c.Step != r.Step || r.Winner >= 0 || len(c.Text) > 12000 || !r.Online[1-i] {
		return false
	}
	data, _ := json.Marshal(map[string]any{"Signal": c.Text, "Round": r.Round, "Step": r.Step})
	for peer := range r.peers[1-i] {
		peer.send(data)
	}
	return true
}
