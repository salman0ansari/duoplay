package room

import (
	"bufio"
	"duoplay/internal/games"
	"duoplay/internal/storage"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"os"
	"path/filepath"
	"strings"
)

var dataDir string
var database *storage.Store

type snapshot struct {
	Room                *Room
	Keys                [2]string
	Private             games.Secret
	CreationHash        string `json:",omitempty"`
	ProposalSeq, InkSeq uint64
}
type Record struct {
	Wins                     [2]int
	Draws, Together, Matches int
}

func (r *Room) record() {
	mu.Lock()
	defer mu.Unlock()
	result := r.Stats[r.Game]
	result.Matches++
	switch {
	case r.Game == "city" && r.Note == "Out of land":
	case r.Game == "platform" || r.Game == "truth" || r.Game == "would" || r.Game == "maze" || r.Game == "sudoku" || r.Game == "crossword" || r.Game == "escape" || r.Game == "city" || r.Game == "jigsaw" || r.Game == "mystery":
		result.Together++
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
	mu.RLock()
	defer mu.RUnlock()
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

// All disk operations for a live room are serialized by that room's update
// lock. A failed write never replaces the previous complete snapshot.
func writeSync(path string, flags int, data []byte) error {
	f, err := os.OpenFile(path, os.O_CREATE|os.O_WRONLY|flags, 0600)
	if err != nil {
		return err
	}
	_, err = f.Write(data)
	if err == nil {
		err = f.Sync()
	}
	closeErr := f.Close()
	if err != nil {
		return err
	}
	return closeErr
}
func save(r *Room) error {
	if dataDir == "" {
		return nil
	}
	data, err := json.Marshal(snapshot{Room: r, Keys: r.keys, Private: r.Private, CreationHash: r.creationHash, ProposalSeq: r.proposalSeq, InkSeq: r.inkSeq})
	if err != nil {
		return err
	}
	path := filepath.Join(dataDir, r.Code+".json")
	if database != nil {
		if err = database.Save(r.Code, r.Game, data); err != nil {
			return err
		}
	} else {
		tmp := path + ".tmp"
		if err = writeSync(tmp, os.O_TRUNC, data); err != nil {
			return err
		}
		if err = os.Rename(tmp, path); err != nil {
			return err
		}
	}
	// After a crash between rename and journal cleanup, the persisted sequence
	// number lets replay skip segments already represented by this snapshot.
	if r.inkSeq != 0 || r.Game == "draw" {
		if err = os.Remove(path + ".ink"); err != nil && !errors.Is(err, os.ErrNotExist) {
			return err
		}
	}
	return nil
}

type inkRecord struct {
	Seq         uint64
	Round, Step int
	Stroke      Stroke
}

func validStroke(st Stroke) bool {
	if st.Color < 0 || st.Color > 6 || st.Width < 1 || st.Width > 45 {
		return false
	}
	for _, n := range st.XY {
		if n < 0 || n > 1000 {
			return false
		}
	}
	return true
}
func appendInk(r *Room, st Stroke) error {
	if dataDir == "" {
		return nil
	}
	line, err := json.Marshal(inkRecord{r.inkSeq, r.Round, r.Step, st})
	if err != nil {
		return err
	}
	return writeSync(filepath.Join(dataDir, r.Code+".json.ink"), os.O_APPEND, append(line, '\n'))
}
func replayInk(path string, r *Room) error {
	f, err := os.Open(path + ".ink")
	if errors.Is(err, os.ErrNotExist) {
		return nil
	}
	if err != nil {
		return err
	}
	defer f.Close()
	rd := bufio.NewReader(f)
	for {
		line, err := rd.ReadSlice('\n')
		if errors.Is(err, io.EOF) {
			return nil
		} // No complete final record was committed.
		if err != nil {
			return err
		}
		var entry inkRecord
		if err = json.Unmarshal(line, &entry); err != nil {
			return err
		}
		if entry.Seq <= r.inkSeq {
			continue
		}
		if entry.Seq != r.inkSeq+1 || entry.Round != r.Round || entry.Step != r.Step ||
			r.Game != "draw" || r.Reveal || len(r.Ink) >= 6000 || !validStroke(entry.Stroke) {
			return errors.New("inconsistent drawing journal")
		}
		r.Ink = append(r.Ink, entry.Stroke)
		r.inkSeq = entry.Seq
	}
}
func validateRoom(r *Room) error {
	if len(r.Code) != 8 || strings.Trim(r.Code, "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567") != "" || !games.Has(r.Game) ||
		r.Turn < 0 || r.Turn > 1 || r.Winner < -1 || r.Winner > tie || r.Step < 0 || r.Round < 0 || r.Rev < 0 || len(r.Ink) > 6000 {
		return errors.New("invalid match state")
	}
	for i, key := range r.keys {
		if i == 1 && key == "" && r.Names[i] == "" {
			continue
		}
		digest, err := hex.DecodeString(key)
		if err != nil || len(digest) != 32 || r.Names[i] == "" {
			return errors.New("invalid saved seat")
		}
	}
	if r.Proposal != "" && (!games.Has(r.Proposal) || r.From < 0 || r.From > 1) {
		return errors.New("invalid proposed game")
	}
	return games.Validate(&r.Match)
}
func readRoom(path string) (*Room, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}
	return decodeRoom(path, data)
}
func decodeRoom(path string, data []byte) (*Room, error) {
	var err error
	var s snapshot
	if err = json.Unmarshal(data, &s); err != nil {
		return nil, err
	}
	r := s.Room
	if r == nil || r.Code+".json" != filepath.Base(path) {
		return nil, fmt.Errorf("invalid room file %s", filepath.Base(path))
	}
	r.Private, r.keys = s.Private, s.Keys
	r.inkSeq, r.creationHash = s.InkSeq, s.CreationHash
	r.proposalSeq = max(s.ProposalSeq, r.ProposalID)
	if r.Proposal != "" && r.ProposalID == 0 { // Snapshot from before proposal IDs.
		r.proposalSeq++
		r.ProposalID = r.proposalSeq
	}
	if r.Stats == nil {
		r.Stats = map[string]Record{}
	}
	for j := range r.Chat {
		if r.Chat[j].ID == 0 {
			r.Chat[j].ID = uint64(j + 1)
		}
	}
	r.Deadline = 0
	r.Online = [2]bool{}
	if err = validateRoom(r); err != nil {
		return nil, err
	}
	if err = replayInk(path, r); err != nil {
		return nil, err
	}
	return r, nil
}

// Startup only. Leave unreadable snapshots in place, reserve their codes and
// let healthy rooms run; a missing/unreadable data directory remains fatal.
func LoadRooms(dir string) error { return restore(dir, nil) }

// Open imports legacy room files once per code. Existing database rows always win.
func Open(dir string) error {
	db, err := storage.Open(dir)
	if err != nil {
		return err
	}
	if err = restore(dir, db); err != nil {
		db.Close()
		return err
	}
	return nil
}
func restore(dir string, db *storage.Store) error {
	if err := os.MkdirAll(dir, 0700); err != nil {
		return err
	}
	files, err := os.ReadDir(dir)
	if err != nil {
		return err
	}
	restored := map[string]*Room{}
	blocked := map[string]bool{}
	if db != nil {
		err = db.Each(func(code string, data []byte) {
			if len(code) != 8 || strings.Trim(code, "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567") != "" {
				return
			}
			r, e := decodeRoom(filepath.Join(dir, code+".json"), data)
			if e != nil {
				blocked[code] = true
				log.Printf("Room %q unavailable: %v", code, e)
				return
			}
			restored[code] = r
		})
		if err != nil {
			return err
		}
	}
	var imported []*Room
	for _, f := range files {
		code := strings.TrimSuffix(f.Name(), ".json")
		if restored[code] != nil || blocked[code] {
			continue
		}

		if filepath.Ext(f.Name()) != ".json" {
			continue
		}
		r, err := readRoom(filepath.Join(dir, f.Name()))
		if err != nil {
			blocked[strings.TrimSuffix(f.Name(), ".json")] = true
			log.Printf("Room %q unavailable; original file retained: %v", f.Name(), err)
			continue
		}
		restored[r.Code] = r
		imported = append(imported, r)
	}
	rooms, unavailable, dataDir, database = restored, blocked, dir, db
	if db != nil {
		for _, r := range imported {
			if err := save(r); err != nil {
				return err
			}
		}
	}
	return nil
}
