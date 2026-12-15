package server

import (
	"crypto/rand"
	"crypto/sha256"
	"duoplay/internal/games"
	"encoding/base32"
	"encoding/hex"
	"strings"
	"sync"
)

var rooms = map[string]*Room{}

// mu protects the registry, immutable creation identities, and pair stats/keys.
// When both are needed, take Room.update first. Never hold mu during I/O.
var mu sync.RWMutex
var unavailable = map[string]bool{}

func join(c Command) (*Room, int, string) { return admit(c, nil) }

func findRoom(c Command) (*Room, string) {
	mu.Lock()
	defer mu.Unlock()
	code := strings.ToUpper(c.Code)
	if code != "" {
		if unavailable[code] {
			return nil, "Room temporarily unavailable. Try again later"
		}
		if r := rooms[code]; r != nil {
			return r, ""
		}
		return nil, "Room not found or expired"
	}
	var id string
	if c.CreateID != "" {
		if len(c.CreateID) > 128 {
			return nil, "Invalid creation ID"
		}
		// Scope the idempotency key to this browser. Never expose it to peers.
		hash := sha256.Sum256([]byte(c.Key + ":" + c.CreateID))
		id = hex.EncodeToString(hash[:])
		for _, r := range rooms {
			if r.creationHash == id {
				return r, ""
			}
		}
	}
	if !games.Has(c.Game) {
		return nil, "Choose a game"
	}
	if len(rooms) >= 1024 {
		return nil, "Room limit reached"
	}
	for {
		var b [5]byte
		rand.Read(b[:])
		code = base32.StdEncoding.EncodeToString(b[:])
		if rooms[code] == nil && !unavailable[code] {
			break
		}
	}
	r := &Room{Stats: map[string]Record{}, Code: code, Match: games.Start(c.Game, 0), creationHash: id}
	r.keys[0], r.Names[0] = c.Key, c.Name
	rooms[code] = r
	return r, ""
}

func admit(c Command, p *peer) (*Room, int, string) {
	if len(c.Key) < 32 || len(c.Key) > 80 {
		return nil, 0, "Browser key missing"
	}
	digest := sha256.Sum256([]byte(c.Key))
	c.Key = hex.EncodeToString(digest[:])
	c.Name = strings.TrimSpace(c.Name)
	if len([]rune(c.Name)) > 18 || c.Name == "" {
		return nil, 0, "Enter a name up to 18 characters"
	}
	r, err := findRoom(c)
	if err != "" {
		return nil, 0, err
	}
	r.update.Lock()
	defer r.update.Unlock()
	for i, k := range r.keys {
		if k != c.Key && k != "" {
			continue
		}
		if len(r.peers[i]) >= 5 {
			return nil, 0, "Close another tab and retry"
		}
		if k == "" {
			mu.Lock()
			r.keys[i] = c.Key
			mu.Unlock()
		}
		r.Names[i] = c.Name
		if p != nil {
			if r.peers[i] == nil {
				r.peers[i] = make(map[*peer]struct{})
			}
			r.peers[i][p] = struct{}{}
			r.Online[i] = true
			r.startHockey()
			r.startArena()
			r.syncClock(false)
			r.persist()
			r.emit(nil)
		}
		return r, i, ""
	}
	return nil, 0, "Both seats are taken"
}
