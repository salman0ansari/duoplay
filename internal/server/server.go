package server

import (
	"duoplay/internal/room"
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
	if err := room.Open(dir); err != nil {
		log.Fatal(err)
	}

	key, err := room.EnablePush()
	if err != nil {
		log.Fatal(err)
	}
	http.HandleFunc("/push-key", func(w http.ResponseWriter, req *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		w.Write([]byte(key))
	})
	http.HandleFunc("/live", room.Live)
	http.HandleFunc("/duos", room.Duos)
	http.Handle("/", http.FileServer(http.FS(root)))
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	log.Print("DuoPlay listening on :" + port)
	server := http.Server{Addr: ":" + port, ReadHeaderTimeout: 5 * time.Second, IdleTimeout: 60 * time.Second}
	log.Fatal(server.ListenAndServe())
}
