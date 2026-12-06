ALTER TABLE users
    ADD COLUMN album_podium JSONB,
    ADD COLUMN album_podium_revision INTEGER NOT NULL DEFAULT 0;
