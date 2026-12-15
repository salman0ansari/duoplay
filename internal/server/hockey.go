package server

import "time"

func (r *Room) skate(i int, c Command) bool {
	if r.Game != "hockey" || r.Winner >= 0 || r.Round != c.Round || !r.Online[0] || !r.Online[1] {
		return false
	}
	x, y := float64(c.Stroke.XY[0]), float64(c.Stroke.XY[1])
	if x < 0 || x > 600 || y < 0 || y > 840 {
		return false
	}
	start := float64(420 * (1 - i))
	r.Rink.Targets[i] = [2]float64{max(43, min(557, x)), max(start+43, min(start+377, y))}
	return true
}

// One loop per active rink. Frames are transient. Only goals checkpoint to disk.
func (r *Room) hockeyActive() bool {
	return r.Game == "hockey" && r.Winner < 0 && r.Online == [2]bool{true, true} && r.Locked == [2]bool{true, true}
}
func (r *Room) startHockey() {
	if !r.hockeyActive() || r.skating {
		return
	}
	r.skating = true
	go func() {
		ticker := time.NewTicker(time.Second / 60)
		defer ticker.Stop()
		frame := 0
		for range ticker.C {
			r.update.Lock()
			if !r.hockeyActive() {
				r.skating = false
				r.update.Unlock()
				return
			}
			frame++
			if i := r.Rink.Advance(); i >= 0 {
				r.Points[i]++
				r.Rev++
				if r.Points[i] >= 5 {
					r.Winner = i
					r.Score[i]++
					r.record()
				}
				r.persist()
				r.emit(nil)
			} else if frame%2 == 0 {
				r.emit(map[string]any{"Ice": r.Rink})
			}
			r.update.Unlock()
		}
	}()
}
