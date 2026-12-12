BEGIN;

-- Migration 017 changed ratings without advancing the replication checkpoint.
WITH rated_albums AS (
    SELECT id, user_id,
           row_number() OVER (PARTITION BY user_id ORDER BY change_seq, id) AS position,
           count(*) OVER (PARTITION BY user_id) AS total
    FROM library_albums
    WHERE rating IS NOT NULL
), account_totals AS (
    SELECT DISTINCT user_id, total
    FROM rated_albums
), advanced_accounts AS (
    UPDATE users
    SET library_sync_sequence = users.library_sync_sequence + account_totals.total
    FROM account_totals
    WHERE users.id = account_totals.user_id
    RETURNING users.id, users.library_sync_sequence
)
UPDATE library_albums
SET change_seq = advanced_accounts.library_sync_sequence - rated_albums.total + rated_albums.position
FROM rated_albums
JOIN advanced_accounts ON advanced_accounts.id = rated_albums.user_id
WHERE library_albums.id = rated_albums.id;

COMMIT;
