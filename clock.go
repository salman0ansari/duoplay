package main

import "time"

// A turn includes rolling and choosing a pawn. Each bonus roll starts a new turn.
// All callers, including the timer callback, hold the room's update lock.
func (r *Room) seconds() int {
	if r.TimerSeconds == 0 {
		return 30
	}
	return max(0, r.TimerSeconds)
}
func (r *Room) running() bool {
	return r.Game == "ludo" && r.Winner < 0 && !r.paused() && r.seconds() > 0 && r.Online[0] && r.Online[1]
}
func (r *Room) syncClock(reset bool) {
	if r.clock != nil {
		r.clock.Stop()
		r.clock = nil
	}
	if r.Deadline != 0 {
		r.Remaining = max(1, r.Deadline-time.Now().UnixMilli())
	}
	r.Deadline = 0
	if reset || r.Remaining == 0 {
		r.Remaining = int64(r.seconds()) * 1000
	}
	if !r.running() {
		return
	}
	r.Deadline = time.Now().UnixMilli() + r.Remaining
	r.clock = time.AfterFunc(time.Duration(r.Remaining)*time.Millisecond, func() {
		r.update.Lock()
		defer r.update.Unlock()
		if !r.expire(time.Now().UnixMilli()) && r.running() && r.Deadline > 0 && r.Deadline-time.Now().UnixMilli() <= 1 {
			r.syncClock(false)
		}
	})
}
func (r *Room) expire(now int64) bool {
	if !r.running() || r.Deadline == 0 || now < r.Deadline {
		return false
	}
	player := r.Turn
	r.Legal = nil
	r.Die = 0
	r.Note = "Time up · turn passed"
	r.pass()
	r.logLudo(player, -2)
	r.Rev++
	r.syncClock(true)
	r.persist()
	r.emit(nil)
	return true
}

func (r *Room) paused() bool { return r.PauseVotes[0] && r.PauseVotes[1] }
