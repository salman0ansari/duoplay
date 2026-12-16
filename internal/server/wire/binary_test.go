package wire

import (
	"bytes"
	"compress/gzip"
	"io"
	"testing"
)

func TestCodec(t *testing.T) {
	c, ok := Input([]byte{1, 0, 0, 0, 5, 255, 236, 0, 33, 0, 0, 0, 0, 0, 0})
	if !ok || c.Piece != -20 || c.Round != 5 || c.Stroke.XY[0] != 33 {
		t.Fatal(c)
	}
	if _, ok := Input(nil); ok {
		t.Fatal("short input")
	}
	raw := bytes.Repeat([]byte("DuoPlay"), 200)
	b, ok := Encode(raw)
	if !ok {
		t.Fatal("compression")
	}
	r, err := gzip.NewReader(bytes.NewReader(b))
	if err != nil {
		t.Fatal(err)
	}
	got, _ := io.ReadAll(r)
	if !bytes.Equal(got, raw) {
		t.Fatal("bad round trip")
	}
}
