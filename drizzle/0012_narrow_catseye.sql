CREATE TABLE `customers` (
	`id` text PRIMARY KEY NOT NULL,
	`business_id` text NOT NULL,
	`name` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `customers_business_id_idx` ON `customers` (`business_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `customers_business_id_name_unique` ON `customers` (`business_id`,`name`);--> statement-breakpoint
ALTER TABLE `transactions` ADD `customer_id` text REFERENCES customers(id);--> statement-breakpoint
CREATE INDEX `transactions_business_id_customer_id_idx` ON `transactions` (`business_id`,`customer_id`);