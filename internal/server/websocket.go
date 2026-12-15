package server

import (
	"encoding/json"
	"github.com/gorilla/websocket"
	"net/http"
	"sync"
	"time"
)

var upgrade = websocket.Upgrader{HandshakeTimeout: 5 * time.Second}

// Only the writer goroutine writes to a joined socket. A slow client gets
// disconnected rather than dropping a delta and silently diverging.
type peer struct {
	chatUpdates    bool
	supportsTyping bool
	ws             *websocket.Conn
	out            chan []byte
	done           chan struct{}
	once           sync.Once
}

func (p *peer) stop() { p.once.Do(func() { close(p.done) }) }
func (p *peer) send(data []byte) bool {
	select {
	case <-p.done:
		return false
	case p.out <- data:
		return true
	default:
		p.stop()
		return false
	}
}
func (p *peer) writeLoop() {
	defer p.ws.Close()
	defer p.stop()
	for {
		select {
		case <-p.done:
			return
		case b := <-p.out:
			p.ws.SetWriteDeadline(time.Now().Add(2 * time.Second))
			if err := p.ws.WriteMessage(websocket.TextMessage, b); err != nil {
				return
			}
		}
	}
}

func live(w http.ResponseWriter, req *http.Request) {
	ws, err := upgrade.Upgrade(w, req, nil)
	if err != nil {
		return
	}
	defer ws.Close()
	ws.SetReadLimit(2048)
	ws.SetReadDeadline(time.Now().Add(10 * time.Second))
	var hello Command
	if ws.ReadJSON(&hello) != nil {
		return
	}
	p := &peer{chatUpdates: hello.ChatUpdates, supportsTyping: hello.SupportsTyping, ws: ws, out: make(chan []byte, 64), done: make(chan struct{})}
	r, i, msg := admit(hello, p)
	if msg != "" {
		ws.SetWriteDeadline(time.Now().Add(2 * time.Second))
		ws.WriteJSON(map[string]string{"Error": msg})
		return
	}
	ws.SetReadLimit(65536)
	go p.writeLoop()
	defer func() {
		p.stop()
		r.update.Lock()
		defer r.update.Unlock()
		delete(r.peers[i], p)
		r.Online[i] = len(r.peers[i]) > 0
		r.syncClock(false)
		r.persist()
		r.emit(nil)
	}()
	for {
		ws.SetReadDeadline(time.Now().Add(50 * time.Second))
		var c Command
		if ws.ReadJSON(&c) != nil {
			return
		}
		if c.Action == "ping" {
			if !p.send([]byte("pong")) {
				return
			}
			continue
		}
		if !r.dispatch(i, p, c) {
			return
		}
	}
}

func (r *Room) dispatch(i int, p *peer, c Command) bool {
	r.update.Lock()
	defer r.update.Unlock()
	select {
	case <-p.done:
		return false
	default:
	}
	// Typing is ephemeral. Only the other seat needs the update.
	if c.Action == "typing" {
		data, _ := json.Marshal(struct{ Typing bool }{c.Typing})
		for partner := range r.peers[1-i] {
			if partner.supportsTyping {
				partner.send(data)
			}
		}
		return true
	}
	if len(c.Text) > 1500 && c.Action != "photo" && c.Action != "signal" {
		return true
	}
	r.expire(time.Now().UnixMilli())
	accepted := r.handle(i, c)
	if (c.Action == "answer" || c.Action == "guess") && c.RequestID != "" && len(c.RequestID) <= 128 {
		// Accepted is server acceptance, not a durability guarantee: a failed
		// write is flagged separately on both the update and this response.
		b, _ := json.Marshal(struct {
			Ack                 string
			Accepted, SaveError bool
		}{c.RequestID, accepted, r.Unsaved})
		return p.send(b)
	}
	return true
}
