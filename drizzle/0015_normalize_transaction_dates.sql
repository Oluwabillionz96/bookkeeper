-- Normalize legacy transaction timestamps to 00:00 UTC on the calendar date
-- users saw in Africa/Lagos. Already-normalized UTC-midnight rows are skipped,
-- so this migration is safe to run more than once.
UPDATE `transactions`
SET `transaction_date` = CAST(
	strftime(
		'%s',
		`transaction_date`,
		'unixepoch',
		'+1 hour',
		'start of day'
	) AS INTEGER
)
WHERE `transaction_date` % 86400 <> 0;
