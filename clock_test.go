package main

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
	r.act(0, "roll", 0, 6)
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
