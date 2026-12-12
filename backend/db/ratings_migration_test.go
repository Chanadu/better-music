package db

import (
	"encoding/json"
	"path/filepath"
	"runtime"
	"testing"

	"github.com/Chanadu/better-music/internal/testdb"
	"github.com/Chanadu/better-music/models"
	"github.com/golang-migrate/migrate/v4"
)

func TestFiveStarMigrationRepublishesRatingsAfterExistingCheckpoint(t *testing.T) {
	database, dsn := testdb.OpenUnmigrated(t)
	_, file, _, _ := runtime.Caller(0)
	migrations, err := migrate.New("file://"+filepath.Join(filepath.Dir(file), "../migrations"), dsn)
	if err != nil {
		t.Fatal(err)
	}
	defer migrations.Close()
	if err := migrations.Migrate(16); err != nil {
		t.Fatal(err)
	}

	if _, err := database.Exec(`
		INSERT INTO users (id, email, library_sync_sequence)
		VALUES ('owner', 'owner@example.com', 8), ('other', 'other@example.com', 2);

		INSERT INTO library_artists (id, user_id, name, created_at, edited_at, change_seq)
		VALUES ('00000000-0000-4000-8000-000000000001', 'owner', 'Artist', '2020-01-01', '2020-01-02', 1),
		       ('00000000-0000-4000-8000-000000000002', 'other', 'Artist', '2020-01-01', '2020-01-02', 1);

		INSERT INTO library_albums (user_id, artist_id, title, listened, rating, created_at, edited_at, change_seq)
		VALUES ('owner', '00000000-0000-4000-8000-000000000001', 'Seven', true, 7, '2020-01-01', '2020-01-02T00:00:00Z', 4),
		       ('owner', '00000000-0000-4000-8000-000000000001', 'Ten', true, 10, '2020-01-01', '2020-01-02T00:00:00Z', 6),
		       ('owner', '00000000-0000-4000-8000-000000000001', 'Unrated', true, NULL, '2020-01-01', '2020-01-02T00:00:00Z', 8),
		       ('other', '00000000-0000-4000-8000-000000000002', 'Queued', false, NULL, '2020-01-01', '2020-01-02T00:00:00Z', 2);
	`); err != nil {
		t.Fatal(err)
	}

	var epoch string
	if err := database.QueryRow(`SELECT library_sync_epoch FROM users WHERE id = 'owner'`).Scan(&epoch); err != nil {
		t.Fatal(err)
	}
	if err := migrations.Migrate(18); err != nil {
		t.Fatal(err)
	}

	// Already upgraded installations must also receive the corrected sequence.
	if err := migrations.Up(); err != nil {
		t.Fatal(err)
	}

	tx, err := database.Begin()
	if err != nil {
		t.Fatal(err)
	}
	defer tx.Rollback()
	var ownerEpoch string
	var ownerSequence, otherSequence int64
	if err := tx.QueryRow(`
		SELECT library_sync_epoch, library_sync_sequence,
		       (SELECT library_sync_sequence FROM users WHERE id = 'other')
		FROM users WHERE id = 'owner'
	`).Scan(&ownerEpoch, &ownerSequence, &otherSequence); err != nil {
		t.Fatal(err)
	}
	if ownerEpoch != epoch || ownerSequence != 10 || otherSequence != 2 {
		t.Fatalf("unexpected replication state: epoch=%s owner=%d other=%d", ownerEpoch, ownerSequence, otherSequence)
	}

	checkpoint := int64(8)
	for _, want := range []struct {
		title  string
		rating int
	}{{"Seven", 4}, {"Ten", 5}} {
		docs, sequence, err := models.PullLibraryDocuments(tx, "owner", models.AlbumKind, checkpoint, 1)
		if err != nil || len(docs) != 1 || sequence != checkpoint+1 {
			t.Fatalf("pull after checkpoint %d: documents=%s sequence=%d err=%v", checkpoint, docs, sequence, err)
		}
		var album struct {
			Title    string `json:"title"`
			Rating   int    `json:"rating"`
			EditedAt string `json:"edited_at"`
		}
		if err := json.Unmarshal(docs[0], &album); err != nil {
			t.Fatal(err)
		}
		if album.Title != want.title || album.Rating != want.rating || album.EditedAt != "2020-01-02T00:00:00.000Z" {
			t.Fatalf("unexpected migrated album: %+v", album)
		}
		checkpoint = sequence
	}
}
