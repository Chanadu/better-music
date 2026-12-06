package handlers

import (
	"context"
	"database/sql"
	"errors"
	"log/slog"
	"net/http"

	"github.com/Chanadu/better-music/logger"
	"github.com/Chanadu/better-music/middleware"
	"github.com/Chanadu/better-music/models"
	"github.com/danielgtaylor/huma/v2"
)

type albumPodiumInput struct {
	Body models.AlbumPodium
}

func (h *Handler) registerAlbumPodium(api huma.API) {
	huma.Register(api, huma.Operation{
		OperationID: "getAlbumPodium",
		Method:      http.MethodGet,
		Path:        "/api/account/album-podium",
		Responses:   authenticatedResponses(api),
	}, h.getAlbumPodium)

	huma.Register(api, huma.Operation{
		OperationID: "saveAlbumPodium",
		Method:      http.MethodPut,
		Path:        "/api/account/album-podium",
		Responses:   authenticatedResponses(api),
		Errors:      []int{http.StatusUnprocessableEntity, http.StatusConflict},
	}, h.saveAlbumPodium)
}

func podiumStorageError(ctx context.Context, id string, err error) error {
	if !errors.Is(err, sql.ErrNoRows) {
		slog.ErrorContext(ctx, "album podium storage failed", "user_id", id, logger.ErrorDetails(err))
	}

	return huma.Error503ServiceUnavailable("album podium unavailable")
}

func (h *Handler) getAlbumPodium(ctx context.Context, _ *struct{}) (*jsonOutput[models.AlbumPodium], error) {
	id, ok := middleware.UserIDFromContext(ctx)
	if !ok {
		return nil, huma.Error401Unauthorized("unauthorized")
	}

	podium, err := models.GetAlbumPodium(ctx, h.Database, id)
	if err != nil {
		return nil, podiumStorageError(ctx, id, err)
	}

	return &jsonOutput[models.AlbumPodium]{Body: podium}, nil
}

func (h *Handler) saveAlbumPodium(ctx context.Context, input *albumPodiumInput) (*jsonOutput[models.AlbumPodium], error) {
	id, ok := middleware.UserIDFromContext(ctx)
	if !ok {
		return nil, huma.Error401Unauthorized("unauthorized")
	}

	podium := input.Body
	seen := make(map[string]bool, 3)
	for _, album := range podium.Slots {
		if album == "" {
			continue
		}

		if !podium.Custom || !validUUID(album) || seen[album] {
			return nil, huma.Error422UnprocessableEntity("podium slots must contain distinct album IDs")
		}

		seen[album] = true
	}

	podium, err := models.SaveAlbumPodium(ctx, h.Database, id, podium)

	switch {
	case errors.Is(err, models.ErrPodiumRevision):
		return nil, huma.Error409Conflict("Your podium changed on another device.")

	case errors.Is(err, models.ErrPodiumAlbum):
		return nil, huma.Error422UnprocessableEntity("Only listened albums synced to this account can be placed on the podium.")

	case err != nil:
		return nil, podiumStorageError(ctx, id, err)
	}

	return &jsonOutput[models.AlbumPodium]{Body: podium}, nil
}
