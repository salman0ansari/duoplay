// Package storage owns the durable database. JSON remains the versioned game payload.
package storage

import (
	"database/sql"
	_ "modernc.org/sqlite"
	"os"
	"path/filepath"
)

type Store struct{ *sql.DB }

func Open(dir string) (*Store, error) {
	if err := os.MkdirAll(dir, 0700); err != nil {
		return nil, err
	}
	path := filepath.Join(dir, "duoplay.sqlite")
	f, err := os.OpenFile(path, os.O_CREATE|os.O_RDWR, 0600)
	if err != nil {
		return nil, err
	}
	if err = f.Close(); err != nil {
		return nil, err
	}
	db, err := sql.Open("sqlite", path)
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(1)
	_, err = db.Exec(`PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;
 CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY, game TEXT NOT NULL, payload BLOB NOT NULL, updated INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS room_game ON rooms(game);`)
	if err != nil {
		db.Close()
		return nil, err
	}
	return &Store{db}, nil
}
func (s *Store) Save(code, game string, data []byte) error {
	_, err := s.Exec("INSERT INTO rooms VALUES(?,?,?,unixepoch()) ON CONFLICT(code) DO UPDATE SET game=excluded.game,payload=excluded.payload,updated=excluded.updated", code, game, data)
	return err
}
func (s *Store) Each(read func(string, []byte)) error {
	rows, err := s.Query("SELECT code,payload FROM rooms")
	if err != nil {
		return err
	}
	defer rows.Close()
	for rows.Next() {
		var code string
		var data []byte
		if err = rows.Scan(&code, &data); err != nil {
			return err
		}
		read(code, data)
	}
	return rows.Err()
}
