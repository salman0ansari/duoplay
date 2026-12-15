package server

import "testing"

func TestClock(t *testing.T) {
	r := &Room{Match: start("ludo", 0), Online: [2]bool{true, true}}
	defer func() {
		if r.clock != nil {
			r.clock.Stop()
		}
	}()
	r.syncClock(true)
	if r.Remaining != 30000 || r.seconds() != 30 {
		t.Fatal("default clock")
	}
	r.Act(0, "roll", 0, 6)
	if r.expire(r.Deadline-1) || !r.expire(r.Deadline) || r.Turn != 1 || len(r.Legal) != 0 || r.Sixes != 0 {
		t.Fatal("expiry")
	}
	r.Online[0] = false
	r.syncClock(false)
	if r.Deadline != 0 || r.expire(1<<62) {
		t.Fatal("offline clock advanced")
	}
	r.Online[0] = true
	r.syncClock(false)
	if r.Deadline == 0 {
		t.Fatal("did not resume")
	}
}

func TestPauseConsent(t *testing.T) {
	r := &Room{Match: start("ludo", 0), Online: [2]bool{true, true}}
	defer func() {
		if r.clock != nil {
			r.clock.Stop()
		}
	}()
	r.syncClock(true)
	r.handle(0, Command{Action: "pause"})
	if r.paused() || r.Deadline == 0 {
		t.Fatal("one vote")
	}
	r.handle(1, Command{Action: "pause"})
	if !r.paused() || r.Deadline != 0 || r.play(0, Command{Action: "roll", Rev: r.Rev}) {
		t.Fatal("pause failed")
	}
	r.handle(0, Command{Action: "pause"})
	if r.paused() || r.Deadline == 0 {
		t.Fatal("resume failed")
	}
}

func TestTimerSettings(t *testing.T) {
	r := &Room{Match: start("ludo", 0), Online: [2]bool{true, true}}
	defer func() {
		if r.clock != nil {
			r.clock.Stop()
		}
	}()
	cmd := Command{Action: "timer", Piece: 15}
	if r.handle(1, cmd) || !r.handle(0, cmd) || r.Remaining != 15000 {
		t.Fatal("timer selection")
	}
	if !r.handle(0, Command{Action: "timer", Piece: -1}) || r.Deadline != 0 {
		t.Fatal("disabled timer")
	}
	r.Act(0, "roll", 0, 6)
	if r.handle(0, cmd) {
		t.Fatal("changed a running round")
	}
	r.Act(0, "move", 0, 0)
	if len(r.History) != 2 || r.History[0].Pieces[0][0] != -1 || r.History[1].Pieces[0][0] != 0 {
		t.Fatal("wrong history")
	}
}
