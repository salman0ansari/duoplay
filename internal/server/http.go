package server

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"io/fs"
	"log"
	"net/http"
	"os"
	"time"
)

func Run(root fs.FS) {
	dir := os.Getenv("DUOPLAY_DATA")
	if dir == "" {
		dir = "duoplay-data"
	}
	if err := loadRooms(dir); err != nil {
		log.Fatal(err)
	}

	http.HandleFunc("/live", live)
	http.HandleFunc("/duos", duos)
	http.Handle("/", http.FileServer(http.FS(root)))
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	log.Print("DuoPlay listening on :" + port)
	server := http.Server{Addr: ":" + port, ReadHeaderTimeout: 5 * time.Second, IdleTimeout: 60 * time.Second}
	log.Fatal(server.ListenAndServe())
}

// Recover the mutually paired rooms of this browser, even if its recent list
// has rolled over. Never send the other player's credential to the client.
func duos(w http.ResponseWriter, req *http.Request) {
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
