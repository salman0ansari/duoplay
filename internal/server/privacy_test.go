package server

import (
	"encoding/json"
	"testing"
)

func TestPrivateViews(t *testing.T) {
	for _, id := range []string{"color", "charades", "cricket", "categories", "mines", "mystery"} {
		r := Room{Match: start(id, 0)}
		r.Private.Choices[0] = "secret"
		data, err := json.Marshal(r.view(1))
		if err != nil {
			t.Fatal(err)
		}
		var v struct {
			Private, Deck, Hands any
			Hand                 []int
			Word                 string
			Choices              [2]string
		}
		if json.Unmarshal(data, &v) != nil || v.Word != "" || v.Private != nil || v.Deck != nil || v.Hands != nil || v.Choices[0] != "" {
			t.Fatalf("%s exposed private state", id)
		}
		if id == "color" && len(v.Hand) != 7 {
			t.Fatal("hand")
		}
	}
}
