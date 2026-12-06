package models

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
)

var (
	ErrPodiumRevision = errors.New("album podium revision changed")
	ErrPodiumAlbum    = errors.New("album is ineligible for the podium")
)

type AlbumPodium struct {
	Revision int      `json:"revision" minimum:"0"`
	Custom   bool     `json:"custom"`
	Slots    []string `json:"slots" minItems:"3" maxItems:"3" doc:"Album IDs in rank order. An empty string leaves a rank vacant."`
}

const selectAlbumPodium = `SELECT album_podium_revision, album_podium FROM users WHERE id=$1 AND NOT auth_disabled`

func GetAlbumPodium(ctx context.Context, db *sql.DB, id string) (AlbumPodium, error) {
	return readAlbumPodium(db.QueryRowContext(ctx, selectAlbumPodium, id))
}

func readAlbumPodium(row *sql.Row) (AlbumPodium, error) {
	podium := AlbumPodium{Slots: make([]string, 3)}
	var raw []byte

	if err := row.Scan(&podium.Revision, &raw); err != nil {
		return podium, err
	}

	if raw != nil {
		podium.Custom = true
		if err := json.Unmarshal(raw, &podium.Slots); err != nil {
			return podium, err
		}
	}

	return podium, nil
}

func SaveAlbumPodium(ctx context.Context, db *sql.DB, id string, podium AlbumPodium) (AlbumPodium, error) {
	tx, err := db.BeginTx(ctx, nil)
	if err != nil {
		return AlbumPodium{}, err
	}

	defer tx.Rollback()

	current, err := readAlbumPodium(tx.QueryRowContext(ctx, selectAlbumPodium+" FOR UPDATE", id))
	if err != nil {
		return AlbumPodium{}, err
	}

	if current.Revision != podium.Revision {
		return AlbumPodium{}, ErrPodiumRevision
	}

	for index, album := range podium.Slots {
		if album == "" || album == current.Slots[index] {
			continue
		}

		var eligible bool
		err = tx.QueryRowContext(ctx, `SELECT EXISTS (
			SELECT 1 FROM library_albums WHERE id=$1 AND user_id=$2 AND listened AND NOT _deleted
		)`, album, id).Scan(&eligible)

		if err != nil {
			return AlbumPodium{}, err
		}

		if !eligible {
			return AlbumPodium{}, ErrPodiumAlbum
		}
	}

	var slots any
	if podium.Custom {
		raw, err := json.Marshal(podium.Slots)
		if err != nil {
			return AlbumPodium{}, err
		}

		slots = string(raw)
	}

	err = tx.QueryRowContext(ctx, `UPDATE users SET album_podium=$2, album_podium_revision=album_podium_revision+1
		WHERE id=$1 RETURNING album_podium_revision`, id, slots).Scan(&podium.Revision)

	if err == nil {
		err = tx.Commit()
	}

	if err != nil {
		return AlbumPodium{}, err
	}

	return podium, nil
}
