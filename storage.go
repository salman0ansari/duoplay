package main

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
)

var dataDir string

type snapshot struct {
	Room    *Room
	Keys    [2]string
	Private Secret
}
type Record struct {
	Wins                     [2]int
	Draws, Together, Matches int
}

func (r *Room) record() {
	result := r.Stats[r.Game]
	result.Matches++
	switch {
	case r.Game == "mind":
		result.Together += r.Points[0]
	case r.Winner == tie:
		result.Draws++
	default:
		result.Wins[r.Winner]++
	}
	r.Stats[r.Game] = result
}

// Count completed matches between the same browser identities, even when
// they have traded places in another room.
func (r *Room) totals() map[string]Record {
	all := map[string]Record{}
	if r.keys[1] == "" {
		return all
	}
	for _, room := range rooms {
		flip := 0
		if room.keys != r.keys {
			if room.keys != [2]string{r.keys[1], r.keys[0]} {
				continue
			}
			flip = 1
		}
		for id, s := range room.Stats {
			a := all[id]
			a.Wins[0] += s.Wins[flip]
			a.Wins[1] += s.Wins[1-flip]
			a.Draws += s.Draws
			a.Matches += s.Matches
			a.Together += s.Together
			all[id] = a
		}
	}
	return all
}
func save(r *Room) error {
	if dataDir == "" {
		return nil
	}
	data, err := json.Marshal(snapshot{r, r.keys, r.Private})
	if err != nil {
		return err
	}
	path := filepath.Join(dataDir, r.Code+".json")
	tmp := path + ".tmp"
	if err = os.WriteFile(tmp, data, 0600); err != nil {
		return err
	}
	return os.Rename(tmp, path)
}
func loadRooms(dir string) error {
	if err := os.MkdirAll(dir, 0700); err != nil {
		return err
	}
	files, err := os.ReadDir(dir)
	if err != nil {
		return err
	}
	for _, f := range files {
		if filepath.Ext(f.Name()) != ".json" {
			continue
		}
		data, err := os.ReadFile(filepath.Join(dir, f.Name()))
		if err != nil {
			return err
		}
		var s snapshot
		if err = json.Unmarshal(data, &s); err != nil {
			return err
		}
		r := s.Room
		if r == nil || r.Code+".json" != f.Name() || games[r.Game].setup == nil {
			return fmt.Errorf("invalid room %s", f.Name())
		}
		r.Private = s.Private
		r.keys = s.Keys
		r.Online = [2]bool{}
		rooms[r.Code] = r
	}
	dataDir = dir
	return nil
}
