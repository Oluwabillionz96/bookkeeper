CREATE TABLE `journal_entry_lines` (
	`id` text PRIMARY KEY NOT NULL,
	`journal_entry_id` text NOT NULL,
	`account_id` text NOT NULL,
	`debit` integer DEFAULT 0 NOT NULL,
	`credit` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`journal_entry_id`) REFERENCES `journal_entries`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "journal_entry_lines_debit_non_negative" CHECK("journal_entry_lines"."debit" >= 0),
	CONSTRAINT "journal_entry_lines_credit_non_negative" CHECK("journal_entry_lines"."credit" >= 0),
	CONSTRAINT "journal_entry_lines_not_both_positive" CHECK(NOT ("journal_entry_lines"."debit" > 0 AND "journal_entry_lines"."credit" > 0)),
	CONSTRAINT "journal_entry_lines_one_positive" CHECK("journal_entry_lines"."debit" > 0 OR "journal_entry_lines"."credit" > 0)
);
--> statement-breakpoint
CREATE INDEX `journal_entry_lines_journal_entry_id_idx` ON `journal_entry_lines` (`journal_entry_id`);--> statement-breakpoint
CREATE INDEX `journal_entry_lines_account_id_idx` ON `journal_entry_lines` (`account_id`);