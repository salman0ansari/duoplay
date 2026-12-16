package room

import "testing"

func TestDatabaseMigration(t *testing.T) {
	isolatedRooms(t)
	r := pair(t, "ludo")
	dir := dataDir
	if err := Open(dir); err != nil {
		t.Fatal(err)
	}
	r = rooms[r.Code]
	r.Score[0] = 9
	if err := save(r); err != nil {
		t.Fatal(err)
	}
	database.Close()
	if err := Open(dir); err != nil {
		t.Fatal(err)
	}
	defer func() { database.Close(); database = nil }()
	if rooms[r.Code].Score[0] != 9 {
		t.Fatal("database overwritten by legacy snapshot")
	}
}
