package room

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"net/http"
)

// Recover the mutually paired rooms of this browser, even if its recent list
// has rolled over. Never send the other player's credential to the client.
func Duos(w http.ResponseWriter, req *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("Content-Type", "application/json")
	var input struct{ Key string }
	if req.Method != "POST" || json.NewDecoder(http.MaxBytesReader(w, req.Body, 512)).Decode(&input) != nil || len(input.Key) < 32 || len(input.Key) > 80 {
		w.WriteHeader(400)
		return
	}
	digest := sha256.Sum256([]byte(input.Key))
	key := hex.EncodeToString(digest[:])
	mu.RLock()
	var candidates []*Room
	for _, r := range rooms {
		if r.keys[0] == key || r.keys[1] == key {
			candidates = append(candidates, r)
		}
	}
	mu.RUnlock()
	type duo struct{ Code, Name, Partner, Game string }
	result := []duo{}
	for _, r := range candidates {
		r.update.Lock()
		if r.PairVotes == [2]bool{true, true} {
			i := 0
			if r.keys[1] == key {
				i = 1
			}
			result = append(result, duo{r.Code, r.Names[i], r.Names[1-i], r.Game})
		}
		r.update.Unlock()
	}
	json.NewEncoder(w).Encode(result)
}
