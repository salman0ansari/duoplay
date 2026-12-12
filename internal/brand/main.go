// Command brand generates the README-only pixel wordmarks.
// Run from the repository root with go run ./internal/brand.
package main

import (
	"image"
	"image/color"
	"image/draw"
	"image/png"
	"os"
)

// Each byte is one five-bit scanline.
var font = map[rune][7]int{
	'D': {30, 27, 27, 27, 27, 27, 30},
	'U': {27, 27, 27, 27, 27, 27, 14},
	'O': {14, 27, 27, 27, 27, 27, 14},
	'P': {30, 27, 27, 30, 24, 24, 24},
	'L': {24, 24, 24, 24, 24, 24, 31},
	'A': {14, 27, 27, 31, 27, 27, 27},
	'Y': {27, 27, 27, 14, 4, 4, 4},
}

func main() {
	for _, theme := range []string{"dark", "light"} {
		img := image.NewNRGBA(image.Rect(0, 0, 74*16, 20*16))
		fill := func(x, y, w, h int, n uint32) {
			c := color.NRGBA{uint8(n >> 16), uint8(n >> 8), uint8(n), 255}
			draw.Draw(img, image.Rect(x*16, y*16, (x+w)*16, (y+h)*16), image.NewUniform(c), image.Point{}, draw.Src)
		}
		tile := func(x, y int, face, shadow uint32) {
			for j := 2; j >= 0; j -= 2 {
				c := face
				if j > 0 {
					c = shadow
				}
				fill(x+1, y+j, 9, 11, c)
				fill(x, y+j+1, 11, 9, c)
			}
		}
		tile(9, 2, 0xa789ff, 0x6541be)
		for _, p := range [][2]int{{2, 2}, {7, 2}, {7, 7}} {
			fill(9+p[0], 2+p[1], 2, 2, 0xffffff)
		}
		tile(2, 5, 0xff618a, 0xb7326f)
		for y, row := range []int{54, 127, 127, 62, 28, 8} {
			for x := range 7 {
				if row&(1<<x) != 0 {
					fill(4+x, 8+y, 1, 1, 0xffffff)
				}
			}
		}
		ink, shade, accent := uint32(0xffffff), uint32(0x8870cc), uint32(0xff759a)
		if theme == "light" {
			ink = 0x271f47
			shade = 0xc7b7fa
			accent = 0xe5386a
		}
		for i, ch := range "DUOPLAY" {
			face, base := ink, shade
			if i >= 3 {
				face = accent
				base = 0xaf315d
				if theme == "light" {
					base = 0xffabc3
				}
			}
			for j := 1; j >= 0; j-- {
				c := face
				if j > 0 {
					c = base
				}
				for y, row := range font[ch] {
					for x := range 5 {
						if row&(16>>x) != 0 {
							fill(24+i*6+x, 6+y+j, 1, 1, c)
						}
					}
				}
			}
		}
		for _, p := range [][2]int{{1, 2}, {69, 5}, {66, 15}} {
			fill(p[0], p[1]-1, 1, 3, 0xffb938)
			fill(p[0]-1, p[1], 3, 1, 0xffb938)
		}
		f, err := os.Create("assets/brand/header-" + theme + ".png")
		if err != nil {
			panic(err)
		}
		if err := png.Encode(f, img); err != nil {
			panic(err)
		}
		if err := f.Close(); err != nil {
			panic(err)
		}
	}
}
