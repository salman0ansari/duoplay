package social

import (
	"duoplay/internal/storage"
	"testing"
)

func TestPushSubscriptions(t *testing.T) {
	dir := t.TempDir()
	db, err := storage.Open(dir)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	n, err := Setup(db.DB)
	if err != nil {
		t.Fatal(err)
	}
	again, err := Setup(db.DB)
	if err != nil || n.Public == "" || again.Public != n.Public {
		t.Fatal("VAPID keys did not persist", err)
	}
	const keys = `,"keys":{"p256dh":"sample","auth":"test"}}`
	for _, endpoint := range []string{"http://fcm.googleapis.com/a", "https://example.org/a", "https://fcm.googleapis.com.example.org/a", "https://user@web.push.apple.com/a"} {
		if n.Subscribe("seat", `{"endpoint":"`+endpoint+`"`+keys) {
			t.Fatal("unexpected endpoint accepted", endpoint)
		}
	}
	if !n.Subscribe("seat", `{"endpoint":"https://web.push.apple.com/sample"`+keys) {
		t.Fatal("valid endpoint rejected")
	}
	if !n.Subscribe("seat", "") {
		t.Fatal("could not unsubscribe")
	}
	var count int
	if err := db.QueryRow("SELECT count(*) FROM subscriptions").Scan(&count); err != nil || count != 0 {
		t.Fatal("subscription retained", err)
	}
}
