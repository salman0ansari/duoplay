package server

import "testing"

func TestTypingOnlyReachesPartner(t *testing.T) {
	r := &Room{Rev: 7}
	a, b := &peer{out: make(chan []byte, 2)}, &peer{out: make(chan []byte, 2)}
	b.supportsTyping = true
	legacy := &peer{out: make(chan []byte, 2)}
	r.peers[0] = map[*peer]struct{}{a: {}}
	r.peers[1] = map[*peer]struct{}{b: {}, legacy: {}}
	for _, active := range []bool{true, false} {
		if !r.dispatch(0, a, Command{Action: "typing", Typing: active}) || len(b.out) != 1 || len(a.out) != 0 || len(legacy.out) != 0 {
			t.Fatal("expected a single partner event")
		}
		want := `{"Typing":false}`
		if active {
			want = `{"Typing":true}`
		}
		if got := string(<-b.out); got != want {
			t.Fatalf("got %s, want %s", got, want)
		}
	}
	if r.Rev != 7 || len(r.Chat) != 0 {
		t.Fatal("typing changed room state")
	}
}

func TestMessageReceipts(t *testing.T) {
	r := new(Room)
	r.handle(0, Command{Action: "chat", Text: "hi"})
	if r.handle(0, Command{Action: "seen", MessageID: 1}) || r.handle(1, Command{Action: "seen", MessageID: 2}) {
		t.Fatal("invalid receipt")
	}
	if !r.handle(1, Command{Action: "seen", MessageID: 1}) || r.Seen[1] != 1 || r.Delivered[1] != 1 {
		t.Fatal("read implies delivery")
	}
}

func TestHeartsAndQuotes(t *testing.T) {
	r := new(Room)
	r.handle(0, Command{Action: "chat", Text: "hello"})
	r.handle(1, Command{Action: "heart", MessageID: 1})
	r.handle(1, Command{Action: "chat", MessageID: 1, Text: "yes"})
	if !r.Chat[0].Hearts[1] || r.Chat[1].Reply.Text != "hello" || r.Chat[1].Reply.Player != 0 {
		t.Fatal(r.Chat)
	}
}
