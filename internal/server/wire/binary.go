// Package wire handles the optional duo.v1 subprotocol. Existing text clients
// continue to receive JSON. Frequent controls use fixed-width big-endian fields.
package wire

import (
	"bytes"
	"compress/gzip"
	"duoplay/internal/engine"
	"encoding/binary"
	"sync"
)

const Protocol = "duo.v1"

func Input(b []byte) (engine.Command, bool) {
	var c engine.Command
	if len(b) != 15 || b[0] < 1 || b[0] > 2 {
		return c, false
	}
	c.Action = []string{"", "control", "skate"}[b[0]]
	c.Round = int(binary.BigEndian.Uint32(b[1:5]))
	c.Piece = int(int16(binary.BigEndian.Uint16(b[5:7])))
	for i := range 4 {
		c.Stroke.XY[i] = int(int16(binary.BigEndian.Uint16(b[7+2*i:])))
	}
	return c, true
}

var writers = sync.Pool{New: func() any { w, _ := gzip.NewWriterLevel(nil, gzip.BestSpeed); return w }}

func Encode(data []byte) ([]byte, bool) {
	if len(data) < 420 {
		return data, false
	}
	var b bytes.Buffer
	w := writers.Get().(*gzip.Writer)
	w.Reset(&b)
	w.Write(data)
	w.Close()
	w.Reset(nil)
	writers.Put(w)
	if b.Len() >= len(data) {
		return data, false
	}
	return b.Bytes(), true
}
