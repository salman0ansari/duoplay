package main

import (
	"duoplay/internal/server"
	"embed"
	"io/fs"
)

//go:embed all:web/dist
var assets embed.FS

func main() {
	root, err := fs.Sub(assets, "web/dist")
	if err != nil {
		panic(err)
	}
	server.Run(root)
}
