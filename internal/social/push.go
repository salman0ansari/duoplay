package social

import (
	"database/sql"
	"encoding/json"
	"errors"
	push "github.com/SherClockHolmes/webpush-go"
	"log"
	"net/http"
	"net/url"
	"strings"
	"time"
)

type Notifications struct {
	db              *sql.DB
	private, Public string
}

func Setup(db *sql.DB) (*Notifications, error) {
	_, err := db.Exec(`CREATE TABLE IF NOT EXISTS vapid(id INTEGER PRIMARY KEY,private TEXT,public TEXT);
 CREATE TABLE IF NOT EXISTS subscriptions(seat TEXT PRIMARY KEY, data TEXT NOT NULL);`)
	if err != nil {
		return nil, err
	}
	n := &Notifications{db: db}
	err = db.QueryRow("SELECT private,public FROM vapid WHERE id=1").Scan(&n.private, &n.Public)
	if errors.Is(err, sql.ErrNoRows) {
		n.private, n.Public, err = push.GenerateVAPIDKeys()
		if err == nil {
			_, err = db.Exec("INSERT INTO vapid VALUES(1,?,?)", n.private, n.Public)
		}
	}
	return n, err
}
func (n *Notifications) Subscribe(key, data string) bool {
	if data == "" {
		_, err := n.db.Exec("DELETE FROM subscriptions WHERE seat=?", key)
		return err == nil
	}
	var sub push.Subscription
	if json.Unmarshal([]byte(data), &sub) != nil || sub.Keys.P256dh == "" || sub.Keys.Auth == "" {
		return false
	}
	u, err := url.Parse(sub.Endpoint)
	if err != nil || u.Scheme != "https" || u.User != nil || u.Port() != "" {
		return false
	}
	host := u.Hostname()
	if host != "fcm.googleapis.com" && host != "updates.push.services.mozilla.com" && host != "web.push.apple.com" && !strings.HasSuffix(host, ".notify.windows.com") {
		return false
	}
	_, err = n.db.Exec("INSERT OR REPLACE INTO subscriptions VALUES(?,?)", key, data)
	return err == nil
}
func (n *Notifications) Notify(key, code string) {
	var data string
	if n.db.QueryRow("SELECT data FROM subscriptions WHERE seat=?", key).Scan(&data) != nil {
		return
	}
	var sub push.Subscription
	if json.Unmarshal([]byte(data), &sub) != nil {
		return
	}
	client := &http.Client{Timeout: 8 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	res, err := push.SendNotification([]byte(code), &sub, &push.Options{HTTPClient: client, VAPIDPrivateKey: n.private, VAPIDPublicKey: n.Public, Subscriber: "https://play.hisalman.in", Topic: code, TTL: 300})
	if err != nil {
		log.Print("Push service unavailable")
		return
	}
	defer res.Body.Close()
	if res.StatusCode == 404 || res.StatusCode == 410 {
		n.db.Exec("DELETE FROM subscriptions WHERE seat=? AND data=?", key, data)
	}
}
