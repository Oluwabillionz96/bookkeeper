CREATE TABLE `suppliers` (
	`id` text PRIMARY KEY NOT NULL,
	`business_id` text NOT NULL,
	`name` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `suppliers_business_id_idx` ON `suppliers` (`business_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `suppliers_business_id_name_unique` ON `suppliers` (`business_id`,`name`);--> statement-breakpoint
ALTER TABLE `transactions` ADD `supplier_id` text REFERENCES suppliers(id) ON DELETE SET NULL;--> statement-breakpoint
CREATE INDEX `transactions_business_id_supplier_id_idx` ON `transactions` (`business_id`,`supplier_id`);