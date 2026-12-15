package main

import (
	"duoplay/internal/server"
	"embed"
	"io/fs"
)

//go:embed web
var assets embed.FS

func main() {
	root, err := fs.Sub(assets, "web")
	if err != nil {
		panic(err)
	}
	server.Run(root)
}
