package room

import "testing"

func TestPauseConsent(t *testing.T) {
	r := &Room{Match: start("ludo", 0), Online: [2]bool{true, true}}
	r.handle(0, Command{Action: "pause"})
	if r.paused() {
		t.Fatal("one vote")
	}
	r.handle(1, Command{Action: "pause"})
	if !r.paused() || r.play(0, Command{Action: "roll", Rev: r.Rev}) {
		t.Fatal("pause failed")
	}
	r.handle(0, Command{Action: "pause"})
	if r.paused() || !r.play(0, Command{Action: "roll", Rev: r.Rev}) {
		t.Fatal("resume failed")
	}
}

func TestLudoHistory(t *testing.T) {
	r := &Room{Match: start("ludo", 0), Online: [2]bool{true, true}}
	r.Act(0, "roll", 0, 6)
	r.Act(0, "move", 0, 0)
	if len(r.History) != 2 || r.History[0].Pieces[0][0] != -1 || r.History[1].Pieces[0][0] != 0 {
		t.Fatal("wrong history")
	}
}
