CREATE TABLE `analytics_visits` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`visitor_key` text NOT NULL,
	`masked_ip` text NOT NULL,
	`country` text DEFAULT 'XX' NOT NULL,
	`city` text,
	`path` text DEFAULT '/' NOT NULL,
	`device` text DEFAULT 'Other' NOT NULL,
	`browser_language` text,
	`timezone` text,
	`referrer_domain` text,
	`estimated_bytes` integer DEFAULT 0 NOT NULL,
	`accessed_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `analytics_visits_accessed_at_idx` ON `analytics_visits` (`accessed_at`);--> statement-breakpoint
CREATE INDEX `analytics_visits_country_idx` ON `analytics_visits` (`country`);--> statement-breakpoint
CREATE INDEX `analytics_visits_visitor_key_idx` ON `analytics_visits` (`visitor_key`);