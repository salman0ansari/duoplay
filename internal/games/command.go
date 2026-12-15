package games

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
