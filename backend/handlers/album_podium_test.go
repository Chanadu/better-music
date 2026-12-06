package handlers

import (
	"encoding/json"
	"net/http"
	"reflect"
	"testing"

	"github.com/Chanadu/better-music/models"
)

func TestAlbumPodium(test *testing.T) {
	handler := testHandler(test)
	owner := createAccount(test, handler, "podium@example.com")
	other := createAccount(test, handler, "other@example.com")
	mux := http.NewServeMux()
	handler.RegisterAPI(mux)
	const path = "/api/account/album-podium"

	read := func(account testAccount) models.AlbumPodium {
		test.Helper()
		recorder := request(handler, mux.ServeHTTP, http.MethodGet, path, "", account.Identity, nil)
		status(test, recorder, http.StatusOK)
		return decode[models.AlbumPodium](test, recorder)
	}
	write := func(account testAccount, podium models.AlbumPodium, want int) {
		test.Helper()
		body, err := json.Marshal(podium)
		if err != nil {
			test.Fatal(err)
		}
		status(test, request(handler, mux.ServeHTTP, http.MethodPut, path, string(body), account.Identity, nil), want)
	}

	auto := models.AlbumPodium{Slots: []string{"", "", ""}}
	if actual := read(owner); !reflect.DeepEqual(actual, auto) {
		test.Fatalf("default podium: %+v", actual)
	}
	var albumID string
	err := handler.Database.QueryRow(`WITH artist AS (
		INSERT INTO library_artists (user_id, name, created_at, edited_at, change_seq)
		VALUES ($1, 'Artist', now()::text, now(), 1) RETURNING id
	)
	INSERT INTO library_albums (user_id, artist_id, title, listened, created_at, edited_at, change_seq)
	SELECT $1, id, 'Album', true, now()::text, now(), 2 FROM artist RETURNING id`, owner.UserID).Scan(&albumID)
	if err != nil {
		test.Fatal(err)
	}

	custom := models.AlbumPodium{Custom: true, Slots: []string{"", albumID, ""}}
	write(other, custom, http.StatusUnprocessableEntity)
	write(owner, models.AlbumPodium{Custom: true, Slots: []string{albumID, albumID, ""}}, http.StatusUnprocessableEntity)
	write(owner, custom, http.StatusOK)
	write(owner, auto, http.StatusConflict)

	custom.Revision = 1
	if actual := read(owner); !reflect.DeepEqual(actual, custom) {
		test.Fatalf("custom podium: %+v", actual)
	}
	if actual := read(other); !reflect.DeepEqual(actual, auto) {
		test.Fatalf("other account podium: %+v", actual)
	}
	auto.Revision = 1
	write(owner, auto, http.StatusOK)
	auto.Revision = 2
	if actual := read(owner); !reflect.DeepEqual(actual, auto) {
		test.Fatalf("reset podium: %+v", actual)
	}
}
