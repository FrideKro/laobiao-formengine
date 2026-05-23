CREATE TABLE `templates` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`doc_type` text NOT NULL,
	`doc_title` text NOT NULL,
	`description` text,
	`category` text,
	`tags` text DEFAULT '[]',
	`version` integer DEFAULT 1,
	`status` text DEFAULT 'draft',
	`schema_json` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `templates_name_idx` ON `templates` (`name`);--> statement-breakpoint
CREATE INDEX `templates_doc_type_idx` ON `templates` (`doc_type`);--> statement-breakpoint
CREATE INDEX `templates_category_idx` ON `templates` (`category`);--> statement-breakpoint
CREATE INDEX `templates_status_idx` ON `templates` (`status`);