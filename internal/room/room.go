package room

import (
	"crypto/rand"
	"duoplay/internal/games"
	"encoding/json"
	"log"
	"math/big"
	"sync"
	"time"
)

type Command = games.Command
type Match = games.Match
type Stroke = games.Stroke

const tie = games.Tie

type Room struct {
	lastPush         [2]time.Time
	skating, ticking bool
	PairVotes        [2]bool
	Delivered, Seen  [2]uint64
	// Serialize one room’s mutations and durable writes; never lock another room.
	update sync.Mutex
	Match
	Code                string
	Names               [2]string
	Online, Again       [2]bool
	Score               [2]int
	Rev, Round          int
	keys                [2]string
	peers               [2]map[*peer]struct{}
	creationHash        string
	proposalSeq, inkSeq uint64
	ProposalID          uint64
	Stats               map[string]Record
	Chat                []Message
	Proposal            string
	From                int
	Unsaved             bool `json:"-"`
}

func (r *Room) view(i int) any {
	var choices [2]string
	word := ""
	if r.Reveal {
		choices = r.Private.Choices
	} else {
		choices[i] = r.Private.Choices[i]
	}
	if (r.Game == "draw" || r.Game == "charades") && (i == r.Turn || r.Reveal) {
		word = r.Private.Answer
	}
	var frames [][][2]int
	if r.Table != nil {
		frames = r.Table.Motion
	}
	return struct {
		*Room
		Hand       []int      `json:",omitempty"`
		Motion     [][][2]int `json:",omitempty"`
		Fleet      [36]int
		ServerTime int64
		You        int
		Choices    [2]string
		Word       string
		Totals     map[string]Record
		SaveError  bool
		// Always zero. Tabs opened before these Ludo options were removed reject updates without them.
		TimerSeconds, Deadline int
		Avatars                [2]int
	}{r, r.Private.Hands[i], frames, r.Private.Fleets[i], time.Now().UnixMilli(), i, choices, word, r.totals(), r.Unsaved, 0, 0, [2]int{}}
}
func (r *Room) paused() bool { return r.PauseVotes[0] && r.PauseVotes[1] }
func (r *Room) emit(event any) {
	for i, peers := range r.peers {
		if len(peers) == 0 {
			continue
		}
		payload := event
		if payload == nil {
			payload = r.view(i)
		}
		data, err := json.Marshal(payload)
		if err != nil {
			log.Print(err)
			continue
		}
		for p := range peers {
			p.send(data)
		}
	}
}
func (r *Room) persist() {
	err := save(r)
	r.Unsaved = err != nil
	if err != nil {
		log.Print("Saving room: ", err)
	}
}
func (r *Room) reset(game string) {
	r.Round++
	r.Match = games.Start(game, r.Round%2)
	r.Again = [2]bool{}
	r.Proposal = ""
	r.ProposalID = 0
}
func (r *Room) play(i int, c Command) bool {
	if c.Round != r.Round || (c.Step != r.Step && !(r.Game == "mines" && c.Action == "dig")) {
		return false
	}
	both := r.Online[0] && r.Online[1]
	if c.Action == "switch" {
		if !games.Has(c.Game) || c.Game == r.Game || r.Proposal != "" {
			return false
		}
		if r.Names[1] == "" {
			r.reset(c.Game)
			r.Rev++
		} else {
			r.proposalSeq++
			r.ProposalID = r.proposalSeq
			r.Proposal = c.Game
			r.From = i
		}
		return true
	}
	if c.Action == "decline" && r.Proposal != "" && c.ProposalID == r.ProposalID {
		r.Proposal = ""
		r.ProposalID = 0
		return true
	}
	if !both {
		return false
	}
	if c.Action == "accept" && r.Proposal != "" && c.ProposalID == r.ProposalID && r.From != i && r.Proposal == c.Game {
		r.reset(c.Game)
		r.Rev++
		return true
	}
	if c.Action == "again" && r.Winner >= 0 && !r.Again[i] {
		r.Again[i] = true
		if r.Again[1-i] {
			r.reset(r.Game)
		}
	} else {
		if r.Game == "ludo" && r.paused() {
			return false
		}
		// Simultaneous answers and drawing guesses have their own question guard.
		if c.Rev != r.Rev && !(r.Game == "maze" && c.Action == "walk") && !((r.Game == "hockey" || r.Live != nil) && c.Action == "ready") && !(r.Game == "mines" && c.Action == "dig") && c.Action != "answer" && c.Action != "guess" && c.Action != "clear" {
			return false
		}
		d, err := rand.Int(rand.Reader, big.NewInt(6))
		if err != nil || !r.Action(i, c, 1+int(d.Int64())) {
			return false
		}
		if r.Winner >= 0 {
			if r.Winner < tie {
				r.Score[r.Winner]++
			}
			r.record()
		}
	}
	r.Rev++
	return true
}
