package social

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

func Add(log []Message, player int, text string, reply *Message, now int64) ([]Message, Message) {
	id := uint64(1)
	if n := len(log); n > 0 {
		id = log[n-1].ID + 1
	}
	msg := Message{Player: player, Text: text, ID: id, SentAt: now}
	if reply != nil {
		msg.Reply = &Quote{reply.ID, reply.Player, reply.Text}
	}
	log = append(log, msg)
	if len(log) > 80 {
		log = log[1:]
	}
	return log, msg
}
