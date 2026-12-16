CREATE TABLE `conversation_transactions` (
	`id` text PRIMARY KEY NOT NULL,
	`conversation_id` text NOT NULL,
	`transaction_id` text NOT NULL,
	`position` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`conversation_id`) REFERENCES `conversations`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`transaction_id`) REFERENCES `transactions`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "conversation_transactions_position_non_negative" CHECK("conversation_transactions"."position" >= 0)
);
--> statement-breakpoint
CREATE INDEX `conversation_transactions_conversation_id_idx` ON `conversation_transactions` (`conversation_id`);--> statement-breakpoint
CREATE INDEX `conversation_transactions_transaction_id_idx` ON `conversation_transactions` (`transaction_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `conversation_transactions_conversation_position_unique` ON `conversation_transactions` (`conversation_id`,`position`);--> statement-breakpoint
CREATE UNIQUE INDEX `conversation_transactions_conversation_transaction_unique` ON `conversation_transactions` (`conversation_id`,`transaction_id`);