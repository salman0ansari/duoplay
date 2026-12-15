package server

import (
	"encoding/json"
)

type Quote struct {
	ID     uint64
	Player int
	Text   string
}
type Message struct {
	Reply  *Quote `json:",omitempty"`
	Hearts [2]bool
	ID     uint64
	SentAt int64
	Player int
	Text   string
}

func (r *Room) message(id uint64) *Message {
	for j := range r.Chat {
		if id != 0 && r.Chat[j].ID == id {
			return &r.Chat[j]
		}
	}
	return nil
}
func (r *Room) chatUpdate(msg *Message) {
	r.persist()
	data, _ := json.Marshal(map[string]any{"Receipt": true, "Seen": r.Seen, "Delivered": r.Delivered, "Update": msg, "SaveError": r.Unsaved})
	for _, peers := range r.peers {
		for p := range peers {
			if p.chatUpdates {
				p.send(data)
			}
		}
	}
}
