PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_transactions` (
	`id` text PRIMARY KEY NOT NULL,
	`business_id` text NOT NULL,
	`customer_id` text,
	`supplier_id` text,
	`description` text NOT NULL,
	`amount` integer NOT NULL,
	`type` text NOT NULL,
	`transaction_date` integer NOT NULL,
	`source` text DEFAULT 'manual' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`supplier_id`) REFERENCES `suppliers`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "transactions_type_valid" CHECK("__new_transactions"."type" IN ('sale', 'purchase', 'expense', 'customer_debt_repayment', 'supplier_debt_payment', 'owner_investment', 'owner_withdrawal', 'sales_return', 'purchase_return', 'opening_balance'))
);
--> statement-breakpoint
INSERT INTO `__new_transactions`("id", "business_id", "customer_id", "supplier_id", "description", "amount", "type", "transaction_date", "source", "created_at", "updated_at") SELECT "id", "business_id", "customer_id", "supplier_id", "description", "amount", "type", "transaction_date", "source", "created_at", "updated_at" FROM `transactions`;--> statement-breakpoint
DROP TABLE `transactions`;--> statement-breakpoint
ALTER TABLE `__new_transactions` RENAME TO `transactions`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `transactions_business_id_idx` ON `transactions` (`business_id`);--> statement-breakpoint
CREATE INDEX `transactions_business_id_customer_id_idx` ON `transactions` (`business_id`,`customer_id`);--> statement-breakpoint
CREATE INDEX `transactions_business_id_supplier_id_idx` ON `transactions` (`business_id`,`supplier_id`);