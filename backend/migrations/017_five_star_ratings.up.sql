BEGIN;

UPDATE library_albums
SET rating = (rating + 1) / 2
WHERE rating IS NOT NULL;

ALTER TABLE library_albums
    DROP CONSTRAINT library_albums_rating_check,
    ADD CONSTRAINT library_albums_rating_check CHECK (rating BETWEEN 1 AND 5);

COMMIT;
