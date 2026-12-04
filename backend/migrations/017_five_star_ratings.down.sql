DO $$
BEGIN
    RAISE EXCEPTION 'The original 1–10 ratings cannot be recovered from five stars. Restore the pre-migration backup.';
END
$$;
