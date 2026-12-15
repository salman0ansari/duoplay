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
	if err := room.LoadRooms(dir); err != nil {
		log.Fatal(err)
	}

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
